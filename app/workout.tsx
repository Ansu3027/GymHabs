import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Award,
  Check,
  ChevronDown,
  Clock,
  Eye,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseMediaModal } from '@/components/ExerciseMediaModal';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { Palette } from '@/constants/Theme';
import {
  clearActiveWorkoutDraft,
  formatSecondsToMinSec,
  loadActiveWorkoutDraft,
  normalizeDurationInput,
  parseDurationToSeconds,
  saveActiveWorkoutDraft,
} from '@/lib/activeWorkoutStorage';
import {
  computeProgressiveOverload,
  type ExercisePR,
  fetchExercisePRs,
  fetchExercises,
  fetchLastExerciseSets,
  fetchRoutinesWithExercises,
  type ProgressiveSuggestion,
  type RoutineWithExercises,
  saveCompletedWorkout,
  saveRoutineTemplate,
} from '@/lib/gym';
import {
  cancelRestTimerNotification,
  scheduleRestTimerNotification,
} from '@/lib/notifications';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  type Exercise,
  type WeightUnit,
} from '@/types/database';

interface ActiveSetRow {
  id: string;
  weight: string;
  reps: string;
  durationSec: string;
  completed: boolean;
  restStartedAt?: number | null;
  restAccumulatedSec?: number;
}

function getSetRestSeconds(setRow: ActiveSetRow, nowMs: number): number {
  const acc = setRow.restAccumulatedSec ?? 0;
  if (!setRow.restStartedAt) return acc;
  return acc + Math.max(0, Math.floor((nowMs - setRow.restStartedAt) / 1000));
}

