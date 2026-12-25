import { describe, expect, it } from 'vitest';

import {
  computeHabitStats,
  getLocalDateKey,
  isHabitDueOnDate,
} from '@/lib/habits';
import type { Habit, HabitLog } from '@/types/database';

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'habit-1',
    user_id: 'user-1',
    name: 'Leer 20 min',
    description: null,
    frequency_type: 'daily',
    target_days_per_week: 7,
    scheduled_days: [1, 2, 3, 4, 5, 6, 7],
    tracking_type: 'numeric',
    current_target: 20,
    step_increment: 5,
    progression_streak_days: 3,
    unit_label: 'min',
    color_hex: '#22C55E',
    category: 'study',
    priority: 'important',
    reminder_enabled: false,
    reminder_time: null,
    notification_ids: [],
    is_archived: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

function makeLog(dateKey: string, completed = true, value = 20): HabitLog {
  return {
    id: `log-${dateKey}`,
    habit_id: 'habit-1',
    user_id: 'user-1',
    log_date: dateKey,
    value_completed: value,
    completed,
    notes: null,
    created_at: `${dateKey}T10:00:00Z`,
    updated_at: `${dateKey}T10:00:00Z`,
  };
}

describe('habits logic', () => {
  it('formats local date keys as YYYY-MM-DD', () => {
    const d = new Date(2026, 4, 7); // May 7, 2026
    expect(getLocalDateKey(d)).toBe('2026-05-07');
  });

  it('evaluates scheduled weekdays correctly', () => {
    const monWedFri = makeHabit({ scheduled_days: [1, 3, 5] });
    expect(isHabitDueOnDate(monWedFri, new Date(2026, 4, 4))).toBe(true); // Mon
    expect(isHabitDueOnDate(monWedFri, new Date(2026, 4, 5))).toBe(false); // Tue
    expect(isHabitDueOnDate(monWedFri, new Date(2026, 4, 6))).toBe(true); // Wed
  });

  it('computes current streak and suggests progression when threshold reached', () => {
    const habit = makeHabit({
      current_target: 20,
      step_increment: 5,
      progression_streak_days: 3,
    });
    const today = new Date(2026, 4, 10); // Sun
    const logs = [
      makeLog('2026-05-10', true),
      makeLog('2026-05-09', true),
      makeLog('2026-05-08', true),
    ];

    const stats = computeHabitStats(habit, logs, today);
    expect(stats.currentStreak).toBe(3);
    expect(stats.bestStreak).toBe(3);
    expect(stats.completedThisWeek).toBe(3);
    expect(stats.progressionSuggestion).toEqual({
      nextTarget: 25,
      streakDays: 3,
    });
  });

  it('preserves streak across non-scheduled rest days', () => {
    const monWedFri = makeHabit({
      scheduled_days: [1, 3, 5],
      progression_streak_days: 7,
    });
    // Friday May 8, 2026; completed Wed May 6 and Fri May 8 (Thu May 7 is rest day)
    const today = new Date(2026, 4, 8);
    const logs = [makeLog('2026-05-08', true), makeLog('2026-05-06', true)];

    const stats = computeHabitStats(monWedFri, logs, today);
    expect(stats.currentStreak).toBe(2);
    expect(stats.progressionSuggestion).toBeNull();
  });
});
