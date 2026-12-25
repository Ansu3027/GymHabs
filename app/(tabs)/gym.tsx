import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Award,
  Check,
  Dumbbell,
  Edit3,
  Eye,
  Film,
  Play,
  Plus,
  Ruler,
  Scale,
  Search,
} from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ExerciseFormModal } from '@/components/ExerciseFormModal';
import { ExerciseMediaModal } from '@/components/ExerciseMediaModal';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import { RoutineFormModal } from '@/components/RoutineFormModal';
import { Palette } from '@/constants/Theme';
import {
  archiveRoutine,
  type ExercisePR,
  fetchExercisePRs,
  fetchExercises,
  fetchRoutinesWithExercises,
  type RoutineInput,
  type RoutineWithExercises,
  saveRoutineTemplate,
  updateBodyMetrics,
} from '@/lib/gym';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  type EquipmentType,
  type Exercise,
  MUSCLE_GROUP_LABELS,
  type MuscleGroup,
  WEEKDAYS_ES,
} from '@/types/database';

type GymTab = 'routines' | 'exercises';

const MUSCLE_ORDER: MuscleGroup[] = [
  'chest',
  'back',
  'legs',
  'glutes',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'calves',
  'full_body',
  'cardio',
];

const EQUIPMENT_ORDER: EquipmentType[] = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'calisthenics',
  'kettlebell',
  'bands',
  'cardio',
];

