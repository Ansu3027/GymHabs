import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { Bell, BellRing, Check, ListTodo, Plus } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ActivityFormModal } from '@/components/ActivityFormModal';
import { Palette } from '@/constants/Theme';
import {
  type ActivityInput,
  createActivity,
  deleteActivity,
  fetchActivities,
  toggleActivityComplete,
  updateActivity,
} from '@/lib/activities';
import { getLocalDateKey } from '@/lib/habits';
import { formatTime12h, sendTestReminderNotification } from '@/lib/notifications';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  ACTIVITY_CATEGORY_LABELS,
  ACTIVITY_PRIORITY_LABELS,
  type Activity,
} from '@/types/database';

type FilterMode = 'pending' | 'today' | 'completed' | 'all';

export default function ActivitiesScreen() {
  const { theme, accent } = useAppTheme();
  const { user } = useAuth();

  const [items, setItems] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterMode>('pending');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);

  const todayKey = getLocalDateKey();

  const loadActivities = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      try {
        const data = await fetchActivities(user.id);
        setItems(data);
      } catch (err) {
        console.warn('[GymHabs] Error cargando actividades:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadActivities();
    }, [loadActivities])
  );

  const pendingCount = useMemo(
    () => items.filter((a) => !a.is_completed).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'pending') return items.filter((a) => !a.is_completed);
    if (filter === 'today') return items.filter((a) => a.due_date === todayKey);
    if (filter === 'completed') return items.filter((a) => a.is_completed);
    return items;
  }, [items, filter, todayKey]);

  const handleToggle = async (activity: Activity) => {
    setBusyId(activity.id);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    try {
      await toggleActivityComplete(activity);
      await loadActivities();
    } finally {
      setBusyId(null);
    }
  };

  const handleSave = async (input: ActivityInput) => {
    if (!user) return;
    if (editingActivity) {
      await updateActivity(editingActivity, input);
    } else {
      await createActivity(user.id, input);
    }
    await loadActivities();
  };

  const handleDelete = async (activity: Activity) => {
    await deleteActivity(activity);
    await loadActivities();
  };

  const handleTestNotification = async () => {
    const res = await sendTestReminderNotification();
    if (res.ok) {
      Alert.alert(
        'Notificación de prueba programada',
        'Recibirás un recordatorio en tu teléfono en 3 segundos.'
      );
    } else {
      Alert.alert('No se pudo programar', res.error || 'Revisa los permisos de notificación.');
    }
  };

  const formatDueDate = (dateStr: string) => {
    if (dateStr === todayKey) return 'Hoy';
    const [y, m, d] = dateStr.split('-');
    return `${d}/${m}/${y}`;
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={styles.topActionRow}>
        <Pressable
          onPress={() => {
            setEditingActivity(null);
            setModalVisible(true);
          }}
          style={[styles.primaryBtn, { backgroundColor: accent }]}>
          <Plus size={16} color="#FFFFFF" strokeWidth={2.8} />
          <Text style={styles.primaryBtnText}>Nueva actividad</Text>
        </Pressable>
        <Pressable
          onPress={handleTestNotification}
          style={[
            styles.testBtn,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <BellRing size={15} color={accent} />
          <Text style={[styles.testBtnText, { color: theme.text }]}>Probar aviso</Text>
        </Pressable>
      </View>

      <View style={styles.filterRow}>
        {(
          [
            { id: 'pending', label: `Pendientes (${pendingCount})` },
            { id: 'today', label: 'Hoy' },
            { id: 'completed', label: 'Hechas' },
            { id: 'all', label: 'Todas' },
          ] as const
        ).map((f) => {
          const active = filter === f.id;
          return (
            <Pressable
              key={f.id}
              onPress={() => setFilter(f.id)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? accent : theme.card,
                  borderColor: active ? accent : theme.cardBorder,
                },
              ]}>
              <Text
                style={[
                  styles.filterText,
                  { color: active ? '#FFFFFF' : theme.textMuted },
                ]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={accent} />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(a) => a.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadActivities(true)}
              tintColor={accent}
            />
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={[styles.iconCircle, { backgroundColor: accent + '22' }]}>
                <ListTodo size={28} color={accent} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                Sin actividades en esta vista
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Organiza tus pendientes y activa notificaciones de recordatorio para que
                GymHabs te avise a la hora exacta.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const cat = ACTIVITY_CATEGORY_LABELS[item.category];
            const prio = ACTIVITY_PRIORITY_LABELS[item.priority];
            return (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.card,
                    borderColor: item.is_completed ? Palette.habit + '55' : theme.cardBorder,
                    opacity: busyId === item.id ? 0.65 : 1,
                  },
                ]}>
                <Pressable
                  onPress={() => handleToggle(item)}
                  disabled={busyId === item.id}
                  style={[
                    styles.checkBox,
                    {
                      backgroundColor: item.is_completed ? Palette.habit : 'transparent',
                      borderColor: item.is_completed ? Palette.habit : theme.cardBorder,
                    },
                  ]}>
                  {item.is_completed && (
                    <Check size={16} color="#FFFFFF" strokeWidth={3} />
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    setEditingActivity(item);
                    setModalVisible(true);
                  }}
                  style={styles.cardBody}>
                  <Text
                    style={[
                      styles.title,
                      { color: theme.text },
                      item.is_completed && styles.titleDone,
                    ]}>
                    {item.title}
                  </Text>
                  {item.notes ? (
                    <Text
                      style={[styles.notes, { color: theme.textMuted }]}
                      numberOfLines={2}>
                      {item.notes}
                    </Text>
                  ) : null}

                  <View style={styles.metaRow}>
                    <View style={[styles.pill, { backgroundColor: cat.color + '20' }]}>
                      <Text style={[styles.pillText, { color: cat.color }]}>
                        {cat.label}
                      </Text>
                    </View>
                    <View style={[styles.pill, { backgroundColor: prio.color + '1A' }]}>
                      <Text style={[styles.pillText, { color: prio.color }]}>
                        {prio.label}
                      </Text>
                    </View>
                    <View style={[styles.pill, { backgroundColor: theme.inputBg }]}>
                      {item.reminder_enabled && item.reminder_time && !item.is_completed && (
                        <Bell size={11} color={accent} />
                      )}
                      <Text style={[styles.pillText, { color: theme.textMuted }]}>
                        {formatDueDate(item.due_date)}
                        {item.reminder_time ? ` · ${formatTime12h(item.reminder_time)}` : ''}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
      )}

      <ActivityFormModal
        visible={modalVisible}
        editingActivity={editingActivity}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  topActionRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  testBtnText: { fontSize: 13, fontWeight: '700' },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  filterText: { fontSize: 12, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { gap: 10, paddingBottom: 32 },
  emptyCard: {
    marginTop: 18,
    borderWidth: 1,
    borderRadius: 20,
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
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  checkBox: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  cardBody: { flex: 1, gap: 6 },
  title: { fontSize: 15, fontWeight: '700' },
  titleDone: { textDecorationLine: 'line-through', opacity: 0.6 },
  notes: { fontSize: 12, lineHeight: 17 },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pillText: { fontSize: 11, fontWeight: '700' },
});

