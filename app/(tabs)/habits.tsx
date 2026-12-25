import { useFocusEffect } from 'expo-router';
import { Flame, Plus, Sparkles } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { HabitCard } from '@/components/HabitCard';
import { HabitFormModal } from '@/components/HabitFormModal';
import { SUGGESTED_HABITS, type SuggestedHabitPreset } from '@/constants/Motivation';
import { Palette } from '@/constants/Theme';
import {
  acceptHabitProgression,
  archiveHabit,
  createHabit,
  fetchHabitsWithStats,
  type HabitInput,
  type HabitWithStats,
  updateHabit,
  upsertHabitLog,
} from '@/lib/habits';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  ACTIVITY_CATEGORY_LABELS,
  type ActivityCategory,
  type Habit,
} from '@/types/database';

type FilterMode = 'today' | 'all' | 'weekly';
type CategoryFilter = 'all' | ActivityCategory;
const CATEGORY_LIST: ActivityCategory[] = ['personal', 'gym', 'health', 'work', 'study'];

export default function HabitsScreen() {
  const { theme } = useAppTheme();
  const { user } = useAuth();

  const [items, setItems] = useState<HabitWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addingPresetId, setAddingPresetId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterMode>('today');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const loadHabits = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      try {
        const data = await fetchHabitsWithStats(user.id);
        setItems(data);
      } catch (err) {
        console.warn('[GymHabs] Error cargando hábitos:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadHabits();
    }, [loadHabits])
  );

  const existingNames = useMemo(
    () => new Set(items.map((i) => i.habit.name.trim().toLowerCase())),
    [items]
  );

  const availableSuggestions = useMemo(
    () =>
      SUGGESTED_HABITS.filter(
        (preset) => !existingNames.has(preset.input.name.trim().toLowerCase())
      ),
    [existingNames]
  );

  const filteredItems = useMemo(() => {
    return items.filter((i) => {
      if (filter === 'today' && !i.isDueToday) return false;
      if (filter === 'weekly' && i.habit.frequency_type !== 'weekly') return false;
      if (categoryFilter !== 'all' && (i.habit.category ?? 'personal') !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [items, filter, categoryFilter]);

  const dueTodayItems = useMemo(() => items.filter((i) => i.isDueToday), [items]);
  const completedTodayCount = useMemo(
    () => dueTodayItems.filter((i) => i.todayLog?.completed).length,
    [dueTodayItems]
  );

  const handleUpdateValue = async (habit: Habit, nextValue: number) => {
    if (!user) return;
    setBusyId(habit.id);
    try {
      await upsertHabitLog(user.id, habit, nextValue);
      await loadHabits();
    } catch (err) {
      console.warn('[GymHabs] Error actualizando hábito:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptProgression = async (habit: Habit, nextTarget: number) => {
    setBusyId(habit.id);
    try {
      await acceptHabitProgression(habit, nextTarget);
      await loadHabits();
    } catch (err) {
      console.warn('[GymHabs] Error subiendo meta:', err);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddPreset = async (preset: SuggestedHabitPreset) => {
    if (!user) return;
    setAddingPresetId(preset.id);
    try {
      await createHabit(user.id, preset.input);
      await loadHabits();
    } finally {
      setAddingPresetId(null);
    }
  };

  const handleSaveHabit = async (input: HabitInput) => {
    if (!user) return;
    if (editingHabit) {
      await updateHabit(editingHabit.id, input, editingHabit.notification_ids ?? []);
    } else {
      await createHabit(user.id, input);
    }
    await loadHabits();
  };

  const handleArchiveHabit = async (habitId: string) => {
    const target = items.find((i) => i.habit.id === habitId)?.habit;
    await archiveHabit(habitId, target?.notification_ids ?? []);
    await loadHabits();
  };

  const openNewHabit = () => {
    setEditingHabit(null);
    setModalVisible(true);
  };

  const openEditHabit = (habit: Habit) => {
    setEditingHabit(habit);
    setModalVisible(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.headerRow}>
        <View style={styles.filterRow}>
          {(
            [
              { id: 'today', label: `Hoy (${dueTodayItems.length})` },
              { id: 'all', label: `Todos (${items.length})` },
              { id: 'weekly', label: 'Semanales' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setFilter(tab.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? Palette.habit : theme.card,
                    borderColor: active ? Palette.habit : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : theme.textMuted },
                  ]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={openNewHabit}
          style={[styles.addBtn, { backgroundColor: Palette.habit }]}>
          <Plus size={18} color="#FFFFFF" strokeWidth={2.8} />
          <Text style={styles.addBtnText}>Nuevo</Text>
        </Pressable>
      </View>

      <View style={styles.categoryFilterRow}>
        <Pressable
          onPress={() => setCategoryFilter('all')}
          style={[
            styles.categoryChip,
            {
              backgroundColor: categoryFilter === 'all' ? Palette.habit : theme.card,
              borderColor: categoryFilter === 'all' ? Palette.habit : theme.cardBorder,
            },
          ]}>
          <Text
            style={[
              styles.categoryChipText,
              { color: categoryFilter === 'all' ? '#FFFFFF' : theme.textMuted },
            ]}>
            Todas
          </Text>
        </Pressable>
        {CATEGORY_LIST.map((cat) => {
          const info = ACTIVITY_CATEGORY_LABELS[cat];
          const active = categoryFilter === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategoryFilter(cat)}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: active ? info.color : theme.card,
                  borderColor: active ? info.color : theme.cardBorder,
                },
              ]}>
              <Text
                style={[
                  styles.categoryChipText,
                  { color: active ? '#FFFFFF' : theme.textMuted },
                ]}>
                {info.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {dueTodayItems.length > 0 && (
        <View
          style={[
            styles.summaryBar,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <View style={styles.summaryTop}>
            <Text style={[styles.summaryLabel, { color: theme.text }]}>
              Progreso de hoy
            </Text>
            <Text style={[styles.summaryCount, { color: Palette.habit }]}>
              {completedTodayCount} / {dueTodayItems.length}
            </Text>
          </View>
          <View style={[styles.summaryTrack, { backgroundColor: theme.inputBg }]}>
            <View
              style={[
                styles.summaryFill,
                {
                  backgroundColor: Palette.habit,
                  width: `${Math.round((completedTodayCount / dueTodayItems.length) * 100)}%`,
                },
              ]}
            />
          </View>
        </View>
      )}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Palette.habit} />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(i) => i.habit.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadHabits(true)}
              tintColor={Palette.habit}
            />
          }
          ListHeaderComponent={
            availableSuggestions.length > 0 ? (
              <View style={styles.suggestionsWrap}>
                <View style={styles.suggestionsHeader}>
                  <Sparkles size={14} color={Palette.habit} />
                  <Text style={[styles.suggestionsTitle, { color: theme.text }]}>
                    Hábitos saludables sugeridos (toca para agregar)
                  </Text>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.suggestionsRow}>
                  {availableSuggestions.map((preset) => (
                    <Pressable
                      key={preset.id}
                      onPress={() => handleAddPreset(preset)}
                      disabled={addingPresetId === preset.id}
                      style={[
                        styles.presetCard,
                        {
                          backgroundColor: theme.card,
                          borderColor: theme.cardBorder,
                          opacity: addingPresetId === preset.id ? 0.6 : 1,
                        },
                      ]}>
                      <Text style={styles.presetEmoji}>{preset.emoji}</Text>
                      <Text
                        style={[styles.presetName, { color: theme.text }]}
                        numberOfLines={1}>
                        {preset.input.name}
                      </Text>
                      <Text
                        style={[styles.presetSub, { color: theme.textMuted }]}
                        numberOfLines={1}>
                        {preset.subtitle}
                      </Text>
                      <View
                        style={[
                          styles.presetAddPill,
                          { backgroundColor: Palette.habit + '20' },
                        ]}>
                        <Plus size={11} color={Palette.habit} />
                        <Text style={[styles.presetAddText, { color: Palette.habit }]}>
                          Agregar
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={[styles.iconCircle, { backgroundColor: Palette.habit + '22' }]}>
                <Flame size={28} color={Palette.habit} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {items.length === 0
                  ? 'Crea tu primer hábito'
                  : 'Sin hábitos en este filtro'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textMuted }]}>
                {items.length === 0
                  ? 'Elige un hábito saludable sugerido arriba o crea el tuyo personalizado.'
                  : 'Cambia el filtro arriba o agrega un hábito nuevo.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <HabitCard
              item={item}
              busy={busyId === item.habit.id}
              onUpdateValue={(val) => handleUpdateValue(item.habit, val)}
              onPressEdit={() => openEditHabit(item.habit)}
              onAcceptProgression={(nextTarget) =>
                handleAcceptProgression(item.habit, nextTarget)
              }
            />
          )}
        />
      )}

      <HabitFormModal
        visible={modalVisible}
        editingHabit={editingHabit}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveHabit}
        onArchive={handleArchiveHabit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  filterRow: { flexDirection: 'row', gap: 6, flex: 1 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  categoryFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryChipText: { fontSize: 11, fontWeight: '700' },
  summaryBar: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { fontSize: 13, fontWeight: '700' },
  summaryCount: { fontSize: 13, fontWeight: '800' },
  summaryTrack: { height: 7, borderRadius: 999, overflow: 'hidden' },
  summaryFill: { height: '100%', borderRadius: 999 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { gap: 10, paddingBottom: 32 },
  suggestionsWrap: { gap: 8, marginBottom: 6 },
  suggestionsHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  suggestionsTitle: { fontSize: 13, fontWeight: '700' },
  suggestionsRow: { gap: 10, paddingRight: 8 },
  presetCard: {
    width: 146,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  presetEmoji: { fontSize: 22 },
  presetName: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  presetSub: { fontSize: 11 },
  presetAddPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 6,
  },
  presetAddText: { fontSize: 11, fontWeight: '800' },
  emptyCard: {
    marginTop: 12,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  emptySubtitle: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
