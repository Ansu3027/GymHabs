import { Bell, BellOff, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette } from '@/constants/Theme';
import type { HabitInput } from '@/lib/habits';
import {
  parseTime12To24,
  splitTime24To12,
  type TimePeriod,
} from '@/lib/notifications';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  ACTIVITY_CATEGORY_LABELS,
  type ActivityCategory,
  type FrequencyType,
  type Habit,
  PRIORITY_LABELS,
  type PriorityLevel,
  type TrackingType,
  WEEKDAYS_ES,
} from '@/types/database';

const HABIT_CATEGORIES: ActivityCategory[] = ['personal', 'gym', 'health', 'work', 'study'];
const HABIT_PRIORITIES: PriorityLevel[] = ['urgent', 'important', 'low'];
const REMINDER_PRESETS: { label: string; time12: string; period: TimePeriod }[] = [
  { label: '7:00 AM', time12: '7:00', period: 'AM' },
  { label: '9:00 AM', time12: '9:00', period: 'AM' },
  { label: '1:00 PM', time12: '1:00', period: 'PM' },
  { label: '6:00 PM', time12: '6:00', period: 'PM' },
  { label: '9:00 PM', time12: '9:00', period: 'PM' },
];

const HABIT_COLORS = [
  '#22C55E', // Emerald
  '#3B82F6', // Blue
  '#F59E0B', // Amber
  '#A855F7', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
];

interface HabitFormModalProps {
  visible: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (input: HabitInput) => Promise<void>;
  onArchive?: (habitId: string) => Promise<void>;
}

