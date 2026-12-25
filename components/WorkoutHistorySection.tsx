import { Clock, Dumbbell, Trophy, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Palette } from '@/constants/Theme';
import { formatSecondsToMinSec } from '@/lib/activeWorkoutStorage';
import type { SessionExerciseSummary, SessionSummary } from '@/lib/stats';
import { useAppTheme } from '@/providers/ThemeProvider';
import type { WeightUnit } from '@/types/database';

interface WorkoutHistorySectionProps {
  sessions: SessionSummary[];
  unit: WeightUnit;
}

function formatDurationHm(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatBestSet(ex: SessionExerciseSummary, unit: WeightUnit): string {
  if (ex.bestSetWeight > 0) {
    return `${ex.bestSetWeight} ${unit} × ${ex.bestSetReps}`;
  }
  if (ex.bestSetReps > 0 && ex.bestSetDurationSec) {
    return `${ex.bestSetReps} reps · ${formatSecondsToMinSec(ex.bestSetDurationSec)}`;
  }
  if (ex.bestSetDurationSec) {
    return formatSecondsToMinSec(ex.bestSetDurationSec);
  }
  return `${ex.bestSetReps} reps`;
}

export function WorkoutHistorySection({
  sessions,
  unit,
}: WorkoutHistorySectionProps) {
  const { theme, accent } = useAppTheme();
  const [selectedSession, setSelectedSession] = useState<SessionSummary | null>(null);

  const groupedByMonth = useMemo(() => {
    const groups: {
      monthKey: string;
      monthLabel: string;
      items: SessionSummary[];
    }[] = [];
    const map = new Map<string, (typeof groups)[number]>();

    for (const s of sessions) {
      let group = map.get(s.monthKey);
      if (!group) {
        group = { monthKey: s.monthKey, monthLabel: s.monthLabel, items: [] };
        map.set(s.monthKey, group);
        groups.push(group);
      }
      group.items.push(s);
    }
    return groups;
  }, [sessions]);

  if (sessions.length === 0) {
    return (
      <View
        style={[
          styles.emptyCard,
          { backgroundColor: theme.card, borderColor: theme.cardBorder },
        ]}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Historial</Text>
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          Aún no has registrado entrenamientos. Cuando finalices tu primera rutina,
          aparecerá aquí agrupada por mes con tus mejores series y PRs.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <Text style={[styles.mainHeading, { color: theme.text }]}>Historial</Text>

      {groupedByMonth.map((group) => (
        <View key={group.monthKey} style={styles.monthGroup}>
          <View style={styles.monthHeader}>
            <Text style={[styles.monthTitle, { color: theme.text }]}>
              {group.monthLabel}
            </Text>
            <Text style={[styles.monthCount, { color: theme.textMuted }]}>
              {group.items.length}{' '}
              {group.items.length === 1 ? 'entrenamiento' : 'entrenamientos'}
            </Text>
          </View>

          {group.items.map((sess) => (
            <Pressable
              key={sess.id}
              onPress={() => setSelectedSession(sess)}
              style={({ pressed }) => [
                styles.sessionCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.cardBorder,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <Text style={[styles.sessionTitle, { color: theme.text }]}>
                {sess.title}
              </Text>
              <Text style={[styles.sessionDate, { color: theme.textMuted }]}>
                {sess.fullDateLabel}
              </Text>

              {sess.exercises.length > 0 && (
                <View style={styles.tableWrap}>
                  <View style={styles.tableHeader}>
                    <Text style={[styles.tableHeaderText, { color: theme.text }]}>
                      Series
                    </Text>
                    <Text style={[styles.tableHeaderText, { color: theme.text }]}>
                      Mejor serie
                    </Text>
                  </View>

                  {sess.exercises.map((ex) => (
                    <View key={ex.exerciseId} style={styles.exRow}>
                      <Text
                        style={[styles.exLeftText, { color: theme.textMuted }]}
                        numberOfLines={1}>
                        {ex.setsCount} × {ex.nameEs}
                      </Text>
                      <Text style={[styles.exRightText, { color: theme.textMuted }]}>
                        {formatBestSet(ex, unit)}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              <View
                style={[styles.footerRow, { borderTopColor: theme.cardBorder }]}>
                <View style={styles.footerItem}>
                  <Clock size={14} color={theme.textMuted} />
                  <Text style={[styles.footerText, { color: theme.text }]}>
                    {formatDurationHm(sess.durationMin)}
                  </Text>
                </View>
                <View style={styles.footerItem}>
                  <Dumbbell size={14} color={theme.textMuted} />
                  <Text style={[styles.footerText, { color: theme.text }]}>
                    {sess.totalVolume} {unit}
                  </Text>
                </View>
                <View style={styles.footerItem}>
                  <Trophy
                    size={14}
                    color={sess.prCount > 0 ? Palette.streak : theme.textMuted}
                  />
                  <Text
                    style={[
                      styles.footerText,
                      {
                        color: sess.prCount > 0 ? Palette.streak : theme.textMuted,
                      },
                    ]}>
                    {sess.prCount} {sess.prCount === 1 ? 'PR' : 'PRs'}
                  </Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      ))}

      {/* Modal de Detalle del Entrenamiento */}
      <Modal
        visible={Boolean(selectedSession)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedSession(null)}>
        {selectedSession && (
          <View style={[styles.modalContainer, { backgroundColor: theme.bg }]}>
            <View
              style={[styles.modalHeader, { borderBottomColor: theme.cardBorder }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {selectedSession.title}
                </Text>
                <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                  {selectedSession.fullDateLabel}
                </Text>
              </View>
              <Pressable
                onPress={() => setSelectedSession(null)}
                style={{ padding: 6 }}>
                <X size={22} color={theme.textMuted} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.detailBody}>
              <View style={styles.detailKpiRow}>
                <View
                  style={[
                    styles.detailKpi,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Clock size={15} color={accent} />
                  <Text style={[styles.detailKpiVal, { color: theme.text }]}>
                    {formatDurationHm(selectedSession.durationMin)}
                  </Text>
                  <Text style={[styles.detailKpiLbl, { color: theme.textMuted }]}>
                    Duración
                  </Text>
                </View>
                <View
                  style={[
                    styles.detailKpi,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Dumbbell size={15} color={Palette.habit} />
                  <Text style={[styles.detailKpiVal, { color: theme.text }]}>
                    {selectedSession.totalVolume} {unit}
                  </Text>
                  <Text style={[styles.detailKpiLbl, { color: theme.textMuted }]}>
                    Volumen
                  </Text>
                </View>
                <View
                  style={[
                    styles.detailKpi,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Trophy size={15} color={Palette.streak} />
                  <Text style={[styles.detailKpiVal, { color: Palette.streak }]}>
                    {selectedSession.prCount}
                  </Text>
                  <Text style={[styles.detailKpiLbl, { color: theme.textMuted }]}>
                    PRs
                  </Text>
                </View>
              </View>

              {selectedSession.exercises.map((ex) => (
                <View
                  key={ex.exerciseId}
                  style={[
                    styles.detailExCard,
                    { backgroundColor: theme.card, borderColor: theme.cardBorder },
                  ]}>
                  <Text style={[styles.detailExTitle, { color: theme.text }]}>
                    {ex.nameEs}
                  </Text>
                  {ex.nameEn ? (
                    <Text style={[styles.detailExSub, { color: theme.textMuted }]}>
                      {ex.nameEn}
                    </Text>
                  ) : null}

                  <View style={styles.setColHeader}>
                    <Text style={[styles.setColText, { width: 28, color: theme.textMuted }]}>
                      #
                    </Text>
                    <Text style={[styles.setColText, { flex: 1, color: theme.textMuted }]}>
                      Peso × Reps
                    </Text>
                    <Text style={[styles.setColText, { width: 64, textAlign: 'right', color: theme.textMuted }]}>
                      1RM est.
                    </Text>
                  </View>

                  {ex.sets.map((st) => (
                    <View
                      key={st.setNumber}
                      style={[
                        styles.detailSetRow,
                        { backgroundColor: theme.inputBg },
                      ]}>
                      <Text style={[styles.detailSetNum, { color: theme.textMuted }]}>
                        {st.setNumber}
                      </Text>
                      <View style={styles.detailSetMain}>
                        <Text style={[styles.detailSetVal, { color: theme.text }]}>
                          {st.weight > 0
                            ? `${st.weight} ${unit} × ${st.reps}`
                            : `${st.reps} reps`}
                          {st.durationSeconds
                            ? ` · ${formatSecondsToMinSec(st.durationSeconds)}`
                            : ''}
                        </Text>
                        {st.isPR && (
                          <View
                            style={[
                              styles.prPill,
                              { backgroundColor: Palette.streak + '26' },
                            ]}>
                            <Trophy size={10} color={Palette.streak} />
                            <Text style={[styles.prPillText, { color: Palette.streak }]}>
                              PR
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.detailSet1RM, { color: theme.textMuted }]}>
                        {st.estimated1RM > 0 ? `${st.estimated1RM} ${unit}` : '—'}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  mainHeading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  emptyText: { fontSize: 13, lineHeight: 19 },
  monthGroup: { gap: 10 },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  monthTitle: { fontSize: 18, fontWeight: '800' },
  monthCount: { fontSize: 12, fontWeight: '600' },
  sessionCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 15,
    gap: 6,
  },
  sessionTitle: { fontSize: 17, fontWeight: '800' },
  sessionDate: { fontSize: 12, fontWeight: '500', marginBottom: 4 },
  tableWrap: { gap: 5, marginTop: 2 },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  tableHeaderText: { fontSize: 12, fontWeight: '800' },
  exRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  exLeftText: { flex: 1, fontSize: 13, fontWeight: '500' },
  exRightText: { fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerText: { fontSize: 13, fontWeight: '700' },
  modalContainer: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  modalTitle: { fontSize: 19, fontWeight: '800' },
  modalSub: { fontSize: 12, marginTop: 2 },
  detailBody: { padding: 16, gap: 14, paddingBottom: 44 },
  detailKpiRow: { flexDirection: 'row', gap: 10 },
  detailKpi: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 4,
  },
  detailKpiVal: { fontSize: 15, fontWeight: '800' },
  detailKpiLbl: { fontSize: 11, fontWeight: '600' },
  detailExCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 8,
  },
  detailExTitle: { fontSize: 16, fontWeight: '800' },
  detailExSub: { fontSize: 12, marginTop: -4 },
  setColHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 2,
  },
  setColText: { fontSize: 11, fontWeight: '700' },
  detailSetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 8,
  },
  detailSetNum: { width: 22, fontSize: 12, fontWeight: '800' },
  detailSetMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailSetVal: { fontSize: 14, fontWeight: '700' },
  prPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  prPillText: { fontSize: 10, fontWeight: '800' },
  detailSet1RM: {
    width: 64,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '600',
  },
});

