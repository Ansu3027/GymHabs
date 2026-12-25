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
import type { ActivityInput } from '@/lib/activities';
import { getLocalDateKey } from '@/lib/habits';
import {
  buildReminderDate,
  parseTime12To24,
  splitTime24To12,
  type TimePeriod,
} from '@/lib/notifications';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  ACTIVITY_CATEGORY_LABELS,
  ACTIVITY_PRIORITY_LABELS,
  type Activity,
  type ActivityCategory,
  type ActivityPriority,
} from '@/types/database';

const CATEGORIES: ActivityCategory[] = ['personal', 'gym', 'health', 'work', 'study'];
const PRIORITIES: ActivityPriority[] = ['urgent', 'important', 'low'];
const TIME_PRESETS: { label: string; time12: string; period: TimePeriod }[] = [
  { label: '8:00 AM', time12: '8:00', period: 'AM' },
  { label: '12:00 PM', time12: '12:00', period: 'PM' },
  { label: '3:00 PM', time12: '3:00', period: 'PM' },
  { label: '6:00 PM', time12: '6:00', period: 'PM' },
  { label: '8:00 PM', time12: '8:00', period: 'PM' },
];

function getTomorrowDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getLocalDateKey(d);
}

interface ActivityFormModalProps {
  visible: boolean;
  editingActivity: Activity | null;
  onClose: () => void;
  onSave: (input: ActivityInput) => Promise<void>;
  onDelete?: (activity: Activity) => Promise<void>;
}

