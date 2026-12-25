import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ProgressiveSuggestion } from '@/lib/gym';
import type { Exercise } from '@/types/database';

const ACTIVE_WORKOUT_KEY = '@gymhabs_active_workout_v1';

export interface PersistedSetRow {
  id: string;
  weight: string;
  reps: string;
  durationSec: string; // Stored formatted as MM:SS or raw input
  completed: boolean;
  restStartedAt?: number | null; // Epoch ms if this set's independent rest stopwatch is running
  restAccumulatedSec?: number; // Accumulated rest seconds for this set
}

export interface PersistedExerciseBlock {
  key: string;
  exercise: Exercise;
  repMin: number;
  repMax: number;
  restSeconds: number;
  suggestion: ProgressiveSuggestion | null;
  sets: PersistedSetRow[];
}

export interface ActiveWorkoutDraft {
  userId: string;
  routineId: string | null;
  title: string;
  startedAt: string;
  templateModified: boolean;
  restEndAt?: number | null; // Epoch ms when rest timer ends
  blocks: PersistedExerciseBlock[];
}

/**
 * Parses user duration input into total seconds.
 * Accepts "60" -> 60s, "90" -> 90s, "1:30" -> 90s, "02:05" -> 125s.
 */
export function parseDurationToSeconds(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => parseInt(p.trim() || '0', 10));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
    if (parts.length === 2) {
      const total = parts[0] * 60 + parts[1];
      return total > 0 ? total : null;
    }
    if (parts.length === 3) {
      const total = parts[0] * 3600 + parts[1] * 60 + parts[2];
      return total > 0 ? total : null;
    }
    return null;
  }

  const seconds = parseInt(trimmed, 10);
  if (Number.isNaN(seconds) || seconds <= 0) return null;
  return seconds;
}

/**
 * Formats total seconds into readable MM:SS (e.g. 60 -> "1:00", 90 -> "1:30", 45 -> "0:45").
 */
export function formatSecondsToMinSec(totalSeconds: number | null | undefined): string {
  if (!totalSeconds || totalSeconds <= 0) return '';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function normalizeDurationInput(raw: string): string {
  const secs = parseDurationToSeconds(raw);
  if (!secs) return '';
  return formatSecondsToMinSec(secs);
}

export async function saveActiveWorkoutDraft(
  draft: ActiveWorkoutDraft
): Promise<void> {
  try {
    await AsyncStorage.setItem(ACTIVE_WORKOUT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage write errors
  }
}

export async function loadActiveWorkoutDraft(
  userId: string
): Promise<ActiveWorkoutDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_WORKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveWorkoutDraft;
    if (!parsed || parsed.userId !== userId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearActiveWorkoutDraft(): Promise<void> {
  try {
    await AsyncStorage.removeItem(ACTIVE_WORKOUT_KEY);
  } catch {
    // Ignore storage remove errors
  }
}

