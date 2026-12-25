import { describe, expect, it } from 'vitest';

import { computeProgressiveOverload, uploadExerciseMedia } from '@/lib/gym';
import { estimateOneRepMax } from '@/lib/stats';
import type { WorkoutSet } from '@/types/database';

function makeSet(weight: number, reps: number, setNumber: number): WorkoutSet {
  return {
    id: `set-${setNumber}`,
    session_id: 'sess-1',
    user_id: 'user-1',
    exercise_id: 'ex-1',
    exercise_order: 0,
    set_number: setNumber,
    weight,
    reps,
    duration_seconds: null,
    completed: true,
    created_at: '2026-05-01T12:00:00Z',
  };
}

describe('gym progressive overload & 1RM', () => {
  it('returns null when there is no previous workout history', () => {
    expect(computeProgressiveOverload(undefined, 8, 12, 'kg')).toBeNull();
    expect(computeProgressiveOverload([], 8, 12, 'kg')).toBeNull();
  });

  it('suggests increasing weight by 2.5 kg when all sets hit repMax', () => {
    const sets = [makeSet(60, 12, 1), makeSet(60, 12, 2), makeSet(60, 13, 3)];
    const suggestion = computeProgressiveOverload(sets, 8, 12, 'kg');
    expect(suggestion).not.toBeNull();
    expect(suggestion?.action).toBe('increase_weight');
    expect(suggestion?.suggestedWeight).toBe(62.5);
    expect(suggestion?.suggestedReps).toBe(8);
  });

  it('suggests increasing weight by 5 lb in lb mode', () => {
    const sets = [makeSet(135, 10, 1), makeSet(135, 10, 2)];
    const suggestion = computeProgressiveOverload(sets, 8, 10, 'lb');
    expect(suggestion?.action).toBe('increase_weight');
    expect(suggestion?.suggestedWeight).toBe(140);
  });

  it('suggests increasing reps when not all sets reached repMax', () => {
    const sets = [makeSet(80, 9, 1), makeSet(80, 8, 2), makeSet(80, 8, 3)];
    const suggestion = computeProgressiveOverload(sets, 8, 12, 'kg');
    expect(suggestion?.action).toBe('increase_reps');
    expect(suggestion?.suggestedWeight).toBe(80);
    expect(suggestion?.suggestedReps).toBe(9);
  });

  it('estimates 1RM using Epley formula', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(100, 10)).toBeCloseTo(133.3, 1);
    expect(estimateOneRepMax(0, 10)).toBe(0);
  });

  it('rejects disallowed MIME types in uploadExerciseMedia', async () => {
    await expect(
      uploadExerciseMedia('user-1', 'file:///test.exe', 'application/x-msdownload')
    ).rejects.toThrow(/Formato de archivo no permitido/i);
  });
});
