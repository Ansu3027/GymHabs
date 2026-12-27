import { computeHabitStats, getLocalDateKey, isHabitDueOnDate } from '@/lib/habits';
import { withOfflineReadCache } from '@/lib/offlineSync';
import { supabase } from '@/lib/supabase';
import type {
  Exercise,
  Habit,
  HabitLog,
  WorkoutSession,
  WorkoutSet,
} from '@/types/database';

export interface HeatmapDay {
  dateKey: string;
  label: string;
  completed: number;
  due: number;
  ratio: number; // 0..1
}

export interface HabitRankingItem {
  id: string;
  name: string;
  color: string;
  currentStreak: number;
  bestStreak: number;
  completions28d: number;
}

export interface HabitAnalytics {
  consistency7d: number;
  consistency28d: number;
  bestEverStreak: number;
  totalCompleted28d: number;
  heatmap: HeatmapDay[];
  ranking: HabitRankingItem[];
}

export interface SessionSetDetail {
  setNumber: number;
  weight: number;
  reps: number;
  durationSeconds: number | null;
  estimated1RM: number;
  isPR: boolean;
}

export interface SessionExerciseSummary {
  exerciseId: string;
  nameEs: string;
  nameEn: string;
  setsCount: number;
  bestSetWeight: number;
  bestSetReps: number;
  bestSetDurationSec: number | null;
  best1RM: number;
  sets: SessionSetDetail[];
}

export interface SessionSummary {
  id: string;
  title: string;
  dateLabel: string;
  fullDateLabel: string;
  monthKey: string;
  monthLabel: string;
  startedAt: string;
  finishedAt: string | null;
  durationMin: number;
  setsCount: number;
  totalVolume: number;
  prCount: number;
  exercises: SessionExerciseSummary[];
}

export interface ExerciseProgressPoint {
  dateLabel: string;
  maxWeight: number;
  estimated1RM: number;
  volume: number;
}

export interface ExerciseProgressSeries {
  exerciseId: string;
  nameEs: string;
  nameEn: string;
  bestWeight: number;
  best1RM: number;
  points: ExerciseProgressPoint[];
}

export interface GymAnalytics {
  sessions30d: number;
  totalSets30d: number;
  totalVolume30d: number;
  recentSessions: SessionSummary[];
  exerciseSeries: ExerciseProgressSeries[];
}

function addDays(date: Date, delta: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + delta);
  return next;
}

