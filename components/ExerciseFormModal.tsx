import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Film, Upload, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette } from '@/constants/Theme';
import {
  createCustomExercise,
  updateCustomExercise,
  uploadExerciseMedia,
} from '@/lib/gym';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  EQUIPMENT_LABELS,
  type EquipmentType,
  type Exercise,
  type MediaType,
  MUSCLE_GROUP_LABELS,
  type MuscleGroup,
} from '@/types/database';

const MUSCLE_GROUPS = Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[];
const EQUIPMENT_TYPES = Object.keys(EQUIPMENT_LABELS) as EquipmentType[];

interface ExerciseFormModalProps {
  visible: boolean;
  userId: string;
  editingExercise?: Exercise | null;
  onClose: () => void;
  onSaved: (exercise: Exercise) => void;
}

export function ExerciseFormModal({
  visible,
  userId,
  editingExercise = null,
  onClose,
  onSaved,
}: ExerciseFormModalProps) {
  const { theme, accent } = useAppTheme();

  const [nameEs, setNameEs] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('chest');
  const [equipmentType, setEquipmentType] = useState<EquipmentType>('free_weight');
  const [instructions, setInstructions] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [pickedUri, setPickedUri] = useState<string | null>(null);
  const [pickedMime, setPickedMime] = useState<string | null>(null);
  const [pickedType, setPickedType] = useState<MediaType | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setErrorMsg(null);
    setPickedUri(null);
    setPickedMime(null);
    setPickedType(null);
    if (editingExercise) {
      setNameEs(editingExercise.name_es);
      setNameEn(editingExercise.name_en);
      setMuscleGroup(editingExercise.muscle_group);
      setEquipmentType(editingExercise.equipment_type ?? 'free_weight');
      setInstructions(editingExercise.instructions_es ?? '');
      setMediaUrl(editingExercise.media_url ?? '');
    } else {
      setNameEs('');
      setNameEn('');
      setMuscleGroup('chest');
      setEquipmentType('free_weight');
      setInstructions('');
      setMediaUrl('');
    }
  }, [visible, editingExercise]);

  const handlePickMedia = async () => {
    setErrorMsg(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setErrorMsg('Se necesita permiso para acceder a tu galería.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsEditing: false,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const mime =
      asset.mimeType ||
      (asset.type === 'video' ? 'video/mp4' : 'image/jpeg');

    setPickedUri(asset.uri);
    setPickedMime(mime);
    setPickedType(
      mime === 'image/gif' ? 'gif' : mime.startsWith('video/') ? 'video' : 'image'
    );
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (!nameEs.trim() || !nameEn.trim()) {
      setErrorMsg('Ingresa el nombre del ejercicio en español e inglés.');
      return;
    }

    setSaving(true);
    try {
      let storagePath = editingExercise?.media_storage_path ?? null;
      let finalMediaType: MediaType | null = editingExercise?.media_type ?? null;
      const trimmedUrl = mediaUrl.trim() || null;

      if (pickedUri && pickedMime) {
        const uploaded = await uploadExerciseMedia(userId, pickedUri, pickedMime);
        storagePath = uploaded.storagePath;
        finalMediaType = uploaded.mediaType;
      } else if (trimmedUrl && !storagePath) {
        finalMediaType = trimmedUrl.toLowerCase().endsWith('.gif')
          ? 'gif'
          : trimmedUrl.toLowerCase().endsWith('.mp4')
            ? 'video'
            : 'image';
      }

      const payload = {
        name_es: nameEs.trim(),
        name_en: nameEn.trim(),
        muscle_group: muscleGroup,
        equipment_type: equipmentType,
        instructions_es: instructions.trim() || null,
        media_url: trimmedUrl,
        media_type: finalMediaType,
        media_storage_path: storagePath,
      };

      const saved = editingExercise
        ? await updateCustomExercise(editingExercise.id, payload)
        : await createCustomExercise(userId, payload);

      onSaved(saved);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar ejercicio');
    } finally {
      setSaving(false);
    }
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
            {editingExercise ? 'Editar ejercicio' : 'Nuevo ejercicio (ES / EN)'}
          </Text>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Nombre en español
            </Text>
            <TextInput
              value={nameEs}
              onChangeText={setNameEs}
              placeholder="Ej. Sentadilla búlgara"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Nombre en inglés
            </Text>
            <TextInput
              value={nameEn}
              onChangeText={setNameEn}
              placeholder="Ej. Bulgarian Split Squat"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Grupo muscular</Text>
            <View style={styles.muscleWrap}>
              {MUSCLE_GROUPS.map((mg) => {
                const active = muscleGroup === mg;
                return (
                  <Pressable
                    key={mg}
                    onPress={() => setMuscleGroup(mg)}
                    style={[
                      styles.muscleChip,
                      {
                        backgroundColor: active ? Palette.gym : theme.card,
                        borderColor: active ? Palette.gym : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.muscleChipText,
                        { color: active ? '#FFFFFF' : theme.textMuted },
                      ]}>
                      {MUSCLE_GROUP_LABELS[mg].es}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Equipo / Tipo</Text>
            <View style={styles.muscleWrap}>
              {EQUIPMENT_TYPES.map((eq) => {
                const active = equipmentType === eq;
                return (
                  <Pressable
                    key={eq}
                    onPress={() => setEquipmentType(eq)}
                    style={[
                      styles.muscleChip,
                      {
                        backgroundColor: active ? accent : theme.card,
                        borderColor: active ? accent : theme.cardBorder,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.muscleChipText,
                        { color: active ? '#FFFFFF' : theme.textMuted },
                      ]}>
                      {EQUIPMENT_LABELS[eq]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Imagen, GIF o video de referencia
            </Text>
            <Pressable
              onPress={handlePickMedia}
              style={[
                styles.uploadBtn,
                { backgroundColor: theme.card, borderColor: Palette.gym + '66' },
              ]}>
              <Upload size={18} color={Palette.gym} />
              <Text style={[styles.uploadBtnText, { color: Palette.gym }]}>
                {pickedUri
                  ? 'Cambiar archivo seleccionado'
                  : 'Subir imagen, GIF o video desde tu móvil'}
              </Text>
            </Pressable>

            {pickedUri && (
              <View
                style={[
                  styles.previewBox,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder },
                ]}>
                {pickedType === 'video' ? (
                  <View style={styles.videoPreview}>
                    <Film size={24} color={Palette.gym} />
                    <Text style={[styles.videoPreviewText, { color: theme.text }]}>
                      Video listo para subir a Supabase Storage
                    </Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: pickedUri }}
                    style={styles.previewImage}
                    contentFit="cover"
                  />
                )}
              </View>
            )}

            <TextInput
              value={mediaUrl}
              onChangeText={setMediaUrl}
              autoCapitalize="none"
              placeholder="O pega un enlace URL de imagen/GIF (opcional)"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: theme.textMuted }]}>
              Notas de técnica (opcional)
            </Text>
            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              multiline
              numberOfLines={3}
              placeholder="Ej. Mantén el torso ligeramente inclinado y controla la bajada."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                styles.textArea,
                { backgroundColor: theme.card, color: theme.text, borderColor: theme.cardBorder },
              ]}
            />
          </View>

          {errorMsg && <Text style={styles.errorText}>{errorMsg}</Text>}

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: Palette.gym, opacity: saving ? 0.7 : 1 }]}>
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveBtnText}>
                {editingExercise ? 'Guardar cambios' : 'Guardar ejercicio'}
              </Text>
            )}
          </Pressable>
        </ScrollView>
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
  body: { padding: 20, gap: 16, paddingBottom: 40 },
  field: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: { minHeight: 82, textAlignVertical: 'top' },
  muscleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  muscleChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  muscleChipText: { fontSize: 12, fontWeight: '700' },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  uploadBtnText: { fontSize: 13, fontWeight: '700' },
  previewBox: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  previewImage: { width: '100%', height: 150 },
  videoPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 18,
  },
  videoPreviewText: { fontSize: 13, fontWeight: '600' },
  errorText: { color: Palette.danger, fontSize: 13, fontWeight: '600' },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});