export function ActivityFormModal({
  visible,
  editingActivity,
  onClose,
  onSave,
  onDelete,
}: ActivityFormModalProps) {
  const { theme, accent } = useAppTheme();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('personal');
  const [priority, setPriority] = useState<ActivityPriority>('important');
  const [dueDate, setDueDate] = useState(getLocalDateKey());
  const [reminderTime, setReminderTime] = useState('6:00');
  const [reminderPeriod, setReminderPeriod] = useState<TimePeriod>('PM');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    if (editingActivity) {
      setTitle(editingActivity.title);
      setNotes(editingActivity.notes ?? '');
      setCategory(editingActivity.category);
      setPriority(editingActivity.priority);
      setDueDate(editingActivity.due_date);
      const split = splitTime24To12(editingActivity.reminder_time, '18:00');
      setReminderTime(split.time12);
      setReminderPeriod(split.period);
      setReminderEnabled(editingActivity.reminder_enabled);
    } else {
      setTitle('');
      setNotes('');
      setCategory('personal');
      setPriority('important');
      setDueDate(getLocalDateKey());
      setReminderTime('6:00');
      setReminderPeriod('PM');
      setReminderEnabled(true);
    }
  }, [visible, editingActivity]);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Escribe el título de la actividad o tarea.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
      setErrorMsg('Usa el formato de fecha AAAA-MM-DD (ej. 2026-12-24).');
      return;
    }
    const normalizedTime = reminderEnabled
      ? parseTime12To24(reminderTime, reminderPeriod)
      : null;

    if (reminderEnabled) {
      if (!normalizedTime) {
        setErrorMsg('Hora inválida. Escribe una hora entre 1:00 y 12:59 (ej. 6:30) y elige AM o PM.');
        return;
      }
      const target = buildReminderDate(dueDate.trim(), normalizedTime);
      if (!target) {
        setErrorMsg('Hora inválida. Escribe una hora entre 1:00 y 12:59 y elige AM o PM.');
        return;
      }
      if (target.getTime() <= Date.now() + 5000) {
        setErrorMsg(
          'La fecha y hora elegidas ya pasaron. Elige una hora futura (revisa si es AM o PM).'
        );
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        notes: notes.trim() || null,
        category,
        priority,
        due_date: dueDate.trim(),
        reminder_time: normalizedTime,
        reminder_enabled: reminderEnabled,
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar la actividad');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePress = () => {
    if (!editingActivity || !onDelete) return;
    Alert.alert(
      'Eliminar actividad',
      `¿Quieres eliminar "${editingActivity.title}" y cancelar su recordatorio?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await onDelete(editingActivity);
              onClose();
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  const todayKey = getLocalDateKey();
  const tomorrowKey = getTomorrowDateKey();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {editingActivity ? 'Editar actividad' : 'Nueva actividad'}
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
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Actividad o tarea
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ej. Comprar proteína, Pagar gym, Estudiar..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Notas (opcional)
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Detalles adicionales para el recordatorio"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Categoría</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => {
                const info = ACTIVITY_CATEGORY_LABELS[cat];
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? info.color : theme.card,
                        borderColor: active ? info.color : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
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
            <View style={styles.row}>
              {PRIORITIES.map((p) => {
                const info = ACTIVITY_PRIORITY_LABELS[p];
                const active = priority === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[
                      styles.priorityBtn,
                      {
                        backgroundColor: active ? info.color : theme.card,
                        borderColor: active ? info.color : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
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
            <Text style={[styles.label, { color: theme.textMuted }]}>Fecha</Text>
            <View style={styles.row}>
              <Pressable
                onPress={() => setDueDate(todayKey)}
                style={[
                  styles.quickDateBtn,
                  {
                    backgroundColor: dueDate === todayKey ? accent : theme.card,
                    borderColor: dueDate === todayKey ? accent : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    { color: dueDate === todayKey ? '#FFFFFF' : theme.text },
                  ]}>
                  Hoy
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setDueDate(tomorrowKey)}
                style={[
                  styles.quickDateBtn,
                  {
                    backgroundColor: dueDate === tomorrowKey ? accent : theme.card,
                    borderColor: dueDate === tomorrowKey ? accent : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    { color: dueDate === tomorrowKey ? '#FFFFFF' : theme.text },
                  ]}>
                  Mañana
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="AAAA-MM-DD"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View
            style={[
              styles.reminderCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <View style={styles.reminderHeader}>
              <View style={styles.reminderTitleRow}>
                {reminderEnabled ? (
                  <Bell size={18} color={accent} />
                ) : (
                  <BellOff size={18} color={theme.textMuted} />
                )}
                <View>
                  <Text style={[styles.reminderTitle, { color: theme.text }]}>
                    Notificación de recordatorio
                  </Text>
                  <Text style={[styles.reminderSub, { color: theme.textMuted }]}>
                    Te avisaremos en tu teléfono a la hora elegida
                  </Text>
                </View>
              </View>
              <Switch
                value={reminderEnabled}
                onValueChange={setReminderEnabled}
                trackColor={{ false: theme.cardBorder, true: accent }}
              />
            </View>

            {reminderEnabled && (
              <View style={styles.timeSection}>
                <View style={styles.chipWrap}>
                  {TIME_PRESETS.map((preset) => {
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
                          styles.timeChip,
                          {
                            backgroundColor: active ? accent : theme.inputBg,
                            borderColor: active ? accent : theme.cardBorder,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.chipText,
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
                    placeholder="ej. 6:30"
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
                            backgroundColor: active ? accent : theme.inputBg,
                            borderColor: active ? accent : theme.cardBorder,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.chipText,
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

          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: accent, opacity: saving ? 0.7 : 1 }]}>
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>
                {editingActivity ? 'Guardar cambios' : 'Programar actividad'}
              </Text>
            )}
          </Pressable>

          {editingActivity && onDelete && (
            <Pressable
              onPress={handleDeletePress}
              disabled={saving}
              style={[styles.deleteBtn, { borderColor: Palette.danger + '55' }]}>
              <Trash2 size={16} color={Palette.danger} />
              <Text style={[styles.deleteBtnText, { color: Palette.danger }]}>
                Eliminar actividad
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
  body: { padding: 20, gap: 16, paddingBottom: 140 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  row: { flexDirection: 'row', gap: 8 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  priorityBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  quickDateBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  reminderCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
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
  timeSection: { gap: 10 },
  timeInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  periodBtn: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChip: {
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
    marginTop: 4,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 13,
  },
  deleteBtnText: { fontSize: 14, fontWeight: '700' },
});
