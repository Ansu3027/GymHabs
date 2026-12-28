import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import {
  type Activity,
  type Habit,
  PRIORITY_LABELS,
  type PriorityLevel,
} from '@/types/database';

export type NotificationSoundId =
  | 'default'
  | 'bell.wav'
  | 'gym_chime.wav'
  | 'pulse.wav'
  | 'silent';

export const NOTIFICATION_SOUND_OPTIONS: {
  id: NotificationSoundId;
  label: string;
  subtitle: string;
}[] = [
  { id: 'default', label: 'Predeterminado', subtitle: 'Tono normal de tu teléfono' },
  { id: 'bell.wav', label: 'Campana suave', subtitle: 'Tono armónico limpio' },
  { id: 'gym_chime.wav', label: 'Energía Gym', subtitle: 'Acorde ascendente motivador' },
  { id: 'pulse.wav', label: 'Pulso digital', subtitle: 'Doble aviso corto y claro' },
  { id: 'silent', label: 'Solo vibración', subtitle: 'Sin sonido, solo alerta visual/vibración' },
];

const SOUND_STORAGE_KEY = '@gymhabs_notification_sound';
const REST_TIMER_NOTIF_KEY = '@gymhabs_rest_timer_notif_id';
const DEFAULT_CHANNEL_ID = 'gymhabs-reminders';
const createdChannels = new Set<string>();

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      const pref = await getNotificationSoundPreference();
      return {
        shouldPlaySound: pref !== 'silent',
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      };
    },
  });
}

export async function getNotificationSoundPreference(): Promise<NotificationSoundId> {
  try {
    const saved = await AsyncStorage.getItem(SOUND_STORAGE_KEY);
    if (
      saved === 'default' ||
      saved === 'bell.wav' ||
      saved === 'gym_chime.wav' ||
      saved === 'pulse.wav' ||
      saved === 'silent'
    ) {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'default';
}

export async function setNotificationSoundPreference(
  soundId: NotificationSoundId
): Promise<void> {
  try {
    await AsyncStorage.setItem(SOUND_STORAGE_KEY, soundId);
  } catch {
    // Ignore storage write errors
  }
}

async function ensureChannelForSound(
  soundId: NotificationSoundId
): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined;

  const channelId =
    soundId === 'default'
      ? DEFAULT_CHANNEL_ID
      : `gymhabs-${soundId.replace('.wav', '')}`;

  if (createdChannels.has(channelId)) return channelId;

  try {
    const channelConfig: Notifications.NotificationChannelInput = {
      name:
        soundId === 'silent'
          ? 'Recordatorios (Solo vibración)'
          : `Recordatorios (${NOTIFICATION_SOUND_OPTIONS.find((o) => o.id === soundId)?.label ?? 'GymHabs'})`,
      importance: Notifications.AndroidImportance.MAX,
      enableVibrate: true,
    };

    if (soundId === 'silent') {
      channelConfig.sound = null;
    } else if (soundId !== 'default') {
      channelConfig.sound = soundId;
    }

    await Notifications.setNotificationChannelAsync(channelId, channelConfig);
    createdChannels.add(channelId);
    return channelId;
  } catch (err) {
    // In Expo Go Android, custom raw sound channels may be rejected — fall back to MAX default channel
    console.warn('[GymHabs] Canal personalizado omitido en este entorno:', err);
    if (soundId !== 'default') {
      return ensureChannelForSound('default');
    }
    return undefined;
  }
}

export async function ensureNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  try {
    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;

    if (status !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }

    return status === 'granted';
  } catch (err) {
    console.warn('[GymHabs] Error solicitando permisos de notificación:', err);
    return false;
  }
}

async function resolveSoundAndChannel(): Promise<{
  sound: boolean | string;
  channelId?: string;
}> {
  const pref = await getNotificationSoundPreference();
  const channelId = await ensureChannelForSound(pref);

  if (pref === 'silent') {
    return { sound: false, channelId };
  }
  if (pref === 'default') {
    return { sound: true, channelId };
  }
  // Custom bundled WAV sound (native in APK/EAS build; falls back gracefully in Expo Go)
  return { sound: channelId || Platform.OS === 'ios' ? pref : true, channelId };
}

