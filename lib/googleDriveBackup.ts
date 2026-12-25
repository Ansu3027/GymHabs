import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';

const GOOGLE_TOKEN_KEY = '@gymhabs_google_provider_token';
const LAST_BACKUP_KEY = '@gymhabs_last_drive_backup';
const LOCAL_BACKUP_KEY = '@gymhabs_local_backup_snapshot';
const BACKUP_FILENAME = 'gymhabs-backup.json';

/**
 * Cambia a `true` cuando quieras volver a mostrar
 * "Continuar con Google" y "Copia en Google Drive".
 */
export const ENABLE_GOOGLE_FEATURES = false;

export interface LocalBackupInfo {
  exportedAt: string;
  habits: number;
  routines: number;
  activities: number;
  sessions: number;
}

export interface GymHabsBackupPayload {
  version: number;
  exportedAt: string;
  userId: string;
  data: {
    profile: Record<string, unknown> | null;
    habits: Record<string, unknown>[];
    habit_logs: Record<string, unknown>[];
    custom_exercises: Record<string, unknown>[];
    routines: Record<string, unknown>[];
    routine_exercises: Record<string, unknown>[];
    workout_sessions: Record<string, unknown>[];
    workout_sets: Record<string, unknown>[];
    activities: Record<string, unknown>[];
  };
}

