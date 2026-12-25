import { Image } from 'expo-image';
import { Dumbbell, Eye, Film, Plus, Search, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ExerciseMediaModal } from '@/components/ExerciseMediaModal';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  type Exercise,
  MUSCLE_GROUP_LABELS,
  type MuscleGroup,
} from '@/types/database';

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

interface ExercisePickerModalProps {
  visible: boolean;
  exercises: Exercise[];
  title?: string;
  onSelect: (exercise: Exercise) => void;
  onClose: () => void;
}

export function ExercisePickerModal({
  visible,
  exercises,
  title = 'Elegir ejercicio',
  onSelect,
  onClose,
}: ExercisePickerModalProps) {
  const { theme, accent } = useAppTheme();

  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'all'>('all');
  const [showMap, setShowMap] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = exercises.filter((ex) => {
      if (selectedMuscle !== 'all' && ex.muscle_group !== selectedMuscle) return false;
      if (!q) return true;
      return (
        ex.name_es.toLowerCase().includes(q) ||
        ex.name_en.toLowerCase().includes(q) ||
        MUSCLE_GROUP_LABELS[ex.muscle_group].es.toLowerCase().includes(q) ||
        MUSCLE_GROUP_LABELS[ex.muscle_group].en.toLowerCase().includes(q) ||
        EQUIPMENT_LABELS[ex.equipment_type ?? 'barbell'].toLowerCase().includes(q)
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
  }, [exercises, query, selectedMuscle]);

  const handleChoose = (ex: Exercise) => {
    onSelect(ex);
    setQuery('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{title}</Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.textMuted} />
          </Pressable>
        </View>

        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <Search size={18} color={theme.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar por nombre (ES/EN) o equipo..."
              placeholderTextColor={theme.textMuted}
              style={[styles.searchInput, { color: theme.text }]}
            />
          </View>
          <Pressable
            onPress={() => setShowMap((v) => !v)}
            style={[
              styles.mapBtn,
              {
                backgroundColor: showMap ? accent + '22' : theme.card,
                borderColor: showMap ? accent : theme.cardBorder,
              },
            ]}>
            <Text style={[styles.mapBtnText, { color: showMap ? accent : theme.text }]}>
              Mapa
            </Text>
          </Pressable>
        </View>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={7}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.headerContent}>
              {showMap && (
                <MuscleBodyMap
                  selectedMuscle={selectedMuscle}
                  onSelectMuscle={setSelectedMuscle}
                />
              )}

              <View
                style={[
                  styles.muscleFilterCard,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.muscleFilterTop}>
                  <Text style={[styles.filterLabel, { color: theme.text }]}>
                    Grupos musculares
                  </Text>
                  {selectedMuscle !== 'all' && (
                    <Pressable onPress={() => setSelectedMuscle('all')}>
                      <Text style={[styles.clearText, { color: accent }]}>Ver todos</Text>
                    </Pressable>
                  )}
                </View>
                <View style={styles.muscleGrid}>
                  <Pressable
                    onPress={() => setSelectedMuscle('all')}
                    style={[
                      styles.muscleChip,
                      {
                        backgroundColor: selectedMuscle === 'all' ? accent : theme.inputBg,
                        borderColor: selectedMuscle === 'all' ? accent : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.muscleChipText,
                        { color: selectedMuscle === 'all' ? '#FFFFFF' : theme.text },
                      ]}>
                      Todos
                    </Text>
                  </Pressable>
                  {MUSCLE_ORDER.map((mg) => {
                    const active = selectedMuscle === mg;
                    return (
                      <Pressable
                        key={mg}
                        onPress={() => setSelectedMuscle(active ? 'all' : mg)}
                        style={[
                          styles.muscleChip,
                          {
                            backgroundColor: active ? accent : theme.inputBg,
                            borderColor: active ? accent : theme.cardBorder,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.muscleChipText,
                            { color: active ? '#FFFFFF' : theme.text },
                          ]}>
                          {MUSCLE_GROUP_LABELS[mg].es}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: accent }]}>
                {section.title}
              </Text>
              <Text style={[styles.sectionCount, { color: theme.textMuted }]}>
                {section.data.length}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View
              style={[
                styles.exerciseCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <Pressable
                onPress={() => setPreviewExercise(item)}
                style={styles.thumbWrap}>
                {item.media_url && item.media_type !== 'video' ? (
                  <Image
                    source={{ uri: item.media_url }}
                    style={styles.thumb}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <View style={[styles.thumbPlaceholder, { backgroundColor: accent + '1F' }]}>
                    {item.media_type === 'video' ? (
                      <Film size={18} color={accent} />
                    ) : (
                      <Dumbbell size={18} color={accent} />
                    )}
                  </View>
                )}
              </Pressable>

              <Pressable
                onPress={() => setPreviewExercise(item)}
                style={styles.cardBody}>
                <Text style={[styles.nameEs, { color: theme.text }]} numberOfLines={2}>
                  {item.name_es}
                </Text>
                <Text style={[styles.nameEn, { color: theme.textMuted }]} numberOfLines={1}>
                  {item.name_en} · {EQUIPMENT_LABELS[item.equipment_type ?? 'barbell']} ·{' '}
                  <Text
                    style={{
                      color: DIFFICULTY_LABELS[item.difficulty ?? 'intermediate'].color,
                      fontWeight: '700',
                    }}>
                    {DIFFICULTY_LABELS[item.difficulty ?? 'intermediate'].label}
                  </Text>
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setPreviewExercise(item)}
                hitSlop={6}
                style={[
                  styles.previewBtn,
                  { backgroundColor: theme.inputBg, borderColor: theme.cardBorder },
                ]}>
                <Eye size={16} color={theme.textMuted} />
              </Pressable>

              <Pressable
                onPress={() => handleChoose(item)}
                style={[styles.addBtn, { backgroundColor: accent }]}>
                <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
              </Pressable>
            </View>
          )}
        />

        <ExerciseMediaModal
          visible={Boolean(previewExercise)}
          exercise={previewExercise}
          onClose={() => setPreviewExercise(null)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 18, fontWeight: '800' },
  closeBtn: { padding: 4 },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14 },
  mapBtn: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBtnText: { fontSize: 12, fontWeight: '800' },
  listContent: { padding: 16, paddingTop: 8, gap: 8, paddingBottom: 40 },
  headerContent: { gap: 10, marginBottom: 4 },
  muscleFilterCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 8,
  },
  muscleFilterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterLabel: { fontSize: 13, fontWeight: '700' },
  clearText: { fontSize: 12, fontWeight: '700' },
  muscleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  muscleChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  muscleChipText: { fontSize: 12, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  sectionCount: { fontSize: 12, fontWeight: '700' },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
  },
  thumbWrap: { borderRadius: 10, overflow: 'hidden' },
  thumb: { width: 48, height: 48, borderRadius: 10, backgroundColor: '#000' },
  thumbPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { flex: 1, gap: 2 },
  nameEs: { fontSize: 14, fontWeight: '700' },
  nameEn: { fontSize: 11 },
  previewBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