function parseTime(reminderTime: string | null): { hour: number; minute: number } | null {
  if (!reminderTime) return null;
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(reminderTime.trim());
  if (!timeMatch) return null;
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export type TimePeriod = 'AM' | 'PM';

/**
 * Convierte "HH:MM" (24h) a formato 12h legible, ej. "18:30" -> "6:30 PM", "08:00" -> "8:00 AM".
 */
export function formatTime12h(time24: string | null | undefined): string {
  const parsed = parseTime(time24 ?? null);
  if (!parsed) return time24 ?? '';
  const period: TimePeriod = parsed.hour >= 12 ? 'PM' : 'AM';
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;
  return `${hour12}:${String(parsed.minute).padStart(2, '0')} ${period}`;
}

/**
 * Divide "HH:MM" (24h) en `{ time12: "6:30", period: "PM" }` para inputs 12h.
 */
export function splitTime24To12(
  time24: string | null | undefined,
  fallback = '08:00'
): { time12: string; period: TimePeriod } {
  const parsed = parseTime(time24 ?? null) ?? parseTime(fallback) ?? { hour: 8, minute: 0 };
  const period: TimePeriod = parsed.hour >= 12 ? 'PM' : 'AM';
  const hour12 = parsed.hour % 12 === 0 ? 12 : parsed.hour % 12;
  return {
    time12: `${hour12}:${String(parsed.minute).padStart(2, '0')}`,
    period,
  };
}

/**
 * Convierte hora 12h ("6:30" + "PM") a "HH:MM" (24h) para guardar y programar alarmas.
 */
export function parseTime12To24(time12: string, period: TimePeriod): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time12.trim());
  if (!match) return null;
  const rawHour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute < 0 || minute > 59) return null;

  // Si alguien escribe 13-23 directamente, aceptarlo sin romper
  if (rawHour >= 13 && rawHour <= 23) {
    return `${String(rawHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  }
  if (rawHour < 1 || rawHour > 12) return null;

  let hour24 = rawHour % 12;
  if (period === 'PM') hour24 += 12;
  return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function buildReminderDate(dueDate: string, reminderTime: string | null): Date | null {
  if (!dueDate || !reminderTime) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate.trim());
  const parsedTime = parseTime(reminderTime);
  if (!dateMatch || !parsedTime) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const target = new Date(year, month, day, parsedTime.hour, parsedTime.minute, 0, 0);
  if (Number.isNaN(target.getTime())) return null;
  return target;
}

function formatPriorityTitle(priority: PriorityLevel, title: string): string {
  const p = PRIORITY_LABELS[priority] ?? PRIORITY_LABELS.important;
  return `${p.emoji} [${p.label.toUpperCase()}] ${title}`;
}

export async function scheduleActivityReminder(params: {
  title: string;
  notes?: string | null;
  priority?: PriorityLevel;
  dueDate: string;
  reminderTime: string | null;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  const targetDate = buildReminderDate(params.dueDate, params.reminderTime);
  if (!targetDate || targetDate.getTime() <= Date.now() + 2000) {
    return null;
  }

  const granted = await ensureNotificationPermissions();
  if (!granted) return null;

  const { sound, channelId } = await resolveSoundAndChannel();

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: formatPriorityTitle(params.priority ?? 'important', params.title),
        body:
          params.notes?.trim() ||
          'Es momento de realizar tu actividad programada en GymHabs.',
        sound,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: targetDate,
        delivery: 'alarmClock',
        ...(channelId ? { channelId } : {}),
      },
    });
    return id;
  } catch (err) {
    console.warn('[GymHabs] Error programando recordatorio de actividad:', err);
    return null;
  }
}

export async function cancelActivityReminder(
  notificationId: string | null | undefined
): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if already delivered or removed
  }
}

function isoToExpoWeekday(isoDay: number): number {
  return isoDay === 7 ? 1 : isoDay + 1;
}

export async function scheduleHabitReminders(params: {
  name: string;
  description?: string | null;
  priority?: PriorityLevel;
  scheduledDays: number[];
  reminderTime: string | null;
}): Promise<string[]> {
  if (Platform.OS === 'web') return [];
  const parsedTime = parseTime(params.reminderTime);
  if (!parsedTime) return [];

  const granted = await ensureNotificationPermissions();
  if (!granted) return [];

  const { sound, channelId } = await resolveSoundAndChannel();
  const content = {
    title: formatPriorityTitle(params.priority ?? 'important', params.name),
    body:
      params.description?.trim() ||
      '¡Hora de cumplir tu hábito y mantener tu racha en GymHabs!',
    sound,
    priority: Notifications.AndroidNotificationPriority.MAX,
  };

  const days =
    params.scheduledDays && params.scheduledDays.length > 0
      ? params.scheduledDays
      : [1, 2, 3, 4, 5, 6, 7];

  try {
    if (days.length === 7) {
      const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: parsedTime.hour,
          minute: parsedTime.minute,
          delivery: 'alarmClock',
          ...(channelId ? { channelId } : {}),
        },
      });
      return [id];
    }

    const ids: string[] = [];
    for (const isoDay of days) {
      const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: isoToExpoWeekday(isoDay),
          hour: parsedTime.hour,
          minute: parsedTime.minute,
          delivery: 'alarmClock',
          ...(channelId ? { channelId } : {}),
        },
      });
      ids.push(id);
    }
    return ids;
  } catch (err) {
    console.warn('[GymHabs] Error programando recordatorio de hábito:', err);
    return [];
  }
}

export async function cancelHabitReminders(
  notificationIds: string[] | null | undefined
): Promise<void> {
  if (Platform.OS === 'web' || !notificationIds || notificationIds.length === 0) return;
  await Promise.all(notificationIds.map((id) => cancelActivityReminder(id)));
}

export async function sendTestReminderNotification(): Promise<{
  ok: boolean;
  error?: string;
}> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      error: 'Las notificaciones locales funcionan en tu teléfono (Android / iOS).',
    };
  }

  const granted = await ensureNotificationPermissions();
  if (!granted) {
    return {
      ok: false,
      error: 'Activa los permisos de notificación para Expo Go / GymHabs en los ajustes de tu teléfono.',
    };
  }

  const { sound, channelId } = await resolveSoundAndChannel();

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🟠 [IMPORTANTE] Recordatorio de GymHabs activo',
        body: 'Tus notificaciones de hábitos y actividades están funcionando correctamente.',
        sound,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        ...(channelId ? { channelId } : {}),
      },
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'No se pudo programar la notificación.',
    };
  }
}

export async function getScheduledReminderCount(): Promise<number> {
  if (Platform.OS === 'web') return 0;
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    return all.length;
  } catch {
    return 0;
  }
}

export async function resyncAllUserReminders(
  userId: string
): Promise<{ scheduled: number; granted: boolean }> {
  if (Platform.OS === 'web') return { scheduled: 0, granted: false };

  const granted = await ensureNotificationPermissions();
  if (!granted) return { scheduled: 0, granted: false };

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore cancel errors
  }

  let scheduled = 0;

  const [habitsRes, activitiesRes] = await Promise.all([
    supabase
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .eq('is_archived', false)
      .eq('reminder_enabled', true),
    supabase
      .from('activities')
      .select('*')
      .eq('user_id', userId)
      .eq('is_completed', false)
      .eq('reminder_enabled', true),
  ]);

  const habits = (habitsRes.data ?? []) as Habit[];
  for (const h of habits) {
    if (!h.reminder_time) continue;
    const ids = await scheduleHabitReminders({
      name: h.name,
      description: h.description,
      priority: h.priority,
      scheduledDays: h.scheduled_days,
      reminderTime: h.reminder_time,
    });
    scheduled += ids.length;
    if (ids.length > 0) {
      await supabase
        .from('habits')
        .update({ notification_ids: ids })
        .eq('id', h.id);
    }
  }

  const activities = (activitiesRes.data ?? []) as Activity[];
  for (const a of activities) {
    if (!a.reminder_time) continue;
    const id = await scheduleActivityReminder({
      title: a.title,
      notes: a.notes,
      priority: a.priority,
      dueDate: a.due_date,
      reminderTime: a.reminder_time,
    });
    if (id) {
      scheduled += 1;
      await supabase
        .from('activities')
        .update({ notification_id: id })
        .eq('id', a.id);
    }
  }

  return { scheduled, granted: true };
}

export async function cancelRestTimerNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const existingId = await AsyncStorage.getItem(REST_TIMER_NOTIF_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId).catch(() => {});
      await AsyncStorage.removeItem(REST_TIMER_NOTIF_KEY);
    }
  } catch {
    // Ignore storage/cancel errors
  }
}

export async function scheduleRestTimerNotification(
  endAtMs: number,
  exerciseName?: string
): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  if (!Number.isFinite(endAtMs) || endAtMs <= Date.now() + 1000) {
    await cancelRestTimerNotification();
    return null;
  }

  const granted = await ensureNotificationPermissions();
  if (!granted) return null;

  await cancelRestTimerNotification();

  const { sound, channelId } = await resolveSoundAndChannel();

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '⏱️ ¡Descanso terminado!',
        body: exerciseName
          ? `Listo para tu siguiente serie de ${exerciseName}.`
          : 'Listo para tu siguiente serie. ¡A darle!',
        sound,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(endAtMs),
        delivery: 'alarmClock',
        ...(channelId ? { channelId } : {}),
      },
    });
    await AsyncStorage.setItem(REST_TIMER_NOTIF_KEY, id);
    return id;
  } catch (err) {
    console.warn('[GymHabs] Error programando notificación de descanso:', err);
    return null;
  }
}