interface ActiveExerciseBlock {
  key: string;
  exercise: Exercise;
  repMin: number;
  repMax: number;
  restSeconds: number;
  suggestion: ProgressiveSuggestion | null;
  sets: ActiveSetRow[];
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatElapsedWorkout(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function ActiveWorkoutScreen() {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { routineId, resume } = useLocalSearchParams<{
    routineId?: string;
    resume?: string;
  }>();
  const { user, profile } = useAuth();

  const unit: WeightUnit = profile?.weight_unit ?? 'kg';
  const defaultRest = profile?.default_rest_sec ?? 90;

  const startedAtRef = useRef<string>(new Date().toISOString());
  const isFinishedRef = useRef<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('Entreno libre');
  const [baseRoutine, setBaseRoutine] = useState<RoutineWithExercises | null>(null);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [prMap, setPrMap] = useState<Map<string, ExercisePR>>(new Map());
  const [blocks, setBlocks] = useState<ActiveExerciseBlock[]>([]);
  const [templateModified, setTemplateModified] = useState(false);

  // Workout elapsed stopwatch & live tick for per-set rest timers
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Rest timer state (timestamp-based so it stays accurate even if app is backgrounded/closed)
  const [restEndAt, setRestEndAt] = useState<number | null>(null);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const restExerciseNameRef = useRef<string | undefined>(undefined);
  const restRunning = restEndAt !== null && restRemaining > 0;

  // Schedule exact OS notification whenever restEndAt is set or adjusted (+15s / -15s / resumed)
  useEffect(() => {
    if (restEndAt !== null && restEndAt > Date.now() + 1000) {
      scheduleRestTimerNotification(restEndAt, restExerciseNameRef.current).catch(
        () => {}
      );
    }
  }, [restEndAt]);

  useEffect(() => {
    const syncTimers = () => {
      const now = Date.now();
      setNowMs(now);
      const startMs = new Date(startedAtRef.current).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((now - startMs) / 1000)));
      if (restEndAt !== null) {
        const left = Math.max(0, Math.ceil((restEndAt - now) / 1000));
        setRestRemaining(left);
        if (left <= 0) {
          setRestEndAt(null);
          if (Platform.OS !== 'web') {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
              () => {}
            );
          }
        }
      }
    };

    syncTimers();
    const interval = setInterval(syncTimers, 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncTimers();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [restEndAt]);

  // Auto-persist active workout draft whenever state changes so leaving/closing app never loses progress
  useEffect(() => {
    if (loading || !user || isFinishedRef.current) return;
    saveActiveWorkoutDraft({
      userId: user.id,
      routineId: baseRoutine?.id ?? (routineId ?? null),
      title,
      startedAt: startedAtRef.current,
      templateModified,
      restEndAt,
      blocks,
    });
  }, [loading, user, baseRoutine?.id, routineId, title, templateModified, restEndAt, blocks]);

  // Modals
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [mediaExercise, setMediaExercise] = useState<Exercise | null>(null);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!user) return;
      try {
        const [exercisesList, routinesList, prs, savedDraft] = await Promise.all([
          fetchExercises(),
          fetchRoutinesWithExercises(user.id),
          fetchExercisePRs(user.id),
          loadActiveWorkoutDraft(user.id),
        ]);
        if (!active) return;
        setAllExercises(exercisesList);
        setPrMap(prs);

        // Resume existing workout draft if requested or if matching the same routine
        const shouldResumeDraft =
          Boolean(savedDraft) &&
          (resume === '1' ||
            (savedDraft!.routineId === (routineId ?? null)));

        if (shouldResumeDraft && savedDraft) {
          startedAtRef.current = savedDraft.startedAt;
          setElapsedSeconds(
            Math.max(0, Math.floor((Date.now() - new Date(savedDraft.startedAt).getTime()) / 1000))
          );
          setTitle(savedDraft.title);
          setTemplateModified(savedDraft.templateModified);
          setBlocks(savedDraft.blocks);
          if (savedDraft.restEndAt && savedDraft.restEndAt > Date.now()) {
            setRestEndAt(savedDraft.restEndAt);
            setRestRemaining(Math.ceil((savedDraft.restEndAt - Date.now()) / 1000));
          }
          if (savedDraft.routineId) {
            const matched = routinesList.find((r) => r.id === savedDraft.routineId) ?? null;
            setBaseRoutine(matched);
          }
          return;
        }

        const found = routineId
          ? routinesList.find((r) => r.id === routineId) ?? null
          : null;

        if (found) {
          setBaseRoutine(found);
          setTitle(found.name);
          const exIds = found.exercises.map((rx) => rx.exercise_id);
          const lastSetsMap = await fetchLastExerciseSets(user.id, exIds);
          if (!active) return;

          const initialBlocks: ActiveExerciseBlock[] = found.exercises
            .filter((rx) => Boolean(rx.exercise))
            .map((rx, idx) => {
              const ex = rx.exercise!;
              const lastSets = lastSetsMap.get(ex.id);
              const suggestion = computeProgressiveOverload(
                lastSets,
                rx.rep_min,
                rx.rep_max,
                unit
              );
              const sets: ActiveSetRow[] = Array.from(
                { length: rx.target_sets },
                (_, setIdx) => {
                  const prevSet = lastSets?.[setIdx] ?? lastSets?.[lastSets.length - 1];
                  const initialWeight =
                    suggestion?.suggestedWeight ??
                    (prevSet ? Number(prevSet.weight) : 0);
                  const initialReps =
                    suggestion?.suggestedReps ??
                    (prevSet ? Number(prevSet.reps) : rx.rep_min);
                  return {
                    id: `${ex.id}-${idx}-${setIdx}`,
                    weight: initialWeight > 0 ? String(initialWeight) : '',
                    reps: String(initialReps),
                    durationSec: formatSecondsToMinSec(prevSet?.duration_seconds),
                    completed: false,
                  };
                }
              );

              return {
                key: `${ex.id}-${idx}`,
                exercise: ex,
                repMin: rx.rep_min,
                repMax: rx.rep_max,
                restSeconds: rx.rest_seconds,
                suggestion,
                sets,
              };
            });

          setBlocks(initialBlocks);
        }
      } catch (err) {
        console.warn('[GymHabs] Error iniciando entreno:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [user, routineId, resume, unit]);

  const startRestTimer = (seconds: number, exerciseName?: string) => {
    const endAt = Date.now() + seconds * 1000;
    restExerciseNameRef.current = exerciseName;
    setRestEndAt(endAt);
    setRestRemaining(seconds);
  };

  const handleAddExerciseMidWorkout = async (ex: Exercise) => {
    setShowAddPicker(false);
    setTemplateModified(true);

    let suggestion: ProgressiveSuggestion | null = null;
    let initialWeight = '';
    let initialReps = '10';

    if (user) {
      try {
        const lastMap = await fetchLastExerciseSets(user.id, [ex.id]);
        const lastSets = lastMap.get(ex.id);
        suggestion = computeProgressiveOverload(lastSets, 8, 12, unit);
        if (suggestion) {
          initialWeight = String(suggestion.suggestedWeight);
          initialReps = String(suggestion.suggestedReps);
        }
      } catch {
        // Ignore history fetch errors mid-workout
      }
    }

    const blockKey = `${ex.id}-${Date.now()}`;
    setBlocks((prev) => [
      ...prev,
      {
        key: blockKey,
        exercise: ex,
        repMin: 8,
        repMax: 12,
        restSeconds: defaultRest,
        suggestion,
        sets: [0, 1, 2].map((i) => ({
          id: `${blockKey}-set-${i}`,
          weight: initialWeight,
          reps: initialReps,
          durationSec: '',
          completed: false,
        })),
      },
    ]);
  };

  const handleRemoveBlock = (blockKey: string) => {
    setTemplateModified(true);
    setBlocks((prev) => prev.filter((b) => b.key !== blockKey));
  };

  const handleAddSet = (blockKey: string) => {
    setBlocks((prev) =>
      prev.map((block) => {
        if (block.key !== blockKey) return block;
        const last = block.sets[block.sets.length - 1];
        return {
          ...block,
          sets: [
            ...block.sets,
            {
              id: `${blockKey}-set-${Date.now()}`,
              weight: last?.weight ?? '',
              reps: last?.reps ?? String(block.repMin),
              durationSec: last?.durationSec ?? '',
              completed: false,
            },
          ],
        };
      })
    );
  };

  const handleRemoveSet = (blockKey: string, setId: string) => {
    setBlocks((prev) =>
      prev.map((block) => {
        if (block.key !== blockKey || block.sets.length <= 1) return block;
        return { ...block, sets: block.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const handleChangeSetField = (
    blockKey: string,
    setId: string,
    field: 'weight' | 'reps' | 'durationSec',
    value: string
  ) => {
    setBlocks((prev) =>
      prev.map((block) => {
        if (block.key !== blockKey) return block;
        return {
          ...block,
          sets: block.sets.map((s) => (s.id === setId ? { ...s, [field]: value } : s)),
        };
      })
    );
  };

  const handleToggleSetRest = (blockKey: string, setId: string) => {
    const now = Date.now();
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setBlocks((prev) =>
      prev.map((block) => {
        if (block.key !== blockKey) return block;
        return {
          ...block,
          sets: block.sets.map((s) => {
            if (s.id !== setId) return s;
            if (s.restStartedAt) {
              return {
                ...s,
                restAccumulatedSec: getSetRestSeconds(s, now),
                restStartedAt: null,
              };
            }
            return {
              ...s,
              restStartedAt: now,
              restAccumulatedSec: s.restAccumulatedSec ?? 0,
            };
          }),
        };
      })
    );
  };

  const handleResetSetRest = (blockKey: string, setId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    setBlocks((prev) =>
      prev.map((block) => {
        if (block.key !== blockKey) return block;
        return {
          ...block,
          sets: block.sets.map((s) =>
            s.id === setId
              ? { ...s, restStartedAt: null, restAccumulatedSec: 0 }
              : s
          ),
        };
      })
    );
  };

  const handleToggleSetCompleted = (blockKey: string, setId: string) => {
    const now = Date.now();
    let shouldStartTimer = false;
    let timerSeconds = defaultRest;
    let timerExerciseName: string | undefined;

    setBlocks((prev) =>
      prev.map((block) => {
        if (block.key !== blockKey) return block;
        return {
          ...block,
          sets: block.sets.map((s) => {
            if (s.id === setId) {
              const nextCompleted = !s.completed;
              if (nextCompleted) {
                shouldStartTimer = true;
                timerSeconds = block.restSeconds;
                timerExerciseName = block.exercise.name_es;
                return {
                  ...s,
                  completed: true,
                  restStartedAt: now,
                  restAccumulatedSec: s.restAccumulatedSec ?? 0,
                };
              }
              return {
                ...s,
                completed: false,
                restAccumulatedSec: s.restStartedAt
                  ? getSetRestSeconds(s, now)
                  : (s.restAccumulatedSec ?? 0),
                restStartedAt: null,
              };
            }
            // Pause any other running rest timer in this same exercise when completing a new set
            if (s.restStartedAt) {
              return {
                ...s,
                restAccumulatedSec: getSetRestSeconds(s, now),
                restStartedAt: null,
              };
            }
            return s;
          }),
        };
      })
    );

    if (shouldStartTimer) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }
      startRestTimer(timerSeconds, timerExerciseName);
    }
  };

  const completedSetsCount = useMemo(
    () => blocks.reduce((acc, b) => acc + b.sets.filter((s) => s.completed).length, 0),
    [blocks]
  );

  const persistWorkout = async (alsoUpdateTemplate: boolean) => {
    if (!user) return;
    setSaving(true);
    try {
      const flatSets = blocks.flatMap((block, exOrder) =>
        block.sets.map((s, setIdx) => ({
          exercise_id: block.exercise.id,
          exercise_order: exOrder,
          set_number: setIdx + 1,
          weight: Number((s.weight || '0').replace(',', '.')) || 0,
          reps: parseInt(s.reps || '0', 10) || 0,
          duration_seconds: parseDurationToSeconds(s.durationSec),
          completed: s.completed,
        }))
      );

      await saveCompletedWorkout({
        userId: user.id,
        routineId: baseRoutine?.id ?? null,
        title,
        startedAt: startedAtRef.current,
        sets: flatSets,
      });

      if (alsoUpdateTemplate && baseRoutine) {
        await saveRoutineTemplate(
          user.id,
          {
            name: baseRoutine.name,
            description: baseRoutine.description,
            scheduled_days: baseRoutine.scheduled_days,
            color_hex: baseRoutine.color_hex,
            exercises: blocks.map((b) => ({
              exercise_id: b.exercise.id,
              target_sets: b.sets.length,
              rep_min: b.repMin,
              rep_max: b.repMax,
              rest_seconds: b.restSeconds,
            })),
          },
          baseRoutine.id
        );
      }

      isFinishedRef.current = true;
      await cancelRestTimerNotification();
      await clearActiveWorkoutDraft();
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      router.back();
    } catch (err) {
      Alert.alert(
        'Error al guardar',
        err instanceof Error ? err.message : 'No se pudo guardar el entreno'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFinishPress = () => {
    if (completedSetsCount === 0) {
      Alert.alert(
        'Sin series completadas',
        'Marca al menos una serie como completada antes de finalizar, o cancela el entreno.'
      );
      return;
    }

    if (baseRoutine && templateModified) {
      Alert.alert(
        'Ejercicios modificados',
        'Agregaste o cambiaste ejercicios durante esta sesión. ¿Quieres actualizar también tu plantilla?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Solo hoy', onPress: () => persistWorkout(false) },
          { text: 'Actualizar plantilla', onPress: () => persistWorkout(true) },
        ]
      );
      return;
    }

    persistWorkout(false);
  };

  const handleDiscardWorkout = () => {
    Alert.alert(
      'Descartar entrenamiento',
      '¿Seguro que quieres cancelar este entrenamiento y borrar el progreso actual?',
      [
        { text: 'Seguir entrenando', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: async () => {
            isFinishedRef.current = true;
            await cancelRestTimerNotification();
            await clearActiveWorkoutDraft();
            router.back();
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.bg }]}>
        <ActivityIndicator size="large" color={Palette.gym} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: theme.cardBorder,
            paddingTop: Math.max(insets.top + 8, 20),
          },
        ]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <ChevronDown size={24} color={theme.textMuted} />
        </Pressable>
        <View style={styles.topBarCenter}>
          <Text style={[styles.topTitle, { color: theme.text }]} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.topSubRow}>
            <Clock size={12} color={Palette.gym} />
            <Text style={[styles.elapsedText, { color: Palette.gym }]}>
              {formatElapsedWorkout(elapsedSeconds)}
            </Text>
            <Text style={[styles.topSub, { color: theme.textMuted }]}>
              · {completedSetsCount} series
            </Text>
          </View>
        </View>
        <Pressable
          onPress={handleFinishPress}
          disabled={saving}
          style={[
            styles.finishBtn,
            { backgroundColor: Palette.habit, opacity: saving ? 0.7 : 1 },
          ]}>
          {saving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.finishBtnText}>Finalizar</Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          restRunning && { paddingBottom: 110 },
        ]}
        keyboardShouldPersistTaps="handled">
        {blocks.map((block) => (
          <View
            key={block.key}
            style={[
              styles.exCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <View style={styles.exHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.exNameEs, { color: theme.text }]}>
                  {block.exercise.name_es}
                </Text>
                <Text style={[styles.exNameEn, { color: theme.textMuted }]}>
                  {block.exercise.name_en} · Meta {block.repMin}–{block.repMax} reps
                </Text>
                {(() => {
                  const pr = prMap.get(block.exercise.id);
                  if (!pr || (pr.maxWeight <= 0 && pr.bestRepsAtMax <= 0)) return null;
                  return (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                      <Award size={12} color={Palette.streak} />
                      <Text style={{ fontSize: 11, fontWeight: '800', color: Palette.streak }}>
                        PR:{' '}
                        {pr.maxWeight > 0
                          ? `${pr.maxWeight} ${unit} × ${pr.bestRepsAtMax}`
                          : `${pr.bestRepsAtMax} reps`}
                      </Text>
                    </View>
                  );
                })()}
              </View>
              <Pressable
                onPress={() => setMediaExercise(block.exercise)}
                style={[styles.iconPill, { backgroundColor: Palette.gym + '20' }]}>
                <Eye size={16} color={Palette.gym} />
              </Pressable>
              <Pressable
                onPress={() => handleRemoveBlock(block.key)}
                style={[styles.iconPill, { backgroundColor: Palette.danger + '18' }]}>
                <Trash2 size={15} color={Palette.danger} />
              </Pressable>
            </View>

            {block.suggestion && (
              <View
                style={[
                  styles.suggestionBox,
                  {
                    backgroundColor: Palette.streak + '18',
                    borderColor: Palette.streak + '44',
                  },
                ]}>
                <Sparkles size={14} color={Palette.streak} />
                <Text style={[styles.suggestionText, { color: theme.text }]}>
                  {block.suggestion.message}
                </Text>
              </View>
            )}

            <View style={styles.setHeaderRow}>
              <Text style={[styles.colHeader, { width: 28, color: theme.textMuted }]}>
                #
              </Text>
              <Text style={[styles.colHeader, { flex: 1, color: theme.textMuted }]}>
                Peso ({unit})
              </Text>
              <Text style={[styles.colHeader, { flex: 1, color: theme.textMuted }]}>
                Reps
              </Text>
              <Text style={[styles.colHeader, { flex: 1, color: theme.textMuted }]}>
                Tiempo
              </Text>
              <Text style={[styles.colHeader, { width: 40, color: theme.textMuted }]}>
                OK
              </Text>
            </View>

            {block.sets.map((setRow, idx) => {
              const setRestSec = getSetRestSeconds(setRow, nowMs);
              const setRestRunning = Boolean(setRow.restStartedAt);
              const reachedTarget = setRestSec >= block.restSeconds && setRestSec > 0;
              const restAccent = setRestRunning
                ? reachedTarget
                  ? Palette.habit
                  : Palette.gym
                : reachedTarget
                  ? Palette.habit
                  : theme.textMuted;

              return (
                <View key={setRow.id} style={styles.setGroup}>
                  <View style={styles.setRow}>
                    <Pressable
                      onLongPress={() => handleRemoveSet(block.key, setRow.id)}
                      style={[styles.setNumBox, { backgroundColor: theme.inputBg }]}>
                      <Text style={[styles.setNumText, { color: theme.textMuted }]}>
                        {idx + 1}
                      </Text>
                    </Pressable>
                    <TextInput
                      value={setRow.weight}
                      onChangeText={(v) =>
                        handleChangeSetField(block.key, setRow.id, 'weight', v)
                      }
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      style={[
                        styles.setInput,
                        {
                          backgroundColor: theme.inputBg,
                          color: theme.text,
                          borderColor: setRow.completed ? Palette.habit : theme.cardBorder,
                        },
                      ]}
                    />
                    <TextInput
                      value={setRow.reps}
                      onChangeText={(v) =>
                        handleChangeSetField(block.key, setRow.id, 'reps', v)
                      }
                      keyboardType="number-pad"
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      style={[
                        styles.setInput,
                        {
                          backgroundColor: theme.inputBg,
                          color: theme.text,
                          borderColor: setRow.completed ? Palette.habit : theme.cardBorder,
                        },
                      ]}
                    />
                    <TextInput
                      value={setRow.durationSec}
                      onChangeText={(v) =>
                        handleChangeSetField(block.key, setRow.id, 'durationSec', v)
                      }
                      onBlur={() => {
                        const formatted = normalizeDurationInput(setRow.durationSec);
                        if (formatted !== setRow.durationSec) {
                          handleChangeSetField(block.key, setRow.id, 'durationSec', formatted);
                        }
                      }}
                      keyboardType="numbers-and-punctuation"
                      placeholder="m:ss"
                      placeholderTextColor={theme.textMuted}
                      style={[
                        styles.setInput,
                        {
                          backgroundColor: theme.inputBg,
                          color: theme.text,
                          borderColor: setRow.completed ? Palette.habit : theme.cardBorder,
                        },
                      ]}
                    />
                    <Pressable
                      onPress={() => handleToggleSetCompleted(block.key, setRow.id)}
                      style={[
                        styles.setCheckBtn,
                        {
                          backgroundColor: setRow.completed ? Palette.habit : theme.inputBg,
                          borderColor: setRow.completed ? Palette.habit : theme.cardBorder,
                        },
                      ]}>
                      <Check
                        size={18}
                        color={setRow.completed ? '#FFFFFF' : theme.textMuted}
                        strokeWidth={3}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.setRestRow}>
                    <View
                      style={[styles.setRestLine, { backgroundColor: theme.cardBorder }]}
                    />
                    <View
                      style={[
                        styles.setRestPill,
                        {
                          backgroundColor: setRestRunning
                            ? restAccent + '1A'
                            : theme.inputBg,
                          borderColor: setRestRunning
                            ? restAccent + '66'
                            : theme.cardBorder,
                        },
                      ]}>
                      <Clock size={11} color={restAccent} />
                      <Text style={[styles.setRestLabel, { color: theme.textMuted }]}>
                        Descanso
                      </Text>
                      <Text style={[styles.setRestTime, { color: restAccent }]}>
                        {formatTimer(setRestSec)}
                      </Text>
                      <Pressable
                        onPress={() => handleToggleSetRest(block.key, setRow.id)}
                        hitSlop={6}
                        style={[
                          styles.setRestIconBtn,
                          { backgroundColor: restAccent + '22' },
                        ]}>
                        {setRestRunning ? (
                          <Pause size={11} color={restAccent} />
                        ) : (
                          <Play size={11} color={restAccent} />
                        )}
                      </Pressable>
                      {setRestSec > 0 && (
                        <Pressable
                          onPress={() => handleResetSetRest(block.key, setRow.id)}
                          hitSlop={6}
                          style={[
                            styles.setRestIconBtn,
                            { backgroundColor: theme.card },
                          ]}>
                          <RotateCcw size={11} color={theme.textMuted} />
                        </Pressable>
                      )}
                    </View>
                    <View
                      style={[styles.setRestLine, { backgroundColor: theme.cardBorder }]}
                    />
                  </View>
                </View>
              );
            })}

            <Pressable
              onPress={() => handleAddSet(block.key)}
              style={[styles.addSetBtn, { borderColor: theme.cardBorder }]}>
              <Plus size={14} color={Palette.gym} />
              <Text style={[styles.addSetText, { color: Palette.gym }]}>
                Agregar serie
              </Text>
            </Pressable>
          </View>
        ))}

        <Pressable
          onPress={() => setShowAddPicker(true)}
          style={[
            styles.addExerciseBtn,
            { backgroundColor: theme.card, borderColor: Palette.gym + '66' },
          ]}>
          <Plus size={18} color={Palette.gym} />
          <Text style={[styles.addExerciseText, { color: Palette.gym }]}>
            Agregar ejercicio a esta sesión
          </Text>
        </Pressable>

        <Pressable
          onPress={handleDiscardWorkout}
          style={[styles.discardBtn, { borderColor: Palette.danger + '44' }]}>
          <Trash2 size={15} color={Palette.danger} />
          <Text style={[styles.discardText, { color: Palette.danger }]}>
            Descartar entrenamiento
          </Text>
        </Pressable>
      </ScrollView>

      {restRunning && (
        <View
          style={[
            styles.timerBar,
            { backgroundColor: theme.card, borderColor: Palette.gym },
          ]}>
          <View style={styles.timerLeft}>
            <Clock size={18} color={Palette.gym} />
            <Text style={[styles.timerLabel, { color: theme.textMuted }]}>Descanso</Text>
            <Text style={[styles.timerValue, { color: theme.text }]}>
              {formatTimer(restRemaining)}
            </Text>
          </View>
          <View style={styles.timerControls}>
            <Pressable
              onPress={() => {
                setRestEndAt((end) => {
                  if (!end) return null;
                  const next = end - 15000;
                  if (next <= Date.now() + 1000) {
                    cancelRestTimerNotification().catch(() => {});
                    return null;
                  }
                  return next;
                });
              }}
              style={[styles.timerChip, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.timerChipText, { color: theme.text }]}>-15s</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                setRestEndAt((end) => (end ? end + 15000 : Date.now() + 15000))
              }
              style={[styles.timerChip, { backgroundColor: theme.inputBg }]}>
              <Text style={[styles.timerChipText, { color: theme.text }]}>+15s</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setRestEndAt(null);
                setRestRemaining(0);
                cancelRestTimerNotification().catch(() => {});
              }}
              style={[styles.timerChip, { backgroundColor: Palette.gym }]}>
              <Text style={[styles.timerChipText, { color: '#FFFFFF' }]}>Saltar</Text>
            </Pressable>
          </View>
        </View>
      )}

