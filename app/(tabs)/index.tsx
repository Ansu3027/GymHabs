import { useFocusEffect, useRouter } from 'expo-router';
import {
  Bell,
  Check,
  ChefHat,
  Dumbbell,
  Flame,
  ListTodo,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { HabitCard } from '@/components/HabitCard';
import { SettingsModal } from '@/components/SettingsModal';
import { getDailyQuoteIndex, MOTIVATIONAL_QUOTES } from '@/constants/Motivation';
import { Palette } from '@/constants/Theme';
import { fetchActivities, toggleActivityComplete } from '@/lib/activities';
import {
  fetchRoutinesWithExercises,
  type RoutineWithExercises,
} from '@/lib/gym';
import {
  acceptHabitProgression,
  fetchHabitsWithStats,
  getLocalDateKey,
  type HabitWithStats,
  upsertHabitLog,
} from '@/lib/habits';
import { formatTime12h } from '@/lib/notifications';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import { type Activity, getIsoWeekday, type Habit, WEEKDAYS_ES } from '@/types/database';

export default function TodayScreen() {
  const { theme, accent } = useAppTheme();
  const router = useRouter();
  const { profile, user, signOut } = useAuth();

  const [habits, setHabits] = useState<HabitWithStats[]>([]);
  const [routines, setRoutines] = useState<RoutineWithExercises[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(() => getDailyQuoteIndex());

  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const todayIso = getIsoWeekday();
  const todayInfo = WEEKDAYS_ES.find((d) => d.id === todayIso);
  const greetingName = profile?.display_name || user?.email?.split('@')[0] || 'Atleta';
  const currentQuote = MOTIVATIONAL_QUOTES[quoteIdx % MOTIVATIONAL_QUOTES.length];

  const loadToday = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      try {
        const [habitsData, routinesData, activitiesData] = await Promise.all([
          fetchHabitsWithStats(user.id),
          fetchRoutinesWithExercises(user.id),
          fetchActivities(user.id),
        ]);
        setHabits(habitsData);
        setRoutines(routinesData);
        setActivities(activitiesData);
      } catch (err) {
        console.warn('[GymHabs] Error cargando resumen de hoy:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadToday();
    }, [loadToday])
  );

  const todayKey = getLocalDateKey();
  const todayActivities = useMemo(
    () => activities.filter((a) => a.due_date === todayKey && !a.is_completed),
    [activities, todayKey]
  );

  const handleToggleActivity = async (activity: Activity) => {
    setBusyId(activity.id);
    try {
      await toggleActivityComplete(activity);
      await loadToday();
    } finally {
      setBusyId(null);
    }
  };

  const dueToday = useMemo(() => habits.filter((h) => h.isDueToday), [habits]);
  const todayRoutines = useMemo(
    () => routines.filter((r) => (r.scheduled_days ?? []).includes(todayIso)),
    [routines, todayIso]
  );
  const completedCount = useMemo(
    () => dueToday.filter((h) => h.todayLog?.completed).length,
    [dueToday]
  );
  const bestActiveStreak = useMemo(
    () => habits.reduce((max, h) => Math.max(max, h.currentStreak), 0),
    [habits]
  );

  const handleUpdateHabit = async (habit: Habit, nextValue: number) => {
    if (!user) return;
    setBusyId(habit.id);
    try {
      await upsertHabitLog(user.id, habit, nextValue);
      await loadToday();
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptProgression = async (habit: Habit, nextTarget: number) => {
    setBusyId(habit.id);
    try {
      await acceptHabitProgression(habit, nextTarget);
      await loadToday();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadToday(true)}
          tintColor={accent}
        />
      }>
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            {todayInfo?.full ?? 'Hoy'}
          </Text>
          <Text style={[styles.heading, { color: theme.text }]}>
            Hola, {greetingName}
          </Text>
        </View>
        <View style={styles.topActions}>
          <Pressable
            onPress={() => setSettingsOpen(true)}
            style={[
              styles.iconActionBtn,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <Settings size={18} color={accent} />
          </Pressable>
          <Pressable
            onPress={signOut}
            style={[
              styles.iconActionBtn,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <LogOut size={18} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.quoteCard,
          { backgroundColor: accent + '16', borderColor: accent + '44' },
        ]}>
        <View style={styles.quoteTop}>
          <View style={[styles.quoteTag, { backgroundColor: accent + '26' }]}>
            <Sparkles size={12} color={accent} />
            <Text style={[styles.quoteTagText, { color: accent }]}>
              {currentQuote.tag}
            </Text>
          </View>
          <Pressable
            onPress={() => setQuoteIdx((i) => (i + 1) % MOTIVATIONAL_QUOTES.length)}
            hitSlop={10}>
            <RefreshCw size={15} color={accent} />
          </Pressable>
        </View>
        <Text style={[styles.quoteText, { color: theme.text }]}>
          “{currentQuote.text}”
        </Text>
      </View>

      {/* 1. Lista de tareas */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <ListTodo size={18} color={accent} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Actividades de hoy ({todayActivities.length})
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/activities')}
          style={[styles.linkBtn, { backgroundColor: accent + '1A' }]}>
          <Plus size={14} color={accent} />
          <Text style={[styles.linkBtnText, { color: accent }]}>Ver tareas</Text>
        </Pressable>
      </View>

      {todayActivities.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.helperText, { color: theme.textMuted }]}>
            Sin actividades pendientes para hoy. Agrega tareas con recordatorio en la
            pestaña Tareas.
          </Text>
        </View>
      ) : (
        <View style={styles.habitList}>
          {todayActivities.map((act) => (
            <View
              key={act.id}
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={styles.cardHeader}>
                <Pressable
                  onPress={() => handleToggleActivity(act)}
                  disabled={busyId === act.id}
                  style={[
                    styles.iconPill,
                    {
                      backgroundColor: 'transparent',
                      borderWidth: 2,
                      borderColor: accent,
                      width: 32,
                      height: 32,
                    },
                  ]}>
                  {act.is_completed && <Check size={16} color={accent} />}
                </Pressable>
                <View style={styles.cardHeaderText}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {act.title}
                  </Text>
                  {act.reminder_time && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                      <Bell size={11} color={accent} />
                      <Text style={[styles.cardSubtitle, { color: theme.textMuted, marginTop: 0 }]}>
                        Recordatorio {formatTime12h(act.reminder_time)}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* 2. Hábitos */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Flame size={18} color={Palette.habit} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Tus hábitos de hoy
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/habits')}
          style={[styles.linkBtn, { backgroundColor: Palette.habit + '1A' }]}>
          <Plus size={14} color={Palette.habit} />
          <Text style={[styles.linkBtnText, { color: Palette.habit }]}>Gestionar</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={Palette.habit} style={{ marginVertical: 20 }} />
      ) : dueToday.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.helperText, { color: theme.textMuted }]}>
            No tienes hábitos programados para hoy todavía. Toca "Gestionar" para crear uno
            o elegir entre nuestras sugerencias saludables.
          </Text>
        </View>
      ) : (
        <View style={styles.habitList}>
          {dueToday.map((item) => (
            <HabitCard
              key={item.habit.id}
              item={item}
              busy={busyId === item.habit.id}
              onUpdateValue={(val) => handleUpdateHabit(item.habit, val)}
              onAcceptProgression={(nextTarget) =>
                handleAcceptProgression(item.habit, nextTarget)
              }
            />
          ))}
        </View>
      )}

      {/* 3. Gym */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <Dumbbell size={18} color={accent} />
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Gym hoy ({todayInfo?.full})
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/(tabs)/gym')}
          style={[styles.linkBtn, { backgroundColor: accent + '1A' }]}>
          <Text style={[styles.linkBtnText, { color: accent }]}>Plantillas</Text>
        </Pressable>
      </View>

      {todayRoutines.length === 0 ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Día de descanso (sin plantilla asignada)
          </Text>
          <Text style={[styles.helperText, { color: theme.textMuted }]}>
            Puedes asignar plantillas a cada día de lunes a domingo en la pestaña Gym o
            empezar un entreno libre ahora mismo.
          </Text>
          <Pressable
            onPress={() => router.push('/workout')}
            style={[styles.startBtn, { backgroundColor: accent }]}>
            <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={styles.startBtnText}>Iniciar entreno libre</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.habitList}>
          {todayRoutines.map((routine) => (
            <View
              key={routine.id}
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={styles.cardHeader}>
                <View
                  style={[
                    styles.iconPill,
                    { backgroundColor: (routine.color_hex || accent) + '22' },
                  ]}>
                  <Dumbbell size={20} color={routine.color_hex || accent} />
                </View>
                <View style={styles.cardHeaderText}>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    {routine.name}
                  </Text>
                  <Text style={[styles.cardSubtitle, { color: theme.textMuted }]}>
                    {routine.exercises.length}{' '}
                    {routine.exercises.length === 1 ? 'ejercicio' : 'ejercicios'}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/workout', params: { routineId: routine.id } })
                  }
                  style={[
                    styles.playPill,
                    { backgroundColor: routine.color_hex || accent },
                  ]}>
                  <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
                  <Text style={styles.startBtnText}>Entrenar</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* 4. Contador de rachas y resumen al final */}
      <View style={styles.kpiRow}>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Hábitos hoy</Text>
          <Text style={[styles.kpiValue, { color: Palette.habit }]}>
            {completedCount}/{dueToday.length}
          </Text>
        </View>
        <View
          style={[
            styles.kpiCard,
            { backgroundColor: theme.card, borderColor: theme.cardBorder },
          ]}>
          <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Mejor racha</Text>
          <Text style={[styles.kpiValue, { color: Palette.streak }]}>
            {bestActiveStreak}d
          </Text>
        </View>
      </View>

      {/* 5. Cocina Saludable */}
      <Pressable
        onPress={() => router.push('/recipes' as never)}
        style={[
          styles.recipeBannerCard,
          { backgroundColor: theme.card, borderColor: Palette.habit + '55' },
        ]}>
        <View style={[styles.hubIconWrap, { backgroundColor: Palette.habit + '20' }]}>
          <ChefHat size={24} color={Palette.habit} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.hubTitle, { color: theme.text }]}>
            Cocina Saludable
          </Text>
          <Text style={[styles.hubSub, { color: theme.textMuted }]}>
            Recetas fáciles y saludables para subir o bajar peso · puntúa y comparte
          </Text>
        </View>
      </Pressable>

      <SettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, gap: 14, paddingBottom: 36 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  topActions: { flexDirection: 'row', gap: 8 },
  eyebrow: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heading: { fontSize: 26, fontWeight: '800', marginTop: 2 },
  iconActionBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 15,
    gap: 10,
  },
  quoteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quoteTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  quoteTagText: { fontSize: 11, fontWeight: '800' },
  quoteText: { fontSize: 14, lineHeight: 21, fontWeight: '600' },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  kpiLabel: { fontSize: 12, fontWeight: '600' },
  kpiValue: { fontSize: 24, fontWeight: '800' },
  recipeBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 15,
    gap: 12,
  },
  hubIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubTitle: { fontSize: 16, fontWeight: '800' },
  hubSub: { fontSize: 12, lineHeight: 17, marginTop: 2 },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconPill: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderText: { flex: 1 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSubtitle: { fontSize: 13, marginTop: 2 },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 4,
  },
  playPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  startBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  linkBtnText: { fontSize: 12, fontWeight: '700' },
  helperText: { fontSize: 13, lineHeight: 19 },
  habitList: { gap: 10 },
});
