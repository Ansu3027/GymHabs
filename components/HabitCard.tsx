import * as Haptics from 'expo-haptics';
import {
  Bell,
  Check,
  Flame,
  Minus,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/Theme';
import type { HabitWithStats } from '@/lib/habits';
import { formatTime12h } from '@/lib/notifications';
import { useAppTheme } from '@/providers/ThemeProvider';
import { ACTIVITY_CATEGORY_LABELS, PRIORITY_LABELS } from '@/types/database';

interface HabitCardProps {
  item: HabitWithStats;
  onUpdateValue: (nextValue: number) => void;
  onPressEdit?: () => void;
  onAcceptProgression?: (nextTarget: number) => void;
  busy?: boolean;
}

export function HabitCard({
  item,
  onUpdateValue,
  onPressEdit,
  onAcceptProgression,
  busy = false,
}: HabitCardProps) {
  const { theme } = useAppTheme();

  const { habit, todayLog, currentStreak, completedThisWeek, progressionSuggestion } = item;
  const currentValue = Number(todayLog?.value_completed ?? 0);
  const target = Number(habit.current_target);
  const isCompleted = Boolean(todayLog?.completed);
  const accent = habit.color_hex || Palette.habit;

  const triggerHaptic = (style: 'light' | 'success') => {
    if (Platform.OS === 'web') return;
    if (style === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleBooleanToggle = () => {
    const next = isCompleted ? 0 : 1;
    triggerHaptic(next === 1 ? 'success' : 'light');
    onUpdateValue(next);
  };

  const numericStep =
    Number(habit.step_increment) > 0 && Number(habit.step_increment) <= target
      ? Number(habit.step_increment)
      : target >= 100
        ? 10
        : 1;

  const handleDecrement = () => {
    const next = Math.max(0, Number((currentValue - numericStep).toFixed(2)));
    triggerHaptic('light');
    onUpdateValue(next);
  };

  const handleIncrement = () => {
    const next = Number((currentValue + numericStep).toFixed(2));
    triggerHaptic(next >= target ? 'success' : 'light');
    onUpdateValue(next);
  };

  const handleCompleteNumeric = () => {
    const next = isCompleted ? 0 : target;
    triggerHaptic(next >= target ? 'success' : 'light');
    onUpdateValue(next);
  };

  const progressRatio =
    habit.tracking_type === 'numeric'
      ? Math.min(1, target > 0 ? currentValue / target : 0)
      : isCompleted
        ? 1
        : 0;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: isCompleted ? accent + '66' : theme.cardBorder,
          opacity: busy ? 0.7 : 1,
        },
      ]}>
      <View style={styles.topRow}>
        <Pressable
          onPress={onPressEdit}
          style={styles.infoArea}
          disabled={!onPressEdit}>
          <View style={styles.titleRow}>
            <View style={[styles.colorDot, { backgroundColor: accent }]} />
            <Text
              style={[
                styles.name,
                { color: theme.text },
                isCompleted && styles.nameCompleted,
              ]}
              numberOfLines={1}>
              {habit.name}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <View style={[styles.metaPill, { backgroundColor: Palette.streak + '1A' }]}>
              <Flame size={12} color={Palette.streak} />
              <Text style={[styles.metaPillText, { color: Palette.streak }]}>
                {currentStreak} {currentStreak === 1 ? 'día' : 'días'}
              </Text>
            </View>

            {(() => {
              const cat = ACTIVITY_CATEGORY_LABELS[habit.category ?? 'personal'];
              return (
                <View style={[styles.metaPill, { backgroundColor: cat.color + '1A' }]}>
                  <Text style={[styles.metaPillText, { color: cat.color }]}>
                    {cat.label}
                  </Text>
                </View>
              );
            })()}

            {(() => {
              const prio = PRIORITY_LABELS[habit.priority ?? 'important'];
              return (
                <View style={[styles.metaPill, { backgroundColor: prio.color + '1A' }]}>
                  <Text style={[styles.metaPillText, { color: prio.color }]}>
                    {prio.label}
                  </Text>
                </View>
              );
            })()}

            {habit.reminder_enabled && habit.reminder_time && (
              <View style={[styles.metaPill, { backgroundColor: accent + '1A' }]}>
                <Bell size={11} color={accent} />
                <Text style={[styles.metaPillText, { color: accent }]}>
                  {formatTime12h(habit.reminder_time)}
                </Text>
              </View>
            )}

            {habit.frequency_type === 'weekly' && (
              <View style={[styles.metaPill, { backgroundColor: theme.inputBg }]}>
                <Text style={[styles.metaPillText, { color: theme.textMuted }]}>
                  {completedThisWeek}/{habit.target_days_per_week} esta sem
                </Text>
              </View>
            )}

            {habit.tracking_type === 'numeric' && (
              <Text style={[styles.targetText, { color: theme.textMuted }]}>
                {currentValue} / {target} {habit.unit_label ?? ''}
              </Text>
            )}
          </View>
        </Pressable>

        {habit.tracking_type === 'boolean' ? (
          <Pressable
            onPress={handleBooleanToggle}
            disabled={busy}
            style={[
              styles.checkBtn,
              {
                backgroundColor: isCompleted ? accent : 'transparent',
                borderColor: isCompleted ? accent : theme.cardBorder,
              },
            ]}>
            {isCompleted && <Check size={20} color="#FFFFFF" strokeWidth={3} />}
          </Pressable>
        ) : (
          <View style={styles.numericControls}>
            <Pressable
              onPress={handleDecrement}
              disabled={busy || currentValue <= 0}
              style={[
                styles.stepBtn,
                { backgroundColor: theme.inputBg, borderColor: theme.cardBorder },
              ]}>
              <Minus size={16} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={handleIncrement}
              disabled={busy}
              style={[
                styles.stepBtn,
                { backgroundColor: accent + '22', borderColor: accent + '55' },
              ]}>
              <Plus size={16} color={accent} />
            </Pressable>
            <Pressable
              onPress={handleCompleteNumeric}
              disabled={busy}
              style={[
                styles.checkBtnSmall,
                {
                  backgroundColor: isCompleted ? accent : 'transparent',
                  borderColor: isCompleted ? accent : theme.cardBorder,
                },
              ]}>
              <Check
                size={16}
                color={isCompleted ? '#FFFFFF' : theme.textMuted}
                strokeWidth={3}
              />
            </Pressable>
          </View>
        )}
      </View>

      {habit.tracking_type === 'numeric' && (
        <View style={[styles.progressTrack, { backgroundColor: theme.inputBg }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: accent,
                width: `${Math.round(progressRatio * 100)}%`,
              },
            ]}
          />
        </View>
      )}

      {progressionSuggestion && onAcceptProgression && (
        <View
          style={[
            styles.progressionBanner,
            { backgroundColor: Palette.streak + '18', borderColor: Palette.streak + '44' },
          ]}>
          <View style={styles.progressionInfo}>
            <Sparkles size={15} color={Palette.streak} />
            <Text style={[styles.progressionText, { color: theme.text }]}>
              ¡Racha de {progressionSuggestion.streakDays} días! ¿Subir meta a{' '}
              <Text style={{ fontWeight: '800', color: Palette.streak }}>
                {progressionSuggestion.nextTarget} {habit.unit_label ?? ''}
              </Text>
              ?
            </Text>
          </View>
          <Pressable
            onPress={() => {
              triggerHaptic('success');
              onAcceptProgression(progressionSuggestion.nextTarget);
            }}
            style={[styles.upgradeBtn, { backgroundColor: Palette.streak }]}>
            <TrendingUp size={13} color="#0B0F19" />
            <Text style={styles.upgradeBtnText}>Subir</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoArea: {
    flex: 1,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 99,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    flex: 1,
  },
  nameCompleted: {
    opacity: 0.75,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  targetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  checkBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numericControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnSmall: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  progressionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  progressionInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressionText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  upgradeBtnText: {
    color: '#0B0F19',
    fontSize: 12,
    fontWeight: '800',
  },
});

