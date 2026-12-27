import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  enqueueOfflineOperation,
  getOfflineQueue,
  isNetworkError,
  loadOfflineCache,
  saveOfflineCache,
  syncPendingOperations,
  withOfflineReadCache,
} from '@/lib/offlineSync';
import { supabase } from '@/lib/supabase';

describe('offlineSync engine', () => {
  const memoryStore = new Map<string, string>();

  beforeEach(() => {
    memoryStore.clear();
    vi.mocked(AsyncStorage.getItem).mockImplementation(async (k: string) =>
      memoryStore.has(k) ? memoryStore.get(k)! : null
    );
    vi.mocked(AsyncStorage.setItem).mockImplementation(async (k: string, v: string) => {
      memoryStore.set(k, v);
    });
    vi.mocked(AsyncStorage.removeItem).mockImplementation(async (k: string) => {
      memoryStore.delete(k);
    });
  });

  it('detects common network errors accurately', () => {
    expect(isNetworkError(new Error('TypeError: Network request failed'))).toBe(true);
    expect(isNetworkError(new Error('Failed to fetch'))).toBe(true);
    expect(isNetworkError({ message: 'request timed out' })).toBe(true);
    expect(isNetworkError(new Error('invalid input syntax for type uuid'))).toBe(false);
  });

  it('falls back to cached data when offline', async () => {
    await saveOfflineCache('demo_key', { count: 42 });
    const cached = await loadOfflineCache<{ count: number }>('demo_key');
    expect(cached).toEqual({ count: 42 });

    const result = await withOfflineReadCache('demo_key', async () => {
      throw new Error('Network request failed');
    });
    expect(result).toEqual({ count: 42 });
  });

  it('coalesces duplicate habit_log_upsert operations for the same habit and date', async () => {
    await enqueueOfflineOperation({
      userId: 'u1',
      type: 'habit_log_upsert',
      payload: { habit_id: 'h1', log_date: '2026-12-27', value_completed: 1, completed: false },
    });
    await enqueueOfflineOperation({
      userId: 'u1',
      type: 'habit_log_upsert',
      payload: { habit_id: 'h1', log_date: '2026-12-27', value_completed: 2, completed: true },
    });

    const queue = await getOfflineQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].payload.value_completed).toBe(2);
    expect(queue[0].payload.completed).toBe(true);
  });

  it('replays queued operations when network returns and clears the queue', async () => {
    await enqueueOfflineOperation({
      userId: 'u1',
      type: 'habit_log_upsert',
      payload: { habit_id: 'h1', log_date: '2026-12-27', value_completed: 1, completed: true },
    });

    const upsertMock = vi.fn(async () => ({ error: null }));
    vi.mocked(supabase.from).mockReturnValue({ upsert: upsertMock } as never);

    const res = await syncPendingOperations('u1');
    expect(res).toEqual({ synced: 1, remaining: 0 });
    expect(upsertMock).toHaveBeenCalledTimes(1);
    expect(await getOfflineQueue()).toHaveLength(0);
  });
});