export default function GymScreen() {
  const { theme, accent } = useAppTheme();
  const router = useRouter();
  const { user, profile, refreshProfile } = useAuth();
  const unit = profile?.weight_unit ?? 'kg';

  const [activeTab, setActiveTab] = useState<GymTab>('routines');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | 'all'>('all');
  const [showBodyMap, setShowBodyMap] = useState(true);
  const [routines, setRoutines] = useState<RoutineWithExercises[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [prMap, setPrMap] = useState<Map<string, ExercisePR>>(new Map());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');

  // Body metrics editor (Height & Weight)
  const [editingMetrics, setEditingMetrics] = useState(false);
  const [heightInput, setHeightInput] = useState('');
  const [weightInput, setWeightInput] = useState('');
  const [savingMetrics, setSavingMetrics] = useState(false);

  // Modals
  const [routineModalVisible, setRoutineModalVisible] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineWithExercises | null>(null);
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [viewingExercise, setViewingExercise] = useState<Exercise | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      try {
        const [exList, rtList, prs] = await Promise.all([
          fetchExercises(),
          fetchRoutinesWithExercises(user.id),
          fetchExercisePRs(user.id),
        ]);
        setExercises(exList);
        setRoutines(rtList);
        setPrMap(prs);
      } catch (err) {
        console.warn('[GymHabs] Error cargando módulo Gym:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const openMetricsEditor = () => {
    setHeightInput(profile?.height_cm ? String(profile.height_cm) : '');
    setWeightInput(profile?.body_weight_kg ? String(profile.body_weight_kg) : '');
    setEditingMetrics(true);
  };

  const handleSaveMetrics = async () => {
    if (!user) return;
    const h = heightInput.trim() ? Number(heightInput.replace(',', '.')) : null;
    const w = weightInput.trim() ? Number(weightInput.replace(',', '.')) : null;
    const validH = h !== null && Number.isFinite(h) && h >= 80 && h <= 260 ? h : null;
    const validW = w !== null && Number.isFinite(w) && w >= 20 && w <= 350 ? w : null;

    setSavingMetrics(true);
    try {
      await updateBodyMetrics(user.id, validH, validW);
      await refreshProfile();
      setEditingMetrics(false);
    } finally {
      setSavingMetrics(false);
    }
  };

  const bmiValue = useMemo(() => {
    const h = Number(profile?.height_cm ?? 0);
    const w = Number(profile?.body_weight_kg ?? 0);
    if (h <= 0 || w <= 0) return null;
    const meters = h / 100;
    return (w / (meters * meters)).toFixed(1);
  }, [profile?.height_cm, profile?.body_weight_kg]);

  const daysWithRoutines = useMemo(() => {
    const set = new Set<number>();
    for (const r of routines) {
      for (const d of r.scheduled_days ?? []) {
        set.add(d);
      }
    }
    return set;
  }, [routines]);

  const filteredRoutines = useMemo(() => {
    if (selectedDay === null) return routines;
    return routines.filter((r) => (r.scheduled_days ?? []).includes(selectedDay));
  }, [routines, selectedDay]);

  const exerciseSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = exercises.filter((ex) => {
      if (selectedMuscle !== 'all' && ex.muscle_group !== selectedMuscle) return false;
      if (
        selectedEquipment !== 'all' &&
        (ex.equipment_type ?? 'free_weight') !== selectedEquipment
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ex.name_es.toLowerCase().includes(q) ||
        ex.name_en.toLowerCase().includes(q) ||
        MUSCLE_GROUP_LABELS[ex.muscle_group].es.toLowerCase().includes(q) ||
        MUSCLE_GROUP_LABELS[ex.muscle_group].en.toLowerCase().includes(q) ||
        EQUIPMENT_LABELS[ex.equipment_type ?? 'free_weight'].toLowerCase().includes(q)
      );
    });

    const grouped = new Map<MuscleGroup, Exercise[]>();
    for (const ex of filtered) {
      const list = grouped.get(ex.muscle_group);
      if (list) list.push(ex);
      else grouped.set(ex.muscle_group, [ex]);
    }

    return MUSCLE_ORDER.filter((mg) => grouped.has(mg)).map((mg) => ({
      muscleGroup: mg,
      title: `${MUSCLE_GROUP_LABELS[mg].es} · ${MUSCLE_GROUP_LABELS[mg].en}`,
      data: grouped.get(mg)!,
    }));
  }, [exercises, query, selectedMuscle, selectedEquipment]);

  const handleSaveRoutine = async (input: RoutineInput, editingId?: string | null) => {
    if (!user) return;
    await saveRoutineTemplate(user.id, input, editingId);
    await loadData();
  };

  const handleArchiveRoutine = async (routineId: string) => {
    await archiveRoutine(routineId);
    await loadData();
  };

  const startWorkout = (routineId?: string) => {
    if (routineId) {
      router.push({ pathname: '/workout', params: { routineId } });
    } else {
      router.push('/workout');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}>
        <Pressable
          onPress={() => setActiveTab('routines')}
          style={[
            styles.segmentBtn,
            activeTab === 'routines' && { backgroundColor: accent },
          ]}>
          <Text
            style={[
              styles.segmentText,
              { color: activeTab === 'routines' ? '#FFFFFF' : theme.textMuted },
            ]}>
            Mis Plantillas ({routines.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('exercises')}
          style={[
            styles.segmentBtn,
            activeTab === 'exercises' && { backgroundColor: accent },
          ]}>
          <Text
            style={[
              styles.segmentText,
              { color: activeTab === 'exercises' ? '#FFFFFF' : theme.textMuted },
            ]}>
            Ejercicios ({exercises.length})
          </Text>
        </Pressable>
      </View>

      {activeTab === 'routines' ? (
        <>
          <View
            style={[
              styles.metricsCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <View style={styles.metricsHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Mis medidas físicas
              </Text>
              {!editingMetrics ? (
                <Pressable onPress={openMetricsEditor}>
                  <Text style={[styles.clearFilter, { color: accent }]}>
                    {profile?.height_cm || profile?.body_weight_kg ? 'Editar' : 'Registrar'}
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleSaveMetrics}
                  disabled={savingMetrics}
                  style={[styles.saveMiniBtn, { backgroundColor: Palette.habit }]}>
                  {savingMetrics ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Check size={13} color="#FFFFFF" />
                      <Text style={styles.saveMiniText}>Guardar</Text>
                    </>
                  )}
                </Pressable>
              )}
            </View>

            {editingMetrics ? (
              <View style={styles.metricsInputRow}>
                <View style={styles.metricInputCol}>
                  <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
                    Altura (cm)
                  </Text>
                  <TextInput
                    value={heightInput}
                    onChangeText={setHeightInput}
                    keyboardType="decimal-pad"
                    placeholder="Ej. 175"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.metricInput,
                      {
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                </View>
                <View style={styles.metricInputCol}>
                  <Text style={[styles.metricLabel, { color: theme.textMuted }]}>
                    Peso (kg)
                  </Text>
                  <TextInput
                    value={weightInput}
                    onChangeText={setWeightInput}
                    keyboardType="decimal-pad"
                    placeholder="Ej. 74.5"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.metricInput,
                      {
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.metricsPillRow}>
                <View style={[styles.metricPill, { backgroundColor: theme.inputBg }]}>
                  <Ruler size={14} color={accent} />
                  <Text style={[styles.metricValue, { color: theme.text }]}>
                    {profile?.height_cm ? `${profile.height_cm} cm` : '-- cm'}
                  </Text>
                </View>
                <View style={[styles.metricPill, { backgroundColor: theme.inputBg }]}>
                  <Scale size={14} color={Palette.habit} />
                  <Text style={[styles.metricValue, { color: theme.text }]}>
                    {profile?.body_weight_kg ? `${profile.body_weight_kg} kg` : '-- kg'}
                  </Text>
                </View>
                {bmiValue && (
                  <View style={[styles.metricPill, { backgroundColor: theme.inputBg }]}>
                    <Text style={[styles.metricValue, { color: Palette.streak }]}>
                      IMC {bmiValue}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View
            style={[
              styles.weekBar,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <View style={styles.weekHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Asignación semanal (Lun–Dom)
              </Text>
              {selectedDay !== null && (
                <Pressable onPress={() => setSelectedDay(null)}>
                  <Text style={[styles.clearFilter, { color: accent }]}>Ver todos</Text>
                </Pressable>
              )}
            </View>
            <View style={styles.daysRow}>
              {WEEKDAYS_ES.map((day) => {
                const active = selectedDay === day.id;
                const hasRoutine = daysWithRoutines.has(day.id);
                return (
                  <Pressable
                    key={day.id}
                    onPress={() =>
                      setSelectedDay((prev) => (prev === day.id ? null : day.id))
                    }
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: active ? accent : theme.inputBg,
                        borderColor: active
                          ? accent
                          : hasRoutine
                            ? accent + '66'
                            : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {day.short}
                    </Text>
                    <View
                      style={[
                        styles.dayDot,
                        {
                          backgroundColor: hasRoutine
                            ? active
                              ? '#FFFFFF'
                              : accent
                            : 'transparent',
                        },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => {
                setEditingRoutine(null);
                setRoutineModalVisible(true);
              }}
              style={[styles.primaryAction, { backgroundColor: accent }]}>
              <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
              <Text style={styles.primaryActionText}>Nueva plantilla</Text>
            </Pressable>
            <Pressable
              onPress={() => startWorkout()}
              style={[
                styles.secondaryAction,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <Play size={15} color={Palette.habit} />
              <Text style={[styles.secondaryActionText, { color: theme.text }]}>
                Entreno libre
              </Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={accent} />
            </View>
          ) : (
            <FlatList
              data={filteredRoutines}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadData(true)}
                  tintColor={accent}
                />
              }
              ListEmptyComponent={
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Dumbbell size={28} color={accent} />
                  <Text style={[styles.emptyTitle, { color: theme.text }]}>
                    {selectedDay === null
                      ? 'Crea tu primera plantilla'
                      : 'Sin plantillas asignadas a este día'}
                  </Text>
                  <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                    Crea plantillas como Piernas, Brazos Mixta o Calistenia y asígnalas de
                    lunes a domingo.
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <View
                  style={[
                    styles.routineCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <View style={styles.routineTop}>
                    <View
                      style={[
                        styles.routineAccent,
                        { backgroundColor: item.color_hex || accent },
                      ]}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.routineName, { color: theme.text }]}>
                        {item.name}
                      </Text>
                      <Text style={[styles.routineMeta, { color: theme.textMuted }]}>
                        {item.exercises.length}{' '}
                        {item.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setEditingRoutine(item);
                        setRoutineModalVisible(true);
                      }}
                      style={[
                        styles.editBtn,
                        { backgroundColor: theme.inputBg, borderColor: theme.cardBorder },
                      ]}>
                      <Edit3 size={15} color={theme.textMuted} />
                    </Pressable>
                    <Pressable
                      onPress={() => startWorkout(item.id)}
                      style={[
                        styles.playBtn,
                        { backgroundColor: item.color_hex || accent },
                      ]}>
                      <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
                      <Text style={styles.playBtnText}>Entrenar</Text>
                    </Pressable>
                  </View>

                  {item.scheduled_days.length > 0 && (
                    <View style={styles.assignedDaysRow}>
                      {item.scheduled_days.map((dId) => {
                        const dInfo = WEEKDAYS_ES.find((w) => w.id === dId);
                        return (
                          <View
                            key={dId}
                            style={[
                              styles.assignedPill,
                              { backgroundColor: (item.color_hex || accent) + '22' },
                            ]}>
                            <Text
                              style={[
                                styles.assignedPillText,
                                { color: item.color_hex || accent },
                              ]}>
                              {dInfo?.short}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}
            />
          )}
        </>
      ) : (
        <>
          <View style={styles.searchActionRow}>
            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <Search size={18} color={theme.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar ejercicio (ES / EN)..."
                placeholderTextColor={theme.textMuted}
                style={[styles.searchInput, { color: theme.text }]}
              />
            </View>
            <Pressable
              onPress={() => setShowBodyMap((v) => !v)}
              style={[
                styles.mapToggleBtn,
                {
                  backgroundColor: showBodyMap ? accent + '22' : theme.card,
                  borderColor: showBodyMap ? accent : theme.cardBorder,
                },
              ]}>
              <Text style={[styles.mapToggleText, { color: showBodyMap ? accent : theme.textMuted }]}>
                Mapa
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setEditingExercise(null);
                setExerciseModalVisible(true);
              }}
              style={[styles.newExBtn, { backgroundColor: accent }]}>
              <Plus size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={accent} />
            </View>
          ) : (
            <SectionList
              sections={exerciseSections}
              keyExtractor={(item) => item.id}
              stickySectionHeadersEnabled={false}
              initialNumToRender={12}
              maxToRenderPerBatch={15}
              windowSize={7}
              removeClippedSubviews
              contentContainerStyle={styles.listContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadData(true)}
                  tintColor={accent}
                />
              }
              ListHeaderComponent={
                <View style={styles.exercisesHeaderWrap}>
                  {showBodyMap && (
                    <MuscleBodyMap
                      selectedMuscle={selectedMuscle}
                      onSelectMuscle={setSelectedMuscle}
                    />
                  )}

                  <View
                    style={[
                      styles.equipmentCard,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    ]}>
                    <View style={styles.equipmentHeader}>
                      <Text style={[styles.sectionTitle, { color: theme.text }]}>
                        Filtrar por equipo
                      </Text>
                      {selectedEquipment !== 'all' && (
                        <Pressable onPress={() => setSelectedEquipment('all')}>
                          <Text style={[styles.clearFilter, { color: accent }]}>
                            Ver todos
                          </Text>
                        </Pressable>
                      )}
                    </View>
                    <View style={styles.equipmentGrid}>
                      <Pressable
                        onPress={() => setSelectedEquipment('all')}
                        style={[
                          styles.equipChip,
                          {
                            backgroundColor:
                              selectedEquipment === 'all' ? accent : theme.inputBg,
                            borderColor:
                              selectedEquipment === 'all' ? accent : theme.cardBorder,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.equipChipText,
                            {
                              color:
                                selectedEquipment === 'all' ? '#FFFFFF' : theme.text,
                            },
                          ]}>
                          Todos
                        </Text>
                      </Pressable>
                      {EQUIPMENT_ORDER.map((eq) => {
                        const active = selectedEquipment === eq;
                        return (
                          <Pressable
                            key={eq}
                            onPress={() => setSelectedEquipment(active ? 'all' : eq)}
                            style={[
                              styles.equipChip,
                              {
                                backgroundColor: active ? accent : theme.inputBg,
                                borderColor: active ? accent : theme.cardBorder,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.equipChipText,
                                { color: active ? '#FFFFFF' : theme.text },
                              ]}>
                              {EQUIPMENT_LABELS[eq]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              }
              renderSectionHeader={({ section }) => (
                <View style={styles.groupHeader}>
                  <Text style={[styles.groupHeaderText, { color: accent }]}>
                    {section.title}
                  </Text>
                  <Text style={[styles.groupCount, { color: theme.textMuted }]}>
                    {section.data.length}
                  </Text>
                </View>
              )}
              renderItem={({ item }) => {
                const pr = prMap.get(item.id);
                return (
                  <Pressable
                    onPress={() => setViewingExercise(item)}
                    style={[
                      styles.exerciseCard,
                      { backgroundColor: theme.card, borderColor: theme.cardBorder },
                    ]}>
                    {item.media_url && item.media_type !== 'video' ? (
                      <Image
                        source={{ uri: item.media_url }}
                        style={styles.exThumb}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                      />
                    ) : (
                      <View style={[styles.exIcon, { backgroundColor: accent + '1F' }]}>
                        {item.media_type === 'video' ? (
                          <Film size={18} color={accent} />
                        ) : (
                          <Dumbbell size={18} color={accent} />
                        )}
                      </View>
                    )}

                    <View style={styles.exBody}>
                      <Text style={[styles.exNameEs, { color: theme.text }]}>
                        {item.name_es}
                      </Text>
                      <Text style={[styles.exNameEn, { color: theme.textMuted }]}>
                        {item.name_en} ·{' '}
                        {EQUIPMENT_LABELS[item.equipment_type ?? 'barbell']} ·{' '}
                        <Text
                          style={{
                            color: DIFFICULTY_LABELS[item.difficulty ?? 'intermediate'].color,
                            fontWeight: '700',
                          }}>
                          {DIFFICULTY_LABELS[item.difficulty ?? 'intermediate'].label}
                        </Text>
                      </Text>
                      {pr && (pr.maxWeight > 0 || pr.bestRepsAtMax > 0) && (
                        <View style={styles.prInline}>
                          <Award size={12} color={Palette.streak} />
                          <Text style={[styles.prInlineText, { color: Palette.streak }]}>
                            PR:{' '}
                            {pr.maxWeight > 0
                              ? `${pr.maxWeight} ${unit} × ${pr.bestRepsAtMax}`
                              : `${pr.bestRepsAtMax} reps`}
                          </Text>
                        </View>
                      )}
                    </View>

                    {item.is_custom && (
                      <Pressable
                        onPress={() => {
                          setEditingExercise(item);
                          setExerciseModalVisible(true);
                        }}
                        style={styles.smallAction}>
                        <Edit3 size={16} color={theme.textMuted} />
                      </Pressable>
                    )}
                    <Eye size={17} color={theme.textMuted} />
                  </Pressable>
                );
              }}
            />
          )}
        </>
      )}

      <RoutineFormModal
        visible={routineModalVisible}
        editingRoutine={editingRoutine}
        allExercises={exercises}
        defaultRestSec={profile?.default_rest_sec ?? 90}
        onClose={() => setRoutineModalVisible(false)}
        onSave={handleSaveRoutine}
        onArchive={handleArchiveRoutine}
      />

      {user && (
        <ExerciseFormModal
          visible={exerciseModalVisible}
          userId={user.id}
          editingExercise={editingExercise}
          onClose={() => setExerciseModalVisible(false)}
          onSaved={() => loadData()}
        />
      )}

      <ExerciseMediaModal
        visible={Boolean(viewingExercise)}
        exercise={viewingExercise}
        pr={viewingExercise ? prMap.get(viewingExercise.id) ?? null : null}
        unit={unit}
        onClose={() => setViewingExercise(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 10 },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segmentText: { fontSize: 13, fontWeight: '700' },
  metricsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  metricsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  saveMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  saveMiniText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  metricsPillRow: { flexDirection: 'row', gap: 8 },
  metricPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  metricValue: { fontSize: 13, fontWeight: '800' },
  metricsInputRow: { flexDirection: 'row', gap: 10 },
  metricInputCol: { flex: 1, gap: 4 },
  metricLabel: { fontSize: 11, fontWeight: '600' },
  metricInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '700',
  },
  weekBar: { borderRadius: 16, borderWidth: 1, padding: 12, gap: 8 },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 13, fontWeight: '700' },
  clearFilter: { fontSize: 12, fontWeight: '700' },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  dayChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    gap: 4,
  },
  dayText: { fontSize: 11, fontWeight: '700' },
  dayDot: { width: 5, height: 5, borderRadius: 99 },
  actionRow: { flexDirection: 'row', gap: 10 },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryActionText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  secondaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryActionText: { fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { gap: 8, paddingBottom: 28 },
  emptyCard: {
    marginTop: 14,
    borderWidth: 1,
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  routineCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 10 },
  routineTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  routineAccent: { width: 6, height: 36, borderRadius: 99 },
  routineName: { fontSize: 16, fontWeight: '800' },
  routineMeta: { fontSize: 12, marginTop: 2 },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  playBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  assignedDaysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  assignedPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  assignedPillText: { fontSize: 11, fontWeight: '700' },
  searchActionRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 15 },
  newExBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapToggleBtn: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapToggleText: { fontSize: 12, fontWeight: '800' },
  exercisesHeaderWrap: {
    gap: 10,
    marginBottom: 4,
  },
  equipmentCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  equipmentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  equipmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  equipChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  equipChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  groupHeaderText: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase' },
  groupCount: { fontSize: 12, fontWeight: '700' },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  exThumb: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#000' },
  exIcon: {
    width: 46,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exBody: { flex: 1, gap: 2 },
  exNameEs: { fontSize: 14, fontWeight: '700' },
  exNameEn: { fontSize: 11 },
  prInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  prInlineText: { fontSize: 11, fontWeight: '800' },
  smallAction: { padding: 4 },
});
