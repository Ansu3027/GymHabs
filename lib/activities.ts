import {
  cancelActivityReminder,
  scheduleActivityReminder,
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
import type {
  Activity,
  ActivityCategory,
  ActivityPriority,
} from '@/types/database';

export interface ActivityInput {
  title: string;
  notes?: string | null;
  category: ActivityCategory;
  priority: ActivityPriority;
  due_date: string; // YYYY-MM-DD
  reminder_time: string | null; // HH:MM
  reminder_enabled: boolean;
}

export async function fetchActivities(userId: string): Promise<Activity[]> {
  return withOfflineReadCache(
    `activities_${userId}`,
    async () => {
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', userId)
        .order('is_completed', { ascending: true })
        .order('due_date', { ascending: true })
        .order('reminder_time', { ascending: true, nullsFirst: false });

      if (error) throw error;
      return (data ?? []) as Activity[];
    },
    []
  );
}

export async function createActivity(
  userId: string,
  input: ActivityInput
): Promise<Activity> {
  let notificationId: string | null = null;
  if (input.reminder_enabled && input.reminder_time) {
    notificationId = await scheduleActivityReminder({
      title: input.title.trim(),
      notes: input.notes,
      priority: input.priority,
      dueDate: input.due_date,
      reminderTime: input.reminder_time,
    });
  }

  const { data, error } = await supabase
    .from('activities')
    .insert({
      user_id: userId,
      title: input.title.trim(),
      notes: input.notes?.trim() || null,
      category: input.category,
      priority: input.priority,
      due_date: input.due_date,
      reminder_time: input.reminder_time || null,
      reminder_enabled: input.reminder_enabled,
      notification_id: notificationId,
    })
    .select('*')
    .single();

  if (error) {
    await cancelActivityReminder(notificationId);
    throw error;
  }
  return data as Activity;
}

export async function updateActivity(
  existing: Activity,
  input: ActivityInput
): Promise<Activity> {
  await cancelActivityReminder(existing.notification_id);

  let notificationId: string | null = null;
  if (!existing.is_completed && input.reminder_enabled && input.reminder_time) {
    notificationId = await scheduleActivityReminder({
      title: input.title.trim(),
      notes: input.notes,
      priority: input.priority,
      dueDate: input.due_date,
      reminderTime: input.reminder_time,
    });
  }

  const { data, error } = await supabase
    .from('activities')
    .update({
      title: input.title.trim(),
      notes: input.notes?.trim() || null,
      category: input.category,
      priority: input.priority,
      due_date: input.due_date,
      reminder_time: input.reminder_time || null,
      reminder_enabled: input.reminder_enabled,
      notification_id: notificationId,
      updated_at: new Date().toISOString(),
    })
    .eq('id', existing.id)
    .select('*')
    .single();

  if (error) throw error;
  return data as Activity;
}

export async function toggleActivityComplete(activity: Activity): Promise<Activity> {
  const nextCompleted = !activity.is_completed;
  let nextNotificationId: string | null = activity.notification_id;

  if (nextCompleted) {
    await cancelActivityReminder(activity.notification_id);
    nextNotificationId = null;
  } else if (activity.reminder_enabled && activity.reminder_time) {
    nextNotificationId = await scheduleActivityReminder({
      title: activity.title,
      notes: activity.notes,
      priority: activity.priority,
      dueDate: activity.due_date,
      reminderTime: activity.reminder_time,
    });
  }

  const nowIso = new Date().toISOString();
  const completedAt = nextCompleted ? nowIso : null;

  try {
    const { data, error } = await supabase
      .from('activities')
      .update({
        is_completed: nextCompleted,
        completed_at: completedAt,
        notification_id: nextNotificationId,
        updated_at: nowIso,
      })
      .eq('id', activity.id)
      .select('*')
      .single();

    if (error) throw error;
    markOnline();
    return data as Activity;
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    markOffline();
    await enqueueOfflineOperation({
      userId: activity.user_id,
      type: 'activity_toggle',
      payload: {
        activityId: activity.id,
        is_completed: nextCompleted,
        completed_at: completedAt,
        updated_at: nowIso,
      },
    });

    const updatedActivity: Activity = {
      ...activity,
      is_completed: nextCompleted,
      completed_at: completedAt,
      notification_id: nextNotificationId,
      updated_at: nowIso,
    };

    const cached = await loadOfflineCache<Activity[]>(`activities_${activity.user_id}`);
    if (cached) {
      await saveOfflineCache(
        `activities_${activity.user_id}`,
        cached.map((a) => (a.id === activity.id ? updatedActivity : a))
      );
    }

    return updatedActivity;
  }
}

export async function deleteActivity(activity: Activity): Promise<void> {
  await cancelActivityReminder(activity.notification_id);
  const { error } = await supabase.from('activities').delete().eq('id', activity.id);
  if (error) throw error;
}
