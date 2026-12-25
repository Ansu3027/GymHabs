import { useFocusEffect } from 'expo-router';
import { Award, Calendar, Dumbbell, Flame, TrendingUp } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  HabitHeatmap,
  SimpleBarChart,
  SimpleLineChart,
} from '@/components/StatsCharts';
import { WorkoutHistorySection } from '@/components/WorkoutHistorySection';
import { Palette } from '@/constants/Theme';
import {
  fetchGymAnalytics,
  fetchHabitAnalytics,
  type GymAnalytics,
  type HabitAnalytics,
} from '@/lib/stats';
import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';

type StatsTab = 'habits' | 'gym';
type StrengthMetric = 'estimated1RM' | 'maxWeight';

export default function StatsScreen() {
  const { theme } = useAppTheme();
  const { user, profile } = useAuth();
  const unit = profile?.weight_unit ?? 'kg';

  const [tab, setTab] = useState<StatsTab>('habits');
  const [habitStats, setHabitStats] = useState<HabitAnalytics | null>(null);
  const [gymStats, setGymStats] = useState<GymAnalytics | null>(null);
  const [selectedExId, setSelectedExId] = useState<string | null>(null);
  const [strengthMetric, setStrengthMetric] = useState<StrengthMetric>('estimated1RM');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      if (isRefresh) setRefreshing(true);
      try {
        const [hData, gData] = await Promise.all([
          fetchHabitAnalytics(user.id),
          fetchGymAnalytics(user.id),
        ]);
        setHabitStats(hData);
        setGymStats(gData);
        if (gData.exerciseSeries.length > 0) {
          setSelectedExId((prev) =>
            prev && gData.exerciseSeries.some((e) => e.exerciseId === prev)
              ? prev
              : gData.exerciseSeries[0].exerciseId
          );
        }
      } catch (err) {
        console.warn('[GymHabs] Error cargando estadísticas:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats])
  );

  const activeExerciseSeries = useMemo(() => {
    if (!gymStats || gymStats.exerciseSeries.length === 0) return null;
    return (
      gymStats.exerciseSeries.find((e) => e.exerciseId === selectedExId) ??
      gymStats.exerciseSeries[0]
    );
  }, [gymStats, selectedExId]);

  const volumeBarData = useMemo(() => {
    if (!gymStats) return [];
    return [...gymStats.recentSessions]
      .slice(0, 7)
      .reverse()
      .map((s) => ({ label: s.dateLabel, value: s.totalVolume }));
  }, [gymStats]);

  const strengthLineData = useMemo(() => {
    if (!activeExerciseSeries) return [];
    return activeExerciseSeries.points.map((p) => ({
      label: p.dateLabel,
      value:
        strengthMetric === 'estimated1RM' ? p.estimated1RM : p.maxWeight,
    }));
  }, [activeExerciseSeries, strengthMetric]);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View
        style={[
          styles.segmentWrap,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}>
        <Pressable
          onPress={() => setTab('habits')}
          style={[
            styles.segmentBtn,
            tab === 'habits' && { backgroundColor: Palette.habit },
          ]}>
          <Flame size={15} color={tab === 'habits' ? '#FFFFFF' : theme.textMuted} />
          <Text
            style={[
              styles.segmentText,
              { color: tab === 'habits' ? '#FFFFFF' : theme.textMuted },
            ]}>
            Hábitos
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('gym')}
          style={[
            styles.segmentBtn,
            tab === 'gym' && { backgroundColor: Palette.gym },
          ]}>
          <Dumbbell size={15} color={tab === 'gym' ? '#FFFFFF' : theme.textMuted} />
          <Text
            style={[
              styles.segmentText,
              { color: tab === 'gym' ? '#FFFFFF' : theme.textMuted },
            ]}>
            Gym y Fuerza
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={tab === 'habits' ? Palette.habit : Palette.gym} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadStats(true)}
              tintColor={tab === 'habits' ? Palette.habit : Palette.gym}
            />
          }>
          {tab === 'habits' && habitStats && (
            <>
              <View style={styles.kpiRow}>
                <View
                  style={[
                    styles.kpiCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                    Últimos 7d
                  </Text>
                  <Text style={[styles.kpiValue, { color: Palette.habit }]}>
                    {habitStats.consistency7d}%
                  </Text>
                </View>
                <View
                  style={[
                    styles.kpiCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                    Últimos 28d
                  </Text>
                  <Text style={[styles.kpiValue, { color: Palette.gym }]}>
                    {habitStats.consistency28d}%
                  </Text>
                </View>
                <View
                  style={[
                    styles.kpiCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                    Récord racha
                  </Text>
                  <Text style={[styles.kpiValue, { color: Palette.streak }]}>
                    {habitStats.bestEverStreak}d
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.cardHeader}>
                  <Calendar size={17} color={Palette.habit} />
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    Mapa de calor (últimos 28 días)
                  </Text>
                </View>
                <HabitHeatmap days={habitStats.heatmap} />
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.cardHeader}>
                  <Award size={17} color={Palette.streak} />
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    Consistencia por hábito (28 días)
                  </Text>
                </View>

                {habitStats.ranking.length === 0 ? (
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                    Crea y registra tus hábitos para ver tu ranking de consistencia aquí.
                  </Text>
                ) : (
                  <View style={styles.rankList}>
                    {habitStats.ranking.map((h) => (
                      <View key={h.id} style={styles.rankRow}>
                        <View style={styles.rankTop}>
                          <Text style={[styles.rankName, { color: theme.text }]}>
                            {h.name}
                          </Text>
                          <Text style={[styles.rankMeta, { color: theme.textMuted }]}>
                            {h.completions28d} días · 🔥 {h.currentStreak}d (máx {h.bestStreak}d)
                          </Text>
                        </View>
                        <View
                          style={[styles.rankTrack, { backgroundColor: theme.inputBg }]}>
                          <View
                            style={[
                              styles.rankFill,
                              {
                                backgroundColor: h.color || Palette.habit,
                                width: `${Math.min(100, Math.round((h.completions28d / 28) * 100))}%`,
                              },
                            ]}
                          />
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </>
          )}

          {tab === 'gym' && gymStats && (
            <>
              <View style={styles.kpiRow}>
                <View
                  style={[
                    styles.kpiCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                    Entrenos (30d)
                  </Text>
                  <Text style={[styles.kpiValue, { color: Palette.gym }]}>
                    {gymStats.sessions30d}
                  </Text>
                </View>
                <View
                  style={[
                    styles.kpiCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                    Series (30d)
                  </Text>
                  <Text style={[styles.kpiValue, { color: Palette.habit }]}>
                    {gymStats.totalSets30d}
                  </Text>
                </View>
                <View
                  style={[
                    styles.kpiCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>
                    Volumen ({unit})
                  </Text>
                  <Text style={[styles.kpiValue, { color: Palette.streak }]}>
                    {gymStats.totalVolume30d >= 1000
                      ? `${(gymStats.totalVolume30d / 1000).toFixed(1)}k`
                      : gymStats.totalVolume30d}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.cardHeader}>
                  <Dumbbell size={17} color={Palette.gym} />
                  <Text style={[styles.cardTitle, { color: theme.text }]}>
                    Volumen por sesión ({unit})
                  </Text>
                </View>
                {volumeBarData.length === 0 ? (
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                    Completa tu primer entreno para visualizar tu volumen por sesión.
                  </Text>
                ) : (
                  <SimpleBarChart data={volumeBarData} color={Palette.gym} />
                )}
              </View>

              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.cardHeaderBetween}>
                  <View style={styles.cardHeader}>
                    <TrendingUp size={17} color={Palette.streak} />
                    <Text style={[styles.cardTitle, { color: theme.text }]}>
                      Evolución de fuerza
                    </Text>
                  </View>
                  <View style={styles.metricToggle}>
                    <Pressable
                      onPress={() => setStrengthMetric('estimated1RM')}
                      style={[
                        styles.miniChip,
                        strengthMetric === 'estimated1RM' && {
                          backgroundColor: Palette.streak,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.miniChipText,
                          {
                            color:
                              strengthMetric === 'estimated1RM'
                                ? '#0B0F19'
                                : theme.textMuted,
                          },
                        ]}>
                        1RM
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setStrengthMetric('maxWeight')}
                      style={[
                        styles.miniChip,
                        strengthMetric === 'maxWeight' && {
                          backgroundColor: Palette.streak,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.miniChipText,
                          {
                            color:
                              strengthMetric === 'maxWeight'
                                ? '#0B0F19'
                                : theme.textMuted,
                          },
                        ]}>
                        Máx
                      </Text>
                    </Pressable>
                  </View>
                </View>

                {!activeExerciseSeries ? (
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                    Aquí aparecerá la curva de peso máximo y 1RM estimado de cada ejercicio
                    que registres.
                  </Text>
                ) : (
                  <>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.exPickerRow}>
                      {gymStats.exerciseSeries.map((series) => {
                        const active = series.exerciseId === activeExerciseSeries.exerciseId;
                        return (
                          <Pressable
                            key={series.exerciseId}
                            onPress={() => setSelectedExId(series.exerciseId)}
                            style={[
                              styles.exChip,
                              {
                                backgroundColor: active ? Palette.gym : theme.inputBg,
                                borderColor: active ? Palette.gym : theme.cardBorder,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.exChipText,
                                { color: active ? '#FFFFFF' : theme.textMuted },
                              ]}>
                              {series.nameEs}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <Text style={[styles.prText, { color: theme.textMuted }]}>
                      {activeExerciseSeries.nameEn} · PR Peso:{' '}
                      <Text style={{ color: theme.text, fontWeight: '800' }}>
                        {activeExerciseSeries.bestWeight} {unit}
                      </Text>{' '}
                      · PR 1RM:{' '}
                      <Text style={{ color: Palette.streak, fontWeight: '800' }}>
                        {activeExerciseSeries.best1RM} {unit}
                      </Text>
                    </Text>

                    <SimpleLineChart
                      data={strengthLineData}
                      color={Palette.streak}
                      unit={unit}
                    />
                  </>
                )}
              </View>

              <WorkoutHistorySection
                sessions={gymStats.recentSessions}
                unit={unit}
              />
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  segmentWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentText: { fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { gap: 14, paddingBottom: 36 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  kpiLabel: { fontSize: 11, fontWeight: '600' },
  kpiValue: { fontSize: 21, fontWeight: '800' },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  emptyText: { fontSize: 13, lineHeight: 19 },
  rankList: { gap: 12 },
  rankRow: { gap: 6 },
  rankTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  rankName: { fontSize: 14, fontWeight: '700', flex: 1 },
  rankMeta: { fontSize: 11, fontWeight: '600' },
  rankTrack: { height: 7, borderRadius: 999, overflow: 'hidden' },
  rankFill: { height: '100%', borderRadius: 999 },
  metricToggle: { flexDirection: 'row', gap: 4 },
  miniChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  miniChipText: { fontSize: 11, fontWeight: '800' },
  exPickerRow: { gap: 8 },
  exChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  exChipText: { fontSize: 12, fontWeight: '700' },
  prText: { fontSize: 12 },
  historyList: { gap: 2 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  historyTitle: { fontSize: 14, fontWeight: '700' },
  historySub: { fontSize: 12, marginTop: 2 },
  historyVol: { fontSize: 13, fontWeight: '800' },
});
