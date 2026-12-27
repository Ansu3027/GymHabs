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
  EquipmentType,
  Exercise,
  MediaType,
  MuscleGroup,
  Routine,
  RoutineExercise,
  WeightUnit,
  WorkoutSet,
} from '@/types/database';

export interface ExercisePR {
  maxWeight: number;
  bestRepsAtMax: number;
  best1RM: number;
}

export interface RoutineWithExercises extends Routine {
  exercises: RoutineExercise[];
}

export interface ExerciseInput {
  name_es: string;
  name_en: string;
  muscle_group: MuscleGroup;
  equipment_type?: EquipmentType;
  instructions_es?: string | null;
  media_url?: string | null;
  media_type?: MediaType | null;
  media_storage_path?: string | null;
}

export interface RoutineExerciseDraft {
  exercise_id: string;
  exercise?: Exercise;
  target_sets: number;
  rep_min: number;
  rep_max: number;
  rest_seconds: number;
  notes?: string | null;
}

export interface RoutineInput {
  name: string;
  description?: string | null;
  scheduled_days: number[];
  color_hex: string;
  exercises: RoutineExerciseDraft[];
}

export interface ProgressiveSuggestion {
  lastWeight: number;
  lastAvgReps: number;
  suggestedWeight: number;
  suggestedReps: number;
  message: string;
  action: 'increase_weight' | 'increase_reps';
}

// ============================================================================
// EXERCISES & MEDIA STORAGE
// ============================================================================
export async function fetchExercises(): Promise<Exercise[]> {
  return withOfflineReadCache(
    'exercises_catalog',
    async () => {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('muscle_group', { ascending: true })
        .order('name_es', { ascending: true })
        .range(0, 999);

      if (error) throw error;
      return (data ?? []) as Exercise[];
    },
    []
  );
}

