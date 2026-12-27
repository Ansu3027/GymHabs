import {
  cancelHabitReminders,
  scheduleHabitReminders,
} from '@/lib/notifications';
import {
  enqueueOfflineOperation,
  isNetworkError,
  loadOfflineCache,
  markOffline,
  markOnline,
  saveOfflineCache,
  withOfflineReadCache,
} from '@/lib/offlineSync';
import { supabase } from '@/lib/supabase';
import {
  type ActivityCategory,
  type FrequencyType,
  getIsoWeekday,
  type Habit,
  type HabitLog,
  type PriorityLevel,
  type TrackingType,
} from '@/types/database';

export interface HabitWithStats {
  habit: Habit;
  todayLog: HabitLog | null;
  currentStreak: number;
  bestStreak: number;
  completedThisWeek: number;
  isDueToday: boolean;
  progressionSuggestion: {
    nextTarget: number;
    streakDays: number;
  } | null;
}

export interface HabitInput {
  name: string;
  description?: string | null;
  frequency_type: FrequencyType;
  target_days_per_week: number;
  scheduled_days: number[];
  tracking_type: TrackingType;
  current_target: number;
  step_increment: number;
  progression_streak_days: number;
  unit_label?: string | null;
  color_hex: string;
  category?: ActivityCategory;
  priority?: PriorityLevel;
  reminder_enabled?: boolean;
  reminder_time?: string | null;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + delta);
  return next;
}

function getMondayOfWeek(date: Date): Date {
  const isoDay = getIsoWeekday(date); // 1 = Mon .. 7 = Sun
  return addDays(date, -(isoDay - 1));
}

export function isHabitDueOnDate(habit: Habit, date: Date = new Date()): boolean {
  if (habit.frequency_type === 'daily') {
    if (!habit.scheduled_days || habit.scheduled_days.length === 0) return true;
    return habit.scheduled_days.includes(getIsoWeekday(date));
  }
  // Weekly habits are due on their scheduled days (or any day if none specified)
  if (!habit.scheduled_days || habit.scheduled_days.length === 0) return true;
  return habit.scheduled_days.includes(getIsoWeekday(date));
}

export function computeHabitStats(
  habit: Habit,
  logs: HabitLog[],
  today: Date = new Date()
): HabitWithStats {
  const todayKey = getLocalDateKey(today);
  const completedDates = new Set<string>();
  let todayLog: HabitLog | null = null;

  for (const log of logs) {
    if (log.log_date === todayKey) {
      todayLog = log;
    }
    if (log.completed) {
      completedDates.add(log.log_date);
    }
  }

  // Count completions in current Mon..Sun week
  const monday = getMondayOfWeek(today);
  let completedThisWeek = 0;
  for (let i = 0; i < 7; i += 1) {
    const key = getLocalDateKey(addDays(monday, i));
    if (completedDates.has(key)) {
      completedThisWeek += 1;
    }
  }

  // Compute current streak walking backwards from today (or yesterday if not yet done today)
  let currentStreak = 0;
  let cursor = completedDates.has(todayKey) ? today : addDays(today, -1);

  for (let i = 0; i < 365; i += 1) {
    const key = getLocalDateKey(cursor);
    if (completedDates.has(key)) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else if (!isHabitDueOnDate(habit, cursor)) {
      // Skip non-scheduled rest days without breaking the streak
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Compute best streak across fetched logs (up to 90 days)
  let bestStreak = currentStreak;
  let running = 0;
  for (let i = 90; i >= 0; i -= 1) {
    const day = addDays(today, -i);
    const key = getLocalDateKey(day);
    if (completedDates.has(key)) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else if (isHabitDueOnDate(habit, day)) {
      running = 0;
    }
  }

  const canProgress =
    habit.tracking_type === 'numeric' &&
    Number(habit.step_increment) > 0 &&
    currentStreak >= habit.progression_streak_days;

  const progressionSuggestion = canProgress
    ? {
        nextTarget: Number(
          (Number(habit.current_target) + Number(habit.step_increment)).toFixed(2)
        ),
        streakDays: currentStreak,
      }
    : null;

  return {
    habit,
    todayLog,
    currentStreak,
    bestStreak,
    completedThisWeek,
    isDueToday: isHabitDueOnDate(habit, today),
    progressionSuggestion,
  };
}

export async function fetchHabitsWithStats(userId: string): Promise<HabitWithStats[]> {
  return withOfflineReadCache(
    `habits_${userId}`,
    async () => {
      const sinceDate = getLocalDateKey(addDays(new Date(), -90));

      const [habitsRes, logsRes] = await Promise.all([
        supabase
          .from('habits')
          .select('*')
          .eq('user_id', userId)
          .eq('is_archived', false)
          .order('created_at', { ascending: true }),
        supabase
          .from('habit_logs')
          .select('*')
          .eq('user_id', userId)
          .gte('log_date', sinceDate)
          .order('log_date', { ascending: false }),
      ]);

      if (habitsRes.error) throw habitsRes.error;
      if (logsRes.error) throw logsRes.error;

      const habits = (habitsRes.data ?? []) as Habit[];
      const logs = (logsRes.data ?? []) as HabitLog[];

      const logsByHabit = new Map<string, HabitLog[]>();
      for (const log of logs) {
        const existing = logsByHabit.get(log.habit_id);
        if (existing) {
          existing.push(log);
        } else {
          logsByHabit.set(log.habit_id, [log]);
        }
      }

      const now = new Date();
      return habits.map((habit) =>
        computeHabitStats(habit, logsByHabit.get(habit.id) ?? [], now)
      );
    },
    []
  );
}

export async function createHabit(userId: string, input: HabitInput): Promise<Habit> {
  const category: ActivityCategory = input.category ?? 'personal';
  const priority: PriorityLevel = input.priority ?? 'important';
  const reminderEnabled = Boolean(input.reminder_enabled && input.reminder_time);
  const notificationIds = reminderEnabled
    ? await scheduleHabitReminders({
        name: input.name.trim(),
        description: input.description,
        priority,
        scheduledDays: input.scheduled_days,
        reminderTime: input.reminder_time ?? null,
      })
    : [];

  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: userId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      frequency_type: input.frequency_type,
      target_days_per_week: input.target_days_per_week,
      scheduled_days: input.scheduled_days,
      tracking_type: input.tracking_type,
      current_target: input.current_target,
      step_increment: input.step_increment,
      progression_streak_days: input.progression_streak_days,
      unit_label: input.unit_label?.trim() || null,
      color_hex: input.color_hex,
      category,
      priority,
      reminder_enabled: reminderEnabled,
      reminder_time: reminderEnabled ? input.reminder_time ?? null : null,
      notification_ids: notificationIds,
    })
    .select('*')
    .single();

  if (error) {
    await cancelHabitReminders(notificationIds);
    throw error;
  }
  return data as Habit;
}