      <ExercisePickerModal
        visible={showAddPicker}
        exercises={allExercises}
        title="Agregar ejercicio a la sesión"
        onSelect={handleAddExerciseMidWorkout}
        onClose={() => setShowAddPicker(false)}
      />

      <ExerciseMediaModal
        visible={Boolean(mediaExercise)}
        exercise={mediaExercise}
        pr={mediaExercise ? prMap.get(mediaExercise.id) ?? null : null}
        unit={unit}
        onClose={() => setMediaExercise(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 54 : 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  closeBtn: { padding: 4, width: 44, alignItems: 'flex-start' },
  topBarCenter: { flex: 1, alignItems: 'center' },
  topTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  topSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 2,
  },
  elapsedText: { fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  topSub: { fontSize: 12 },
  finishBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  finishBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 40 },
  exCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  exHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  exNameEs: { fontSize: 15, fontWeight: '800' },
  exNameEn: { fontSize: 12, marginTop: 2 },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  suggestionText: { flex: 1, fontSize: 12, fontWeight: '600' },
  setHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
  },
  colHeader: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  setGroup: { gap: 6 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  setRestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  setRestLine: {
    flex: 1,
    height: 1,
    opacity: 0.65,
  },
  setRestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  setRestLabel: { fontSize: 10, fontWeight: '600' },
  setRestTime: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    minWidth: 32,
    textAlign: 'center',
  },
  setRestIconBtn: {
    width: 22,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumBox: {
    width: 28,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setNumText: { fontSize: 12, fontWeight: '700' },
  setInput: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
  },
  setCheckBtn: {
    width: 40,
    height: 40,
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 9,
    marginTop: 2,
  },
  addSetText: { fontSize: 12, fontWeight: '700' },
  addExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 16,
    paddingVertical: 15,
  },
  addExerciseText: { fontSize: 14, fontWeight: '800' },
  discardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
  },
  discardText: { fontSize: 13, fontWeight: '700' },
  timerBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 16,
    borderWidth: 1.5,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  timerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timerLabel: { fontSize: 12, fontWeight: '600' },
  timerValue: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  timerControls: { flexDirection: 'row', gap: 6 },
  timerChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  timerChipText: { fontSize: 12, fontWeight: '800' },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  catalogItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
});