export async function createCustomExercise(
  userId: string,
  input: ExerciseInput
): Promise<Exercise> {
  const { data, error } = await supabase
    .from('exercises')
    .insert({
      user_id: userId,
      name_es: input.name_es.trim(),
      name_en: input.name_en.trim(),
      muscle_group: input.muscle_group,
      equipment_type: input.equipment_type ?? 'free_weight',
      instructions_es: input.instructions_es?.trim() || null,
      media_url: input.media_url || null,
      media_type: input.media_type || null,
      media_storage_path: input.media_storage_path || null,
      is_custom: true,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as Exercise;
}

export async function updateBodyMetrics(
  userId: string,
  heightCm: number | null,
  bodyWeightKg: number | null
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({
      height_cm: heightCm,
      body_weight_kg: bodyWeightKg,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
  if (error) throw error;
}

export async function fetchExercisePRs(
  userId: string
): Promise<Map<string, ExercisePR>> {
  const entries = await withOfflineReadCache<[string, ExercisePR][]>(
    `exercise_prs_${userId}`,
    async () => {
      const map = new Map<string, ExercisePR>();
      const { data, error } = await supabase
        .from('workout_sets')
        .select('exercise_id, weight, reps')
        .eq('user_id', userId)
        .eq('completed', true)
        .limit(2000);

      if (error) throw error;

      for (const row of data ?? []) {
        const exId = row.exercise_id as string;
        const w = Number(row.weight) || 0;
        const r = Number(row.reps) || 0;
        const est1RM =
          w > 0 && r > 0 ? Math.round(w * (r === 1 ? 1 : 1 + r / 30) * 10) / 10 : 0;

        const current = map.get(exId);
        if (!current) {
          map.set(exId, { maxWeight: w, bestRepsAtMax: r, best1RM: est1RM });
        } else {
          if (w > current.maxWeight || (w === current.maxWeight && r > current.bestRepsAtMax)) {
            current.maxWeight = w;
            current.bestRepsAtMax = r;
          }
          if (est1RM > current.best1RM) {
            current.best1RM = est1RM;
          }
        }
      }

      return Array.from(map.entries());
    },
    []
  );

  return new Map(entries);
}

export async function updateCustomExercise(
  exerciseId: string,
  input: Partial<ExerciseInput>
): Promise<Exercise> {
  const { data, error } = await supabase
    .from('exercises')
    .update({
      ...input,
      updated_at: new Date().toISOString(),
    })
    .eq('id', exerciseId)
    .select('*')
    .single();

  if (error) throw error;
  return data as Exercise;
}

const ALLOWED_EXERCISE_MEDIA_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
};

const MAX_EXERCISE_MEDIA_BYTES = 50 * 1024 * 1024; // 50 MB

export async function uploadExerciseMedia(
  userId: string,
  localUri: string,
  mimeType: string
): Promise<{ storagePath: string; mediaType: MediaType }> {
  const normalizedMime = mimeType.trim().toLowerCase();
  const ext = ALLOWED_EXERCISE_MEDIA_MIMES[normalizedMime];
  if (!ext) {
    throw new Error(
      'Formato de archivo no permitido. Usa JPG, PNG, WebP, GIF, MP4 o MOV.'
    );
  }
  if (!localUri || !localUri.trim()) {
    throw new Error('Ruta de archivo inválida.');
  }

  const mediaType: MediaType =
    normalizedMime === 'image/gif'
      ? 'gif'
      : normalizedMime.startsWith('video/')
        ? 'video'
        : 'image';

  const storagePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

  const response = await fetch(localUri);
  const arrayBuffer = await response.arrayBuffer();
  if (arrayBuffer.byteLength === 0) {
    throw new Error('El archivo seleccionado está vacío.');
  }
  if (arrayBuffer.byteLength > MAX_EXERCISE_MEDIA_BYTES) {
    throw new Error('El archivo supera el límite máximo de 50 MB.');
  }

  const { error } = await supabase.storage
    .from('exercise-media')
    .upload(storagePath, arrayBuffer, {
      contentType: normalizedMime,
      upsert: true,
    });

  if (error) throw error;
  return { storagePath, mediaType };
}

export async function resolveExerciseMediaUrl(
  exercise: Pick<Exercise, 'media_url' | 'media_storage_path'>
): Promise<string | null> {
  if (exercise.media_storage_path) {
    const { data, error } = await supabase.storage
      .from('exercise-media')
      .createSignedUrl(exercise.media_storage_path, 3600);
    if (!error && data?.signedUrl) {
      return data.signedUrl;
    }
  }
  return exercise.media_url ?? null;
}

// ============================================================================
// ROUTINE TEMPLATES (UNLIMITED + MON..SUN ASSIGNMENT)
// ============================================================================
export async function fetchRoutinesWithExercises(
  userId: string
): Promise<RoutineWithExercises[]> {
  return withOfflineReadCache(
    `routines_${userId}`,
    async () => {
      const [routinesRes, rxRes, exRes] = await Promise.all([
        supabase
          .from('routines')
          .select('*')
          .eq('user_id', userId)
          .eq('is_archived', false)
          .order('created_at', { ascending: true }),
        supabase
          .from('routine_exercises')
          .select('*')
          .eq('user_id', userId)
          .order('sort_order', { ascending: true }),
        supabase.from('exercises').select('*'),
      ]);

      if (routinesRes.error) throw routinesRes.error;
      if (rxRes.error) throw rxRes.error;
      if (exRes.error) throw exRes.error;

      const exerciseMap = new Map<string, Exercise>();
      for (const ex of (exRes.data ?? []) as Exercise[]) {
        exerciseMap.set(ex.id, ex);
      }

      const rxByRoutine = new Map<string, RoutineExercise[]>();
      for (const rx of (rxRes.data ?? []) as RoutineExercise[]) {
        const enriched: RoutineExercise = {
          ...rx,
          exercise: exerciseMap.get(rx.exercise_id),
        };
        const list = rxByRoutine.get(rx.routine_id);
        if (list) list.push(enriched);
        else rxByRoutine.set(rx.routine_id, [enriched]);
      }

      return ((routinesRes.data ?? []) as Routine[]).map((r) => ({
        ...r,
        exercises: rxByRoutine.get(r.id) ?? [],
      }));
    },
    []
  );
}

export async function saveRoutineTemplate(
  userId: string,
  input: RoutineInput,
  editingRoutineId?: string | null
): Promise<string> {
  let routineId = editingRoutineId ?? null;

  if (routineId) {
    const { error } = await supabase
      .from('routines')
      .update({
        name: input.name.trim(),
        description: input.description?.trim() || null,
        scheduled_days: input.scheduled_days,
        color_hex: input.color_hex,
        updated_at: new Date().toISOString(),
      })
      .eq('id', routineId);
    if (error) throw error;

    const { error: delError } = await supabase
      .from('routine_exercises')
      .delete()
      .eq('routine_id', routineId);
    if (delError) throw delError;
  } else {
    const { data, error } = await supabase
      .from('routines')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        scheduled_days: input.scheduled_days,
        color_hex: input.color_hex,
      })
      .select('id')
      .single();
    if (error) throw error;
    routineId = data.id as string;
  }

  if (input.exercises.length > 0 && routineId) {
    const rows = input.exercises.map((item, idx) => ({
      routine_id: routineId,
      user_id: userId,
      exercise_id: item.exercise_id,
      sort_order: idx,
      target_sets: item.target_sets,
      rep_min: item.rep_min,
      rep_max: item.rep_max,
      rest_seconds: item.rest_seconds,
      notes: item.notes?.trim() || null,
    }));
    const { error: insError } = await supabase.from('routine_exercises').insert(rows);
    if (insError) throw insError;
  }

  return routineId as string;
}

export async function archiveRoutine(routineId: string): Promise<void> {
  const { error } = await supabase
    .from('routines')
    .update({ is_archived: true, updated_at: new Date().toISOString() })
    .eq('id', routineId);
  if (error) throw error;
}

// ============================================================================
// PROGRESSIVE OVERLOAD & WORKOUT LOGGING
// ============================================================================
export async function fetchLastExerciseSets(
  userId: string,
  exerciseIds: string[]
): Promise<Map<string, WorkoutSet[]>> {
  const map = new Map<string, WorkoutSet[]>();
  if (exerciseIds.length === 0) return map;

  const cacheKey = `last_sets_${userId}`;
  try {
    const { data, error } = await supabase
      .from('workout_sets')
      .select('*')
      .eq('user_id', userId)
      .in('exercise_id', exerciseIds)
      .eq('completed', true)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) throw error;
    markOnline();

    const latestSessionPerExercise = new Map<string, string>();
    for (const row of (data ?? []) as WorkoutSet[]) {
      const knownSession = latestSessionPerExercise.get(row.exercise_id);
      if (!knownSession) {
        latestSessionPerExercise.set(row.exercise_id, row.session_id);
        map.set(row.exercise_id, [row]);
      } else if (knownSession === row.session_id) {
        map.get(row.exercise_id)!.push(row);
      }
    }

    for (const [exId, sets] of map.entries()) {
      sets.sort((a, b) => a.set_number - b.set_number);
      map.set(exId, sets);
    }

    const prevCached = (await loadOfflineCache<Record<string, WorkoutSet[]>>(cacheKey)) ?? {};
    for (const [exId, sets] of map.entries()) {
      prevCached[exId] = sets;
    }
    await saveOfflineCache(cacheKey, prevCached);
    return map;
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    markOffline();
    const cached = await loadOfflineCache<Record<string, WorkoutSet[]>>(cacheKey);
    if (cached) {
      for (const exId of exerciseIds) {
        if (cached[exId]) map.set(exId, cached[exId]);
      }
    }
    return map;
  }
}