export async function updateHabit(
  habitId: string,
  input: Partial<HabitInput>,
  previousNotificationIds?: string[]
): Promise<Habit> {
  let notificationPayload: { notification_ids?: string[] } = {};

  if (
    previousNotificationIds !== undefined &&
    input.reminder_enabled !== undefined
  ) {
    await cancelHabitReminders(previousNotificationIds);
    if (input.reminder_enabled && input.reminder_time && input.name) {
      const nextIds = await scheduleHabitReminders({
        name: input.name.trim(),
        description: input.description,
        priority: input.priority ?? 'important',
        scheduledDays: input.scheduled_days ?? [1, 2, 3, 4, 5, 6, 7],
        reminderTime: input.reminder_time,
      });
      notificationPayload = { notification_ids: nextIds };
    } else {
      notificationPayload = { notification_ids: [] };
    }
  }

  const { data, error } = await supabase
    .from('habits')
    .update({
      ...input,
      ...notificationPayload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', habitId)
    .select('*')
    .single();

  if (error) throw error;
  return data as Habit;
}

export async function archiveHabit(
  habitId: string,
  notificationIds?: string[]
): Promise<void> {
  await cancelHabitReminders(notificationIds);
  const { error } = await supabase
    .from('habits')
    .update({
      is_archived: true,
      notification_ids: [],
      updated_at: new Date().toISOString(),
    })
    .eq('id', habitId);

  if (error) throw error;
}

export async function upsertHabitLog(
  userId: string,
  habit: Habit,
  valueCompleted: number,
  date: Date = new Date()
): Promise<HabitLog> {
  const logDate = getLocalDateKey(date);
  const clamped = Math.max(0, Number(valueCompleted.toFixed(2)));
  const completed =
    habit.tracking_type === 'boolean'
      ? clamped >= 1
      : clamped >= Number(habit.current_target);
  const nowIso = new Date().toISOString();

  const payload = {
    habit_id: habit.id,
    user_id: userId,
    log_date: logDate,
    value_completed: clamped,
    completed,
    updated_at: nowIso,
  };

  try {
    const { data, error } = await supabase
      .from('habit_logs')
      .upsert(payload, { onConflict: 'habit_id,log_date' })
      .select('*')
      .single();

    if (error) throw error;
    markOnline();
    return data as HabitLog;
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    markOffline();
    await enqueueOfflineOperation({
      userId,
      type: 'habit_log_upsert',
      payload,
    });

    const localLog: HabitLog = {
      id: `offline-log-${habit.id}-${logDate}`,
      habit_id: habit.id,
      user_id: userId,
      log_date: logDate,
      value_completed: clamped,
      completed,
      notes: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const cached = await loadOfflineCache<HabitWithStats[]>(`habits_${userId}`);
    if (cached) {
      const updated = cached.map((item) =>
        item.habit.id === habit.id
          ? {
              ...item,
              todayLog: localLog,
              currentStreak: completed
                ? Math.max(1, item.currentStreak + (item.todayLog?.completed ? 0 : 1))
                : Math.max(0, item.currentStreak - (item.todayLog?.completed ? 1 : 0)),
            }
          : item
      );
      await saveOfflineCache(`habits_${userId}`, updated);
    }

    return localLog;
  }
}

export async function acceptHabitProgression(
  habit: Habit,
  nextTarget: number
): Promise<Habit> {
  return updateHabit(habit.id, { current_target: nextTarget });
}