export function HabitFormModal({
  visible,
  editingHabit,
  onClose,
  onSave,
  onArchive,
}: HabitFormModalProps) {
  const { theme } = useAppTheme();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequencyType, setFrequencyType] = useState<FrequencyType>('daily');
  const [scheduledDays, setScheduledDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);
  const [trackingType, setTrackingType] = useState<TrackingType>('boolean');
  const [currentTarget, setCurrentTarget] = useState('10');
  const [unitLabel, setUnitLabel] = useState('min');
  const [stepIncrement, setStepIncrement] = useState('2');
  const [progressionStreakDays, setProgressionStreakDays] = useState('7');
  const [colorHex, setColorHex] = useState(HABIT_COLORS[0]);
  const [category, setCategory] = useState<ActivityCategory>('personal');
  const [priority, setPriority] = useState<PriorityLevel>('important');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('8:00');
  const [reminderPeriod, setReminderPeriod] = useState<TimePeriod>('AM');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description ?? '');
      setFrequencyType(editingHabit.frequency_type);
      setScheduledDays(
        editingHabit.scheduled_days?.length
          ? editingHabit.scheduled_days
          : [1, 2, 3, 4, 5, 6, 7]
      );
      setTrackingType(editingHabit.tracking_type);
      setCurrentTarget(String(editingHabit.current_target));
      setUnitLabel(editingHabit.unit_label ?? '');
      setStepIncrement(String(editingHabit.step_increment));
      setProgressionStreakDays(String(editingHabit.progression_streak_days));
      setColorHex(editingHabit.color_hex || HABIT_COLORS[0]);
      setCategory(editingHabit.category ?? 'personal');
      setPriority(editingHabit.priority ?? 'important');
      setReminderEnabled(Boolean(editingHabit.reminder_enabled));
      const split = splitTime24To12(editingHabit.reminder_time, '08:00');
      setReminderTime(split.time12);
      setReminderPeriod(split.period);
    } else {
      setName('');
      setDescription('');
      setFrequencyType('daily');
      setScheduledDays([1, 2, 3, 4, 5, 6, 7]);
      setTrackingType('boolean');
      setCurrentTarget('10');
      setUnitLabel('min');
      setStepIncrement('2');
      setProgressionStreakDays('7');
      setColorHex(HABIT_COLORS[0]);
      setCategory('personal');
      setPriority('important');
      setReminderEnabled(false);
      setReminderTime('8:00');
      setReminderPeriod('AM');
    }
  }, [visible, editingHabit]);

  const toggleDay = (dayId: number) => {
    setScheduledDays((prev) => {
      if (prev.includes(dayId)) {
        if (prev.length === 1) return prev; // Keep at least 1 day
        return prev.filter((d) => d !== dayId);
      }
      return [...prev, dayId].sort((a, b) => a - b);
    });
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Escribe un nombre para el hábito.');
      return;
    }

    const parsedTarget =
      trackingType === 'boolean' ? 1 : Number(currentTarget.replace(',', '.'));
    const parsedStep =
      trackingType === 'boolean' ? 0 : Number(stepIncrement.replace(',', '.') || '0');
    const parsedStreak = Number(progressionStreakDays || '7');

    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setErrorMsg('La meta debe ser un número mayor a 0.');
      return;
    }
    if (!Number.isFinite(parsedStep) || parsedStep < 0) {
      setErrorMsg('El incremento debe ser 0 o mayor.');
      return;
    }
    if (!Number.isFinite(parsedStreak) || parsedStreak < 3 || parsedStreak > 60) {
      setErrorMsg('Los días de racha para progresar deben estar entre 3 y 60.');
      return;
    }
    const normalizedReminderTime = reminderEnabled
      ? parseTime12To24(reminderTime, reminderPeriod)
      : null;

    if (reminderEnabled && !normalizedReminderTime) {
      setErrorMsg('Hora inválida. Escribe una hora entre 1:00 y 12:59 (ej. 8:30) y elige AM o PM.');
      return;
    }

    const days = frequencyType === 'daily' ? [1, 2, 3, 4, 5, 6, 7] : scheduledDays;

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        description: description.trim() || null,
        frequency_type: frequencyType,
        target_days_per_week: days.length,
        scheduled_days: days,
        tracking_type: trackingType,
        current_target: parsedTarget,
        step_increment: parsedStep,
        progression_streak_days: Math.round(parsedStreak),
        unit_label: trackingType === 'numeric' ? unitLabel.trim() || null : null,
        color_hex: colorHex,
        category,
        priority,
        reminder_enabled: reminderEnabled,
        reminder_time: normalizedReminderTime,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar el hábito');
    } finally {
      setSaving(false);
    }
  };

  const handleArchivePress = () => {
    if (!editingHabit || !onArchive) return;
    Alert.alert(
      'Archivar hábito',
      `¿Quieres archivar "${editingHabit.name}"? Tu historial previo se conservará.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Archivar',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await onArchive(editingHabit.id);
              onClose();
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {editingHabit ? 'Editar hábito' : 'Nuevo hábito'}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.textMuted} />
          </Pressable>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nombre del hábito</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ej. Leer, Tomar agua, Meditar..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Descripción (opcional)
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Ej. Antes de dormir sin pantallas"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Frecuencia</Text>
            <View style={styles.segmentRow}>
              <Pressable
                onPress={() => setFrequencyType('daily')}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: frequencyType === 'daily' ? colorHex : theme.card,
                    borderColor: frequencyType === 'daily' ? colorHex : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    { color: frequencyType === 'daily' ? '#FFFFFF' : theme.text },
                  ]}>
                  Todos los días
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setFrequencyType('weekly')}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: frequencyType === 'weekly' ? colorHex : theme.card,
                    borderColor: frequencyType === 'weekly' ? colorHex : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    { color: frequencyType === 'weekly' ? '#FFFFFF' : theme.text },
                  ]}>
                  Días específicos
                </Text>
              </Pressable>
            </View>

            {frequencyType === 'weekly' && (
              <View style={styles.daysRow}>
                {WEEKDAYS_ES.map((day) => {
                  const selected = scheduledDays.includes(day.id);
                  return (
                    <Pressable
                      key={day.id}
                      onPress={() => toggleDay(day.id)}
                      style={[
                        styles.dayChip,
                        {
                          backgroundColor: selected ? colorHex : theme.card,
                          borderColor: selected ? colorHex : theme.cardBorder,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.dayChipText,
                          { color: selected ? '#FFFFFF' : theme.textMuted },
                        ]}>
                        {day.short}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Tipo de seguimiento</Text>
            <View style={styles.segmentRow}>
              <Pressable
                onPress={() => setTrackingType('boolean')}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: trackingType === 'boolean' ? colorHex : theme.card,
                    borderColor: trackingType === 'boolean' ? colorHex : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    { color: trackingType === 'boolean' ? '#FFFFFF' : theme.text },
                  ]}>
                  Simple (Sí / No)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTrackingType('numeric')}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: trackingType === 'numeric' ? colorHex : theme.card,
                    borderColor: trackingType === 'numeric' ? colorHex : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.segmentText,
                    { color: trackingType === 'numeric' ? '#FFFFFF' : theme.text },
                  ]}>
                  Numérico / Progresivo
                </Text>
              </Pressable>
            </View>
          </View>

          {trackingType === 'numeric' && (
            <View
              style={[
                styles.progressiveBox,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>Meta actual</Text>
                  <TextInput
                    value={currentTarget}
                    onChangeText={setCurrentTarget}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>Unidad</Text>
                  <TextInput
                    value={unitLabel}
                    onChangeText={setUnitLabel}
                    placeholder="min, págs, L..."
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>
                    Subida sugerida (+)
                  </Text>
                  <TextInput
                    value={stepIncrement}
                    onChangeText={setStepIncrement}
                    keyboardType="decimal-pad"
                    placeholder="0 = desactivado"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                </View>
                <View style={styles.col}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>
                    Cada X días de racha
                  </Text>
                  <TextInput
                    value={progressionStreakDays}
                    onChangeText={setProgressionStreakDays}
                    keyboardType="number-pad"
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          )}

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Categoría</Text>
            <View style={styles.categoryWrap}>
              {HABIT_CATEGORIES.map((cat) => {
                const info = ACTIVITY_CATEGORY_LABELS[cat];
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: active ? info.color : theme.card,
                        borderColor: active ? info.color : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {info.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Relevancia / Prioridad
            </Text>
            <View style={styles.segmentRow}>
              {HABIT_PRIORITIES.map((p) => {
                const info = PRIORITY_LABELS[p];
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[
                      styles.segmentBtn,
                      {
                        backgroundColor: active ? info.color : theme.card,
                        borderColor: active ? info.color : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? '#FFFFFF' : theme.text },
                      ]}>
                      {info.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.progressiveBox,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <View style={styles.reminderHeader}>
              <View style={styles.reminderTitleRow}>
                {reminderEnabled ? (
                  <Bell size={18} color={colorHex} />
                ) : (
                  <BellOff size={18} color={theme.textMuted} />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={[styles.reminderTitle, { color: theme.text }]}>
                    Notificación de recordatorio
                  </Text>
                  <Text style={[styles.reminderSub, { color: theme.textMuted }]}>
                    Aviso por día y hora con título, descripción y prioridad
                  </Text>
                </View>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: theme.cardBorder, true: colorHex }}
              />
            </View>

            {reminderEnabled && (
              <View style={{ gap: 10 }}>
                <View style={styles.timePresetRow}>
                  {REMINDER_PRESETS.map((preset) => {
                    const active =
                      reminderTime === preset.time12 && reminderPeriod === preset.period;
                    return (
                      <Pressable
                        key={preset.label}
                        onPress={() => {
                          setReminderTime(preset.time12);
                          setReminderPeriod(preset.period);
                        }}
                        style={[
                          styles.timePresetChip,
                          {
                            backgroundColor: active ? colorHex : theme.inputBg,
                            borderColor: active ? colorHex : theme.cardBorder,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.segmentText,
                            { color: active ? '#FFFFFF' : theme.text },
                          ]}>
                          {preset.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <View style={styles.timeInputRow}>
                  <TextInput
                    value={reminderTime}
                    onChangeText={setReminderTime}
                    onFocus={() => {
                      setTimeout(() => {
                        scrollRef.current?.scrollToEnd({ animated: true });
                      }, 180);
                    }}
                    placeholder="ej. 8:30"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: theme.inputBg,
                        color: theme.text,
                        borderColor: theme.cardBorder,
                      },
                    ]}
                  />
                  {(['AM', 'PM'] as const).map((p) => {
                    const active = reminderPeriod === p;
                    return (
                      <Pressable
                        key={p}
                        onPress={() => setReminderPeriod(p)}
                        style={[
                          styles.periodBtn,
                          {
                            backgroundColor: active ? colorHex : theme.inputBg,
                            borderColor: active ? colorHex : theme.cardBorder,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.segmentText,
                            { color: active ? '#FFFFFF' : theme.text },
                          ]}>
                          {p}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Color</Text>
            <View style={styles.colorRow}>
              {HABIT_COLORS.map((hex) => (
                <Pressable
                  key={hex}
                  onPress={() => setColorHex(hex)}
                  style={[
                    styles.colorCircle,
                    { backgroundColor: hex },
                    colorHex === hex && styles.colorCircleActive,
                  ]}
                />
              ))}
            </View>
          </View>

          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: colorHex, opacity: saving ? 0.7 : 1 }]}>
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>
                {editingHabit ? 'Guardar cambios' : 'Crear hábito'}
              </Text>
            )}
          </Pressable>

          {editingHabit && onArchive && (
            <Pressable
              onPress={handleArchivePress}
              disabled={saving}
              style={[styles.archiveBtn, { borderColor: Palette.danger + '55' }]}>
              <Trash2 size={16} color={Palette.danger} />
              <Text style={[styles.archiveBtnText, { color: Palette.danger }]}>
                Archivar hábito
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
  body: { padding: 20, gap: 18, paddingBottom: 140 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  segmentRow: { flexDirection: 'row', gap: 10 },
  categoryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  segmentBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13, fontWeight: '700' },
  daysRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dayChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  dayChipText: { fontSize: 12, fontWeight: '700' },
  progressiveBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 6 },
  colorRow: { flexDirection: 'row', gap: 12 },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: 999,
  },
  colorCircleActive: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reminderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  reminderTitle: { fontSize: 14, fontWeight: '800' },
  reminderSub: { fontSize: 11, marginTop: 2 },
  timePresetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  timeInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  periodBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePresetChip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  errorText: { color: Palette.danger, fontSize: 13, fontWeight: '600' },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  archiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
  },
  archiveBtnText: { fontSize: 14, fontWeight: '700' },
});

