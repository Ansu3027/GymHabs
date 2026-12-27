import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';

const CACHE_PREFIX = '@gymhabs_cache_v1:';
const QUEUE_KEY = '@gymhabs_offline_queue_v1';

export type OfflineOpType =
  | 'habit_log_upsert'
  | 'activity_toggle'
  | 'workout_complete';

export interface OfflineOperation {
  id: string;
  userId: string;
  type: OfflineOpType;
  createdAt: string;
  payload: Record<string, unknown>;
}

type SyncListener = (state: OfflineStatus) => void;

export interface OfflineStatus {
  isOffline: boolean;
  pendingCount: number;
  syncing: boolean;
}

let currentStatus: OfflineStatus = {
  isOffline: false,
  pendingCount: 0,
  syncing: false,
};

const listeners = new Set<SyncListener>();

function emitStatus(partial: Partial<OfflineStatus>) {
  currentStatus = { ...currentStatus, ...partial };
  for (const listener of listeners) {
    listener(currentStatus);
  }
}

export function subscribeOfflineStatus(listener: SyncListener): () => void {
  listeners.add(listener);
  listener(currentStatus);
  return () => {
    listeners.delete(listener);
  };
}

export function getOfflineStatus(): OfflineStatus {
  return currentStatus;
}

/**
 * Detects whether an error comes from missing internet / unreachable network.
 */
export function isNetworkError(err: unknown): boolean {
  if (!err) return false;
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : String(err);

  const lower = msg.toLowerCase();
  return (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('fetch failed') ||
    lower.includes('networkerror') ||
    lower.includes('internet') ||
    lower.includes('offline') ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('load failed')
  );
}

export function markOnline(): void {
  if (currentStatus.isOffline) {
    emitStatus({ isOffline: false });
  }
}

export function markOffline(): void {
  if (!currentStatus.isOffline) {
    emitStatus({ isOffline: true });
  }
}

// ============================================================================
// LOCAL READ CACHE (AsyncStorage)
// ============================================================================
export async function saveOfflineCache<T>(key: string, data: T): Promise<void> {
  try {
    await AsyncStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    // Ignore storage write errors
  }
}

export async function loadOfflineCache<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Runs an online fetch and caches the result. On network failure, returns cached data.
 */
export async function withOfflineReadCache<T>(
  cacheKey: string,
  fetcher: () => Promise<T>,
  fallbackValue?: T
): Promise<T> {
  try {
    const fresh = await fetcher();
    markOnline();
    await saveOfflineCache(cacheKey, fresh);
    return fresh;
  } catch (err) {
    if (isNetworkError(err)) {
      markOffline();
      const cached = await loadOfflineCache<T>(cacheKey);
      if (cached !== null) return cached;
      if (fallbackValue !== undefined) return fallbackValue;
    }
    throw err;
  }
}

// ============================================================================
// OFFLINE MUTATION QUEUE & AUTOMATIC SYNC
// ============================================================================
export async function getOfflineQueue(): Promise<OfflineOperation[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineOperation[]) : [];
  } catch {
    return [];
  }
}

async function setOfflineQueue(queue: OfflineOperation[]): Promise<void> {
  try {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage write errors
  }
  emitStatus({ pendingCount: queue.length });
}

export async function refreshPendingCount(): Promise<number> {
  const queue = await getOfflineQueue();
  emitStatus({ pendingCount: queue.length });
  return queue.length;
}

export async function enqueueOfflineOperation(
  op: Omit<OfflineOperation, 'id' | 'createdAt'>
): Promise<OfflineOperation> {
  const queue = await getOfflineQueue();
  const entry: OfflineOperation = {
    ...op,
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };

  // Coalesce repeated updates to the same habit+date or same activity
  const filtered = queue.filter((existing) => {
    if (
      entry.type === 'habit_log_upsert' &&
      existing.type === 'habit_log_upsert' &&
      existing.userId === entry.userId &&
      existing.payload.habit_id === entry.payload.habit_id &&
      existing.payload.log_date === entry.payload.log_date
    ) {
      return false;
    }
    if (
      entry.type === 'activity_toggle' &&
      existing.type === 'activity_toggle' &&
      existing.userId === entry.userId &&
      existing.payload.activityId === entry.payload.activityId
    ) {
      return false;
    }
    return true;
  });

  filtered.push(entry);
  await setOfflineQueue(filtered);
  return entry;
}

async function replayOperation(op: OfflineOperation): Promise<void> {
  if (op.type === 'habit_log_upsert') {
    const { error } = await supabase
      .from('habit_logs')
      .upsert(op.payload, { onConflict: 'habit_id,log_date' });
    if (error) throw error;
    return;
  }

  if (op.type === 'activity_toggle') {
    const activityId = String(op.payload.activityId);
    const { error } = await supabase
      .from('activities')
      .update({
        is_completed: Boolean(op.payload.is_completed),
        completed_at: (op.payload.completed_at as string | null) ?? null,
        updated_at: String(op.payload.updated_at ?? new Date().toISOString()),
      })
      .eq('id', activityId);
    if (error) throw error;
    return;
  }

  if (op.type === 'workout_complete') {
    const sessionInput = op.payload.session as Record<string, unknown>;
    const setsInput = (op.payload.sets as Record<string, unknown>[]) ?? [];

    const { data: session, error: sessionErr } = await supabase
      .from('workout_sessions')
      .insert(sessionInput)
      .select('id')
      .single();
    if (sessionErr) throw sessionErr;

    if (setsInput.length > 0) {
      const rows = setsInput.map((s) => ({
        ...s,
        session_id: session.id,
      }));
      const { error: setsErr } = await supabase.from('workout_sets').insert(rows);
      if (setsErr) throw setsErr;
    }
  }
}

let syncInFlight = false;

export async function syncPendingOperations(userId?: string): Promise<{
  synced: number;
  remaining: number;
}> {
  if (syncInFlight) {
    return { synced: 0, remaining: currentStatus.pendingCount };
  }

  const queue = await getOfflineQueue();
  if (queue.length === 0) {
    emitStatus({ pendingCount: 0, syncing: false });
    return { synced: 0, remaining: 0 };
  }

  syncInFlight = true;
  emitStatus({ syncing: true });

  const remaining: OfflineOperation[] = [];
  let synced = 0;

  try {
    for (let i = 0; i < queue.length; i += 1) {
      const op = queue[i];
      if (userId && op.userId !== userId) {
        remaining.push(op);
        continue;
      }
      try {
        await replayOperation(op);
        synced += 1;
        markOnline();
      } catch (err) {
        if (isNetworkError(err)) {
          markOffline();
          // Keep this and all subsequent operations in order
          remaining.push(...queue.slice(i));
          break;
        }
        // Non-network server error: drop malformed/stale op so queue doesn't jam forever
        console.warn('[GymHabs OfflineSync] Operación descartada por error de servidor:', err);
      }
    }

    await setOfflineQueue(remaining);
    return { synced, remaining: remaining.length };
  } finally {
    syncInFlight = false;
    emitStatus({ syncing: false, pendingCount: remaining.length });
  }
}

