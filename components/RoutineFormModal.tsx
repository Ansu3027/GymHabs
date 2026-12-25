import { ArrowDown, ArrowUp, Eye, Plus, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ExerciseMediaModal } from '@/components/ExerciseMediaModal';
import { ExercisePickerModal } from '@/components/ExercisePickerModal';
import { Palette } from '@/constants/Theme';
import type {
  RoutineExerciseDraft,
  RoutineInput,
  RoutineWithExercises,
} from '@/lib/gym';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  type Exercise,
  WEEKDAYS_ES,
} from '@/types/database';

const ROUTINE_COLORS = [
  '#3B82F6',
  '#22C55E',
  '#F59E0B',
  '#A855F7',
  '#EF4444',
  '#06B6D4',
];

interface RoutineFormModalProps {
  visible: boolean;
  editingRoutine: RoutineWithExercises | null;
  allExercises: Exercise[];
  defaultRestSec?: number;
  onClose: () => void;
  onSave: (input: RoutineInput, editingId?: string | null) => Promise<void>;
  onArchive?: (routineId: string) => Promise<void>;
}

export function RoutineFormModal({
  visible,
  editingRoutine,
  allExercises,
  defaultRestSec = 90,
  onClose,
  onSave,
  onArchive,
}: RoutineFormModalProps) {
  const { theme } = useAppTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledDays, setScheduledDays] = useState<number[]>([]);
  const [colorHex, setColorHex] = useState(ROUTINE_COLORS[0]);
  const [draftExercises, setDraftExercises] = useState<RoutineExerciseDraft[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setShowPicker(false);
    setPreviewExercise(null);
    if (editingRoutine) {
      setName(editingRoutine.name);
      setDescription(editingRoutine.description ?? '');
      setScheduledDays(editingRoutine.scheduled_days ?? []);
      setColorHex(editingRoutine.color_hex || ROUTINE_COLORS[0]);
      setDraftExercises(
        editingRoutine.exercises.map((rx) => ({
          exercise_id: rx.exercise_id,
          exercise: rx.exercise,
          target_sets: rx.target_sets,
          rep_min: rx.rep_min,
          rep_max: rx.rep_max,
          rest_seconds: rx.rest_seconds,
          notes: rx.notes,
        }))
      );
    } else {
      setName('');
      setDescription('');
      setScheduledDays([]);
      setColorHex(ROUTINE_COLORS[0]);
      setDraftExercises([]);
    }
  }, [visible, editingRoutine]);

  const toggleDay = (dayId: number) => {
    setScheduledDays((prev) =>
      prev.includes(dayId)
        ? prev.filter((d) => d !== dayId)
        : [...prev, dayId].sort((a, b) => a - b)
    );
  };

  const addExerciseToDraft = (ex: Exercise) => {
    setDraftExercises((prev) => [
      ...prev,
      {
        exercise_id: ex.id,
        exercise: ex,
        target_sets: 3,
        rep_min: 8,
        rep_max: 12,
        rest_seconds: defaultRestSec,
      },
    ]);
  };

  const updateDraftField = (
    idx: number,
    field: 'target_sets' | 'rep_min' | 'rep_max' | 'rest_seconds',
    value: string
  ) => {
    const parsed = Math.max(1, parseInt(value || '0', 10) || 1);
    setDraftExercises((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: parsed } : item))
    );
  };

  const moveDraft = (idx: number, direction: -1 | 1) => {
    setDraftExercises((prev) => {
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeDraft = (idx: number) => {
    setDraftExercises((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Escribe un nombre para la plantilla (ej. Piernas, Brazos Mixta).');
      return;
    }

    const normalizedExercises = draftExercises.map((d) => ({
      ...d,
      rep_max: Math.max(d.rep_min, d.rep_max),
    }));

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          description: description.trim() || null,
          scheduled_days: scheduledDays,
          color_hex: colorHex,
          exercises: normalizedExercises,
        },
        editingRoutine?.id ?? null
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar la plantilla');
    } finally {
      setSaving(false);
    }
  };

  const handleArchivePress = () => {
    if (!editingRoutine || !onArchive) return;
    Alert.alert(
      'Archivar plantilla',
      `¿Quieres archivar "${editingRoutine.name}"? Tus entrenamientos previos se mantendrán en el historial.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Archivar',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await onArchive(editingRoutine.id);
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
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {editingRoutine ? 'Editar plantilla' : 'Nueva plantilla de rutina'}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nombre</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ej. Piernas, Brazos Mixta, Push..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Asignar a días de la semana (Lun–Dom)
            </Text>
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
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Color</Text>
            <View style={styles.colorRow}>
              {ROUTINE_COLORS.map((hex) => (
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

          <View style={styles.field}>
            <View style={styles.exHeaderRow}>
              <Text style={[styles.label, { color: theme.textMuted }]}>
                Ejercicios ({draftExercises.length})
              </Text>
              <Pressable
                onPress={() => setShowPicker(true)}
                style={[styles.addExBtn, { backgroundColor: colorHex + '22' }]}>
                <Plus size={14} color={colorHex} />
                <Text style={[styles.addExText, { color: colorHex }]}>
                  Agregar ejercicio
                </Text>
              </Pressable>
            </View>

            {draftExercises.map((draft, idx) => (
              <View
                key={`${draft.exercise_id}-${idx}`}
                style={[
                  styles.draftCard,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                <View style={styles.draftTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.draftNameEs, { color: theme.text }]}>
                      {idx + 1}. {draft.exercise?.name_es ?? 'Ejercicio'}
                    </Text>
                    <Text style={[styles.draftNameEn, { color: theme.textMuted }]}>
                      {draft.exercise?.name_en ?? ''}
                    </Text>
                  </View>
                  <View style={styles.draftActions}>
                    {draft.exercise && (
                      <Pressable
                        onPress={() => setPreviewExercise(draft.exercise!)}
                        style={styles.iconBtn}>
                        <Eye size={15} color={colorHex} />
                      </Pressable>
                    )}
                    <Pressable onPress={() => moveDraft(idx, -1)} style={styles.iconBtn}>
                      <ArrowUp size={15} color={theme.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => moveDraft(idx, 1)} style={styles.iconBtn}>
                      <ArrowDown size={15} color={theme.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => removeDraft(idx)} style={styles.iconBtn}>
                      <Trash2 size={15} color={Palette.danger} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.draftInputsRow}>
                  <View style={styles.miniField}>
                    <Text style={[styles.miniLabel, { color: theme.textMuted }]}>Series</Text>
                    <TextInput
                      value={String(draft.target_sets)}
                      onChangeText={(v) => updateDraftField(idx, 'target_sets', v)}
                      keyboardType="number-pad"
                      style={[
                        styles.miniInput,
                        { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder },
                      ]}
                    />
                  </View>
                  <View style={styles.miniField}>
                    <Text style={[styles.miniLabel, { color: theme.textMuted }]}>Rep mín</Text>
                    <TextInput
                      value={String(draft.rep_min)}
                      onChangeText={(v) => updateDraftField(idx, 'rep_min', v)}
                      keyboardType="number-pad"
                      style={[
                        styles.miniInput,
                        { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder },
                      ]}
                    />
                  </View>
                  <View style={styles.miniField}>
                    <Text style={[styles.miniLabel, { color: theme.textMuted }]}>Rep máx</Text>
                    <TextInput
                      value={String(draft.rep_max)}
                      onChangeText={(v) => updateDraftField(idx, 'rep_max', v)}
                      keyboardType="number-pad"
                      style={[
                        styles.miniInput,
                        { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder },
                      ]}
                    />
                  </View>
                  <View style={styles.miniField}>
                    <Text style={[styles.miniLabel, { color: theme.textMuted }]}>Desc (s)</Text>
                    <TextInput
                      value={String(draft.rest_seconds)}
                      onChangeText={(v) => updateDraftField(idx, 'rest_seconds', v)}
                      keyboardType="number-pad"
                      style={[
                        styles.miniInput,
                        { backgroundColor: theme.inputBg, color: theme.text, borderColor: theme.cardBorder },
                      ]}
                    />
                  </View>
                </View>
              </View>
            ))}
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
                {editingRoutine ? 'Guardar plantilla' : 'Crear plantilla'}
              </Text>
            )}
          </Pressable>

          {editingRoutine && onArchive && (
            <Pressable
              onPress={handleArchivePress}
              disabled={saving}
              style={[styles.archiveBtn, { borderColor: Palette.danger + '55' }]}>
              <Trash2 size={16} color={Palette.danger} />
              <Text style={[styles.archiveBtnText, { color: Palette.danger }]}>
                Archivar plantilla
              </Text>
            </Pressable>
          )}
        </ScrollView>

        <ExercisePickerModal
          visible={showPicker}
          exercises={allExercises}
          title="Agregar ejercicio a plantilla"
          onSelect={addExerciseToDraft}
          onClose={() => setShowPicker(false)}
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
  body: { padding: 20, gap: 18, paddingBottom: 44 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  daysRow: { flexDirection: 'row', gap: 6 },
  dayChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  dayChipText: { fontSize: 12, fontWeight: '700' },
  colorRow: { flexDirection: 'row', gap: 12 },
  colorCircle: { width: 32, height: 32, borderRadius: 999 },
  colorCircleActive: { borderWidth: 3, borderColor: '#FFFFFF' },
  exHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  addExText: { fontSize: 12, fontWeight: '700' },
  pickerBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  searchInput: { flex: 1, fontSize: 14 },
  pickerList: { gap: 2 },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerEs: { fontSize: 14, fontWeight: '700' },
  pickerEn: { fontSize: 11, marginTop: 1 },
  draftCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  draftTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  draftNameEs: { fontSize: 14, fontWeight: '700' },
  draftNameEn: { fontSize: 11, marginTop: 1 },
  draftActions: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 6 },
  draftInputsRow: { flexDirection: 'row', gap: 8 },
  miniField: { flex: 1, gap: 4 },
  miniLabel: { fontSize: 11, fontWeight: '600' },
  miniInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 14,
    textAlign: 'center',
  },
  errorText: { color: Palette.danger, fontSize: 13, fontWeight: '600' },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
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