export function computeProgressiveOverload(
  lastSets: WorkoutSet[] | undefined,
  repMin: number,
  repMax: number,
  unit: WeightUnit
): ProgressiveSuggestion | null {
  if (!lastSets || lastSets.length === 0) return null;

  const maxWeight = Math.max(...lastSets.map((s) => Number(s.weight)));
  const avgReps = Math.round(
    lastSets.reduce((sum, s) => sum + Number(s.reps), 0) / lastSets.length
  );
  const allHitTop = lastSets.every((s) => Number(s.reps) >= repMax);
  const step = unit === 'lb' ? 5 : 2.5;

  if (allHitTop) {
    const nextWeight = Number((maxWeight + step).toFixed(2));
    return {
      lastWeight: maxWeight,
      lastAvgReps: avgReps,
      suggestedWeight: nextWeight,
      suggestedReps: repMin,
      action: 'increase_weight',
      message: `Última vez lograste ${repMax}+ reps. Sube a ${nextWeight} ${unit} x ${repMin} reps`,
    };
  }

  const nextReps = Math.min(repMax, avgReps + 1);
  return {
    lastWeight: maxWeight,
    lastAvgReps: avgReps,
    suggestedWeight: maxWeight,
    suggestedReps: nextReps,
    action: 'increase_reps',
    message: `Mantén ${maxWeight} ${unit} e intenta llegar a ${nextReps} reps`,
  };
}

export interface CompletedWorkoutSetInput {
  exercise_id: string;
  exercise_order: number;
  set_number: number;
  weight: number;
  reps: number;
  duration_seconds?: number | null;
  completed: boolean;
}

export async function saveCompletedWorkout(params: {
  userId: string;
  routineId: string | null;
  title: string;
  startedAt: string;
  notes?: string;
  sets: CompletedWorkoutSetInput[];
}): Promise<string> {
  const finishedAt = new Date().toISOString();
  const sessionRow = {
    user_id: params.userId,
    routine_id: params.routineId,
    title: params.title,
    started_at: params.startedAt,
    finished_at: finishedAt,
    notes: params.notes?.trim() || null,
  };
  const completedSets = params.sets.filter((s) => s.completed);
  const setRowsWithoutSession = completedSets.map((s) => ({
    user_id: params.userId,
    exercise_id: s.exercise_id,
    exercise_order: s.exercise_order,
    set_number: s.set_number,
    weight: s.weight,
    reps: s.reps,
    duration_seconds:
      s.duration_seconds && s.duration_seconds > 0 ? s.duration_seconds : null,
    completed: true,
  }));

  try {
    const { data: session, error: sessionErr } = await supabase
      .from('workout_sessions')
      .insert(sessionRow)
      .select('id')
      .single();

    if (sessionErr) throw sessionErr;

    const sessionId = session.id as string;

    if (setRowsWithoutSession.length > 0) {
      const rows = setRowsWithoutSession.map((s) => ({
        ...s,
        session_id: sessionId,
      }));
      const { error: setsErr } = await supabase.from('workout_sets').insert(rows);
      if (setsErr) throw setsErr;
    }

    markOnline();
    return sessionId;
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    markOffline();
    await enqueueOfflineOperation({
      userId: params.userId,
      type: 'workout_complete',
      payload: {
        session: sessionRow,
        sets: setRowsWithoutSession,
      },
    });
    return `offline-session-${Date.now()}`;
  }
}