export async function saveGoogleProviderToken(token: string | null): Promise<void> {
  try {
    if (token) {
      await AsyncStorage.setItem(GOOGLE_TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(GOOGLE_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getGoogleProviderToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(GOOGLE_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getLastDriveBackupDate(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LAST_BACKUP_KEY);
  } catch {
    return null;
  }
}

export async function exportUserBackup(userId: string): Promise<GymHabsBackupPayload> {
  const [
    profileRes,
    habitsRes,
    habitLogsRes,
    customExRes,
    routinesRes,
    routineExRes,
    sessionsRes,
    setsRes,
    activitiesRes,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('habits').select('*').eq('user_id', userId),
    supabase.from('habit_logs').select('*').eq('user_id', userId),
    supabase
      .from('exercises')
      .select('*')
      .eq('user_id', userId)
      .eq('is_custom', true),
    supabase.from('routines').select('*').eq('user_id', userId),
    supabase.from('routine_exercises').select('*').eq('user_id', userId),
    supabase.from('workout_sessions').select('*').eq('user_id', userId),
    supabase.from('workout_sets').select('*').eq('user_id', userId),
    supabase.from('activities').select('*').eq('user_id', userId),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    userId,
    data: {
      profile: (profileRes.data as Record<string, unknown>) ?? null,
      habits: (habitsRes.data as Record<string, unknown>[]) ?? [],
      habit_logs: (habitLogsRes.data as Record<string, unknown>[]) ?? [],
      custom_exercises: (customExRes.data as Record<string, unknown>[]) ?? [],
      routines: (routinesRes.data as Record<string, unknown>[]) ?? [],
      routine_exercises: (routineExRes.data as Record<string, unknown>[]) ?? [],
      workout_sessions: (sessionsRes.data as Record<string, unknown>[]) ?? [],
      workout_sets: (setsRes.data as Record<string, unknown>[]) ?? [],
      activities: (activitiesRes.data as Record<string, unknown>[]) ?? [],
    },
  };
}

async function findExistingBackupFileId(googleToken: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${BACKUP_FILENAME}' and trashed=false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${googleToken}` },
    }
  );

  if (res.status === 401) {
    throw new Error('Tu sesión de Google Drive expiró. Vuelve a conectar con Google.');
  }
  if (!res.ok) {
    throw new Error(`Error consultando Google Drive (${res.status}).`);
  }

  const json = (await res.json()) as { files?: { id: string }[] };
  return json.files?.[0]?.id ?? null;
}

export async function backupToGoogleDrive(
  userId: string,
  googleToken: string
): Promise<{ exportedAt: string; fileId: string }> {
  const payload = await exportUserBackup(userId);
  const bodyJson = JSON.stringify(payload, null, 2);

  const existingId = await findExistingBackupFileId(googleToken);
  let fileId: string;

  if (existingId) {
    const patchRes = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${googleToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        body: bodyJson,
      }
    );
    if (!patchRes.ok) {
      throw new Error(`No se pudo actualizar la copia en Drive (${patchRes.status}).`);
    }
    fileId = existingId;
  } else {
    const boundary = 'gymhabs_backup_boundary_928374';
    const metadata = JSON.stringify({
      name: BACKUP_FILENAME,
      mimeType: 'application/json',
    });
    const multipartBody =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${metadata}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${bodyJson}\r\n` +
      `--${boundary}--`;

    const postRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${googleToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );
    if (!postRes.ok) {
      throw new Error(`No se pudo crear la copia en Drive (${postRes.status}).`);
    }
    const created = (await postRes.json()) as { id: string };
    fileId = created.id;
  }

  await AsyncStorage.setItem(LAST_BACKUP_KEY, payload.exportedAt);
  return { exportedAt: payload.exportedAt, fileId };
}

export async function restoreFromGoogleDrive(
  userId: string,
  googleToken: string
): Promise<{ restoredCounts: { habits: number; routines: number; activities: number } }> {
  const fileId = await findExistingBackupFileId(googleToken);
  if (!fileId) {
    throw new Error('No se encontró ninguna copia (gymhabs-backup.json) en tu Google Drive.');
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    {
      headers: { Authorization: `Bearer ${googleToken}` },
    }
  );
  if (!res.ok) {
    throw new Error(`Error descargando la copia desde Google Drive (${res.status}).`);
  }

  const payload = (await res.json()) as GymHabsBackupPayload;
  return restoreBackupPayload(userId, payload);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeRows(
  rows: unknown,
  userId: string,
  extra?: Record<string, unknown>
): Record<string, unknown>[] {
  if (!Array.isArray(rows)) return [];
  const out: Record<string, unknown>[] = [];
  for (const row of rows) {
    if (!isPlainObject(row)) continue;
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(row)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      clean[key] = val;
    }
    out.push({ ...clean, ...extra, user_id: userId });
  }
  return out;
}

export function validateBackupPayload(payload: unknown): GymHabsBackupPayload {
  if (!isPlainObject(payload) || !isPlainObject(payload.data)) {
    throw new Error('El archivo de respaldo no tiene un formato válido.');
  }
  if (typeof payload.version !== 'number' || payload.version !== 1) {
    throw new Error('Versión de respaldo no soportada.');
  }
  return payload as unknown as GymHabsBackupPayload;
}

export async function restoreBackupPayload(
  userId: string,
  rawPayload: GymHabsBackupPayload
): Promise<{ restoredCounts: { habits: number; routines: number; activities: number } }> {
  const payload = validateBackupPayload(rawPayload);

  const habits = sanitizeRows(payload.data.habits, userId);
  const habitLogs = sanitizeRows(payload.data.habit_logs, userId);
  const customExercises = sanitizeRows(payload.data.custom_exercises, userId, {
    is_custom: true,
  });
  const routines = sanitizeRows(payload.data.routines, userId);
  const routineExercises = sanitizeRows(payload.data.routine_exercises, userId);
  const workoutSessions = sanitizeRows(payload.data.workout_sessions, userId);
  const workoutSets = sanitizeRows(payload.data.workout_sets, userId);
  const activities = sanitizeRows(payload.data.activities, userId);

  const tables: { name: string; rows: Record<string, unknown>[] }[] = [
    { name: 'habits', rows: habits },
    { name: 'habit_logs', rows: habitLogs },
    { name: 'exercises', rows: customExercises },
    { name: 'routines', rows: routines },
    { name: 'routine_exercises', rows: routineExercises },
    { name: 'workout_sessions', rows: workoutSessions },
    { name: 'workout_sets', rows: workoutSets },
    { name: 'activities', rows: activities },
  ];

  for (const table of tables) {
    if (table.rows.length === 0) continue;
    const { error } = await supabase
      .from(table.name)
      .upsert(table.rows, { onConflict: 'id' });
    if (error) {
      throw new Error(`Error restaurando ${table.name}: ${error.message}`);
    }
  }

  return {
    restoredCounts: {
      habits: habits.length,
      routines: routines.length,
      activities: activities.length,
    },
  };
}

export async function saveLocalBackup(userId: string): Promise<LocalBackupInfo> {
  const payload = await exportUserBackup(userId);
  await AsyncStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(payload));
  return {
    exportedAt: payload.exportedAt,
    habits: payload.data.habits.length,
    routines: payload.data.routines.length,
    activities: payload.data.activities.length,
    sessions: payload.data.workout_sessions.length,
  };
}

export async function getLocalBackupInfo(): Promise<LocalBackupInfo | null> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_BACKUP_KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw) as GymHabsBackupPayload;
    if (!payload?.data) return null;
    return {
      exportedAt: payload.exportedAt,
      habits: payload.data.habits?.length ?? 0,
      routines: payload.data.routines?.length ?? 0,
      activities: payload.data.activities?.length ?? 0,
      sessions: payload.data.workout_sessions?.length ?? 0,
    };
  } catch {
    return null;
  }
}

export async function restoreLocalBackup(
  userId: string
): Promise<{ restoredCounts: { habits: number; routines: number; activities: number } }> {
  const raw = await AsyncStorage.getItem(LOCAL_BACKUP_KEY);
  if (!raw) {
    throw new Error('No hay ninguna copia de seguridad guardada en este dispositivo.');
  }
  const payload = JSON.parse(raw) as GymHabsBackupPayload;
  return restoreBackupPayload(userId, payload);
}

export async function exportBackupJsonString(userId: string): Promise<string> {
  const payload = await exportUserBackup(userId);
  await AsyncStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(payload));
  return JSON.stringify(payload, null, 2);
}

export async function restoreFromJsonString(
  userId: string,
  rawJson: string
): Promise<{ restoredCounts: { habits: number; routines: number; activities: number } }> {
  let parsed: GymHabsBackupPayload;
  try {
    parsed = JSON.parse(rawJson.trim()) as GymHabsBackupPayload;
  } catch {
    throw new Error('El texto pegado no es un respaldo JSON válido de GymHabs.');
  }
  return restoreBackupPayload(userId, parsed);
}