function formatShortDate(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export function estimateOneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export async function fetchHabitAnalytics(userId: string): Promise<HabitAnalytics> {
  return withOfflineReadCache(
    `stats_habits_${userId}`,
    async () => {
      const today = new Date();
      const since90 = getLocalDateKey(addDays(today, -90));

  const [habitsRes, logsRes] = await Promise.all([
    supabase
      .from('habits')
      .select('*')
      .eq('user_id', userId)
      .eq('is_archived', false),
    supabase
      .from('habit_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('log_date', since90),
  ]);

  if (habitsRes.error) throw habitsRes.error;
  if (logsRes.error) throw logsRes.error;

  const habits = (habitsRes.data ?? []) as Habit[];
  const logs = (logsRes.data ?? []) as HabitLog[];

  const logsByHabit = new Map<string, HabitLog[]>();
  const completedByDate = new Map<string, Set<string>>();

  for (const log of logs) {
    const list = logsByHabit.get(log.habit_id);
    if (list) list.push(log);
    else logsByHabit.set(log.habit_id, [log]);

    if (log.completed) {
      const set = completedByDate.get(log.log_date) ?? new Set<string>();
      set.add(log.habit_id);
      completedByDate.set(log.log_date, set);
    }
  }

  // Build 28-day heatmap
  const heatmap: HeatmapDay[] = [];
  let due28 = 0;
  let comp28 = 0;
  let due7 = 0;
  let comp7 = 0;

  for (let offset = 27; offset >= 0; offset -= 1) {
    const d = addDays(today, -offset);
    const key = getLocalDateKey(d);
    const completedSet = completedByDate.get(key) ?? new Set<string>();

    let dueCount = 0;
    let doneCount = 0;
    for (const h of habits) {
      const due = isHabitDueOnDate(h, d);
      if (due) dueCount += 1;
      if (completedSet.has(h.id)) doneCount += 1;
    }

    due28 += dueCount;
    comp28 += doneCount;
    if (offset < 7) {
      due7 += dueCount;
      comp7 += doneCount;
    }

    const ratio = dueCount > 0 ? Math.min(1, doneCount / dueCount) : doneCount > 0 ? 1 : 0;
    heatmap.push({
      dateKey: key,
      label: formatShortDate(d),
      completed: doneCount,
      due: dueCount,
      ratio,
    });
  }

  const since28Key = getLocalDateKey(addDays(today, -27));
  let bestEverStreak = 0;
  const ranking: HabitRankingItem[] = habits.map((habit) => {
    const hLogs = logsByHabit.get(habit.id) ?? [];
    const stats = computeHabitStats(habit, hLogs, today);
    if (stats.bestStreak > bestEverStreak) bestEverStreak = stats.bestStreak;
    const completions28d = hLogs.filter(
      (l) => l.completed && l.log_date >= since28Key
    ).length;

    return {
      id: habit.id,
      name: habit.name,
      color: habit.color_hex,
      currentStreak: stats.currentStreak,
      bestStreak: stats.bestStreak,
      completions28d,
    };
  });

  ranking.sort((a, b) => b.completions28d - a.completions28d || b.currentStreak - a.currentStreak);

  return {
    consistency7d: due7 > 0 ? Math.min(100, Math.round((comp7 / due7) * 100)) : 0,
    consistency28d: due28 > 0 ? Math.min(100, Math.round((comp28 / due28) * 100)) : 0,
    bestEverStreak,
    totalCompleted28d: comp28,
    heatmap,
    ranking,
  };
    },
    {
      consistency7d: 0,
      consistency28d: 0,
      bestEverStreak: 0,
      totalCompleted28d: 0,
      heatmap: [],
      ranking: [],
    }
  );
}

export async function fetchGymAnalytics(userId: string): Promise<GymAnalytics> {
  return withOfflineReadCache(
    `stats_gym_${userId}`,
    async () => {
      const since30Iso = addDays(new Date(), -30).toISOString();

  const [sessionsRes, setsRes, exRes] = await Promise.all([
    supabase
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(30),
    supabase
      .from('workout_sets')
      .select('*')
      .eq('user_id', userId)
      .eq('completed', true)
      .order('created_at', { ascending: true })
      .limit(1000),
    supabase.from('exercises').select('id, name_es, name_en'),
  ]);

  if (sessionsRes.error) throw sessionsRes.error;
  if (setsRes.error) throw setsRes.error;
  if (exRes.error) throw exRes.error;

  const sessions = (sessionsRes.data ?? []) as WorkoutSession[];
  const sets = (setsRes.data ?? []) as WorkoutSet[];
  const exMap = new Map<string, Pick<Exercise, 'id' | 'name_es' | 'name_en'>>();
  for (const ex of (exRes.data ?? []) as Pick<Exercise, 'id' | 'name_es' | 'name_en'>[]) {
    exMap.set(ex.id, ex);
  }

  const setsBySession = new Map<string, WorkoutSet[]>();
  for (const s of sets) {
    const list = setsBySession.get(s.session_id);
    if (list) list.push(s);
    else setsBySession.set(s.session_id, [s]);
  }

  let sessions30d = 0;
  let totalSets30d = 0;
  let totalVolume30d = 0;

  // Walk chronologically (oldest -> newest) to detect true PRs achieved in each session
  const chronologicalSessions = [...sessions].reverse();
  const runningBest1RM = new Map<string, number>();
  const runningBestReps = new Map<string, number>();
  const sessionDetailsMap = new Map<
    string,
    { prCount: number; exercises: SessionExerciseSummary[] }
  >();

  for (const sess of chronologicalSessions) {
    const sessSets = [...(setsBySession.get(sess.id) ?? [])].sort(
      (a, b) => a.exercise_order - b.exercise_order || a.set_number - b.set_number
    );

    const grouped = new Map<string, WorkoutSet[]>();
    const orderKeys: string[] = [];
    for (const s of sessSets) {
      if (!grouped.has(s.exercise_id)) {
        grouped.set(s.exercise_id, []);
        orderKeys.push(s.exercise_id);
      }
      grouped.get(s.exercise_id)!.push(s);
    }

    let prCount = 0;
    const exercises: SessionExerciseSummary[] = [];

    for (const exId of orderKeys) {
      const exSets = grouped.get(exId) ?? [];
      const exInfo = exMap.get(exId);
      let prev1RM = runningBest1RM.get(exId) ?? 0;
      let prevReps = runningBestReps.get(exId) ?? 0;
      let bestSetWeight = 0;
      let bestSetReps = 0;
      let bestSetDurationSec: number | null = null;
      let best1RM = 0;

      const setDetails: SessionSetDetail[] = exSets.map((st, idx) => {
        const w = Number(st.weight);
        const r = Number(st.reps);
        const dur = st.duration_seconds ?? null;
        const est = estimateOneRepMax(w, r);
        let isPR = false;

        if (w > 0 && est > prev1RM) {
          if (prev1RM > 0) {
            isPR = true;
            prCount += 1;
          }
          prev1RM = est;
        } else if (w === 0 && r > prevReps) {
          if (prevReps > 0) {
            isPR = true;
            prCount += 1;
          }
          prevReps = r;
        }

        const isBetterSet =
          est > best1RM ||
          (est === best1RM && w > bestSetWeight) ||
          (est === 0 && best1RM === 0 && r > bestSetReps) ||
          (bestSetWeight === 0 && bestSetReps === 0 && (dur ?? 0) > (bestSetDurationSec ?? 0));

        if (isBetterSet) {
          best1RM = est;
          bestSetWeight = w;
          bestSetReps = r;
          bestSetDurationSec = dur;
        }

        return {
          setNumber: st.set_number || idx + 1,
          weight: w,
          reps: r,
          durationSeconds: dur,
          estimated1RM: est,
          isPR,
        };
      });

      runningBest1RM.set(exId, prev1RM);
      runningBestReps.set(exId, prevReps);

      exercises.push({
        exerciseId: exId,
        nameEs: exInfo?.name_es ?? 'Ejercicio',
        nameEn: exInfo?.name_en ?? '',
        setsCount: setDetails.length,
        bestSetWeight,
        bestSetReps,
        bestSetDurationSec,
        best1RM,
        sets: setDetails,
      });
    }

    sessionDetailsMap.set(sess.id, { prCount, exercises });
  }

  const nowYear = new Date().getFullYear();
  const recentSessions: SessionSummary[] = sessions.map((sess) => {
    const sessSets = setsBySession.get(sess.id) ?? [];
    const vol = Math.round(
      sessSets.reduce((sum, s) => sum + Number(s.weight) * Number(s.reps), 0)
    );
    const startDate = new Date(sess.started_at);
    const startMs = startDate.getTime();
    const endMs = sess.finished_at ? new Date(sess.finished_at).getTime() : startMs;
    const durationMin = Math.max(1, Math.round((endMs - startMs) / 60000));

    if (sess.started_at >= since30Iso) {
      sessions30d += 1;
      totalSets30d += sessSets.length;
      totalVolume30d += vol;
    }

    const monthNameRaw = startDate.toLocaleDateString('es-ES', { month: 'long' });
    const monthCapitalized =
      monthNameRaw.charAt(0).toUpperCase() + monthNameRaw.slice(1);
    const monthLabel =
      startDate.getFullYear() === nowYear
        ? monthCapitalized
        : `${monthCapitalized} ${startDate.getFullYear()}`;
    const monthKey = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`;
    const fullDateLabel = startDate.toLocaleString('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    const details = sessionDetailsMap.get(sess.id) ?? { prCount: 0, exercises: [] };

    return {
      id: sess.id,
      title: sess.title,
      dateLabel: formatShortDate(sess.started_at),
      fullDateLabel,
      monthKey,
      monthLabel,
      startedAt: sess.started_at,
      finishedAt: sess.finished_at,
      durationMin,
      setsCount: sessSets.length,
      totalVolume: vol,
      prCount: details.prCount,
      exercises: details.exercises,
    };
  });

  // Group sets by exercise -> session to compute progression curves
  const sessionDateMap = new Map<string, string>();
  for (const sess of sessions) {
    sessionDateMap.set(sess.id, sess.started_at);
  }

  const byExercise = new Map<string, Map<string, WorkoutSet[]>>();
  for (const s of sets) {
    const exSessions = byExercise.get(s.exercise_id) ?? new Map<string, WorkoutSet[]>();
    const list = exSessions.get(s.session_id) ?? [];
    list.push(s);
    exSessions.set(s.session_id, list);
    byExercise.set(s.exercise_id, exSessions);
  }

  const exerciseSeries: ExerciseProgressSeries[] = [];
  for (const [exerciseId, sessMap] of byExercise.entries()) {
    const exInfo = exMap.get(exerciseId);
    const points: { sortKey: string; point: ExerciseProgressPoint }[] = [];

    for (const [sessionId, sessSets] of sessMap.entries()) {
      const dateIso = sessionDateMap.get(sessionId) ?? sessSets[0].created_at;
      let maxWeight = 0;
      let best1RM = 0;
      let volume = 0;
      for (const st of sessSets) {
        const w = Number(st.weight);
        const r = Number(st.reps);
        if (w > maxWeight) maxWeight = w;
        const est = estimateOneRepMax(w, r);
        if (est > best1RM) best1RM = est;
        volume += w * r;
      }
      points.push({
        sortKey: dateIso,
        point: {
          dateLabel: formatShortDate(dateIso),
          maxWeight,
          estimated1RM: best1RM,
          volume: Math.round(volume),
        },
      });
    }

    points.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    const ordered = points.slice(-10).map((p) => p.point);
    const bestWeight = Math.max(...ordered.map((p) => p.maxWeight), 0);
    const best1RM = Math.max(...ordered.map((p) => p.estimated1RM), 0);

    exerciseSeries.push({
      exerciseId,
      nameEs: exInfo?.name_es ?? 'Ejercicio',
      nameEn: exInfo?.name_en ?? '',
      bestWeight,
      best1RM,
      points: ordered,
    });
  }

  exerciseSeries.sort((a, b) => b.points.length - a.points.length || b.best1RM - a.best1RM);

  return {
    sessions30d,
    totalSets30d,
    totalVolume30d,
    recentSessions,
    exerciseSeries,
  };
    },
    {
      sessions30d: 0,
      totalSets30d: 0,
      totalVolume30d: 0,
      recentSessions: [],
      exerciseSeries: [],
    }
  );
}

