import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Award, Dumbbell, ImageOff, Pause, Play, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Palette } from '@/constants/Theme';
import { type ExercisePR, resolveExerciseMediaUrl } from '@/lib/gym';
import { useAppTheme } from '@/providers/ThemeProvider';
import {
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  type Exercise,
  MUSCLE_GROUP_LABELS,
  type MuscleGroup,
  type WeightUnit,
} from '@/types/database';

interface ExerciseMediaModalProps {
  visible: boolean;
  exercise: Exercise | null;
  pr?: ExercisePR | null;
  unit?: WeightUnit;
  onClose: () => void;
}

function ExerciseVideoPlayer({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });

  return (
    <VideoView
      player={player}
      style={styles.mediaBox}
      nativeControls
      contentFit="contain"
    />
  );
}

function parseSteps(text: string | null): string[] {
  if (!text || !text.trim()) {
    return [
      'Colócate en la postura inicial con el core firme y la espalda neutra.',
      'Realiza el movimiento de forma controlada en todo el rango articular.',
      'Regresa suavemente a la posición inicial manteniendo la tensión muscular.',
    ];
  }
  // Split numbered steps like "1. ... 2. ... 3. ..." or sentences
  const numbered = text
    .split(/\s*\d+\.\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (numbered.length > 1) return numbered;
  return [text.trim()];
}

export function ExerciseMediaModal({
  visible,
  exercise,
  pr = null,
  unit = 'kg',
  onClose,
}: ExerciseMediaModalProps) {
  const { theme, accent } = useAppTheme();

  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [frameIndex, setFrameIndex] = useState<0 | 1>(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    let active = true;
    if (!visible || !exercise) {
      setResolvedUrl(null);
      setFrameIndex(0);
      setAutoPlay(true);
      return;
    }

    setLoadingUrl(true);
    resolveExerciseMediaUrl(exercise)
      .then((url) => {
        if (active) setResolvedUrl(url);
      })
      .finally(() => {
        if (active) setLoadingUrl(false);
      });

    return () => {
      active = false;
    };
  }, [visible, exercise]);

  const hasTwoFrames = Boolean(
    resolvedUrl &&
      resolvedUrl.includes('free-exercise-db') &&
      resolvedUrl.endsWith('/0.jpg')
  );

  useEffect(() => {
    if (!visible || !hasTwoFrames || !autoPlay) return;
    const interval = setInterval(() => {
      setFrameIndex((prev) => (prev === 0 ? 1 : 0));
    }, 1050);
    return () => clearInterval(interval);
  }, [visible, hasTwoFrames, autoPlay]);

  const steps = useMemo(
    () => parseSteps(exercise?.instructions_es ?? null),
    [exercise?.instructions_es]
  );

  if (!exercise) return null;

  const muscle = MUSCLE_GROUP_LABELS[exercise.muscle_group];
  const equipLabel = EQUIPMENT_LABELS[exercise.equipment_type ?? 'barbell'];
  const diffInfo = DIFFICULTY_LABELS[exercise.difficulty ?? 'intermediate'];
  const displayUrl =
    hasTwoFrames && frameIndex === 1 && resolvedUrl
      ? resolvedUrl.replace(/\/0\.jpg$/, '/1.jpg')
      : resolvedUrl;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <View style={[styles.header, { borderBottomColor: theme.cardBorder }]}>
          <View style={styles.headerText}>
            <Text style={[styles.titleEs, { color: theme.text }]}>
              {exercise.name_es}
            </Text>
            <Text style={[styles.titleEn, { color: theme.textMuted }]}>
              {exercise.name_en}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.textMuted} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: accent + '22' }]}>
              <Dumbbell size={13} color={accent} />
              <Text style={[styles.badgeText, { color: accent }]}>
                {muscle.es} / {muscle.en}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: diffInfo.color + '22' }]}>
              <Text style={[styles.badgeText, { color: diffInfo.color }]}>
                {diffInfo.label}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: theme.card }]}>
              <Text style={[styles.badgeText, { color: theme.textMuted }]}>
                {equipLabel}
              </Text>
            </View>
          </View>

          {pr && (pr.maxWeight > 0 || pr.bestRepsAtMax > 0) && (
            <View
              style={[
                styles.prBanner,
                {
                  backgroundColor: Palette.streak + '1A',
                  borderColor: Palette.streak + '55',
                },
              ]}>
              <Award size={18} color={Palette.streak} />
              <Text style={[styles.prText, { color: theme.text }]}>
                Personal Record (PR):{' '}
                <Text style={{ fontWeight: '800', color: Palette.streak }}>
                  {pr.maxWeight > 0
                    ? `${pr.maxWeight} ${unit} × ${pr.bestRepsAtMax} reps`
                    : `${pr.bestRepsAtMax} reps`}
                </Text>
                {pr.best1RM > 0 ? `  (1RM est: ${pr.best1RM} ${unit})` : ''}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.mediaWrapper,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            {loadingUrl ? (
              <View style={styles.mediaPlaceholder}>
                <ActivityIndicator color={accent} />
              </View>
            ) : displayUrl ? (
              exercise.media_type === 'video' ? (
                <ExerciseVideoPlayer uri={displayUrl} />
              ) : (
                <View>
                  <Image
                    source={{ uri: displayUrl }}
                    style={styles.mediaBox}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                  {hasTwoFrames && (
                    <View style={styles.demoControls}>
                      <Pressable
                        onPress={() => setAutoPlay((p) => !p)}
                        style={styles.demoBtn}>
                        {autoPlay ? (
                          <Pause size={12} color="#FFFFFF" />
                        ) : (
                          <Play size={12} color="#FFFFFF" />
                        )}
                        <Text style={styles.stepPillText}>
                          Paso {frameIndex + 1}/2
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )
            ) : (
              <View style={styles.mediaPlaceholder}>
                <ImageOff size={34} color={theme.textMuted} />
                <Text style={[styles.placeholderTitle, { color: theme.text }]}>
                  Sin imagen o video aún
                </Text>
                <Text style={[styles.placeholderSub, { color: theme.textMuted }]}>
                  Puedes crear o editar tu ejercicio para subir una imagen, GIF o video.
                </Text>
              </View>
            )}
          </View>

          {exercise.secondary_muscles && exercise.secondary_muscles.length > 0 && (
            <View
              style={[
                styles.instructionsCard,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
              ]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                Músculos secundarios implicados
              </Text>
              <View style={styles.badgeRow}>
                {exercise.secondary_muscles.map((m) => {
                  const info = MUSCLE_GROUP_LABELS[m as MuscleGroup];
                  return (
                    <View
                      key={m}
                      style={[styles.badge, { backgroundColor: theme.inputBg }]}>
                      <Text style={[styles.badgeText, { color: theme.textMuted }]}>
                        {info ? info.es : m}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View
            style={[
              styles.instructionsCard,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Ejecución paso a paso
            </Text>
            <View style={styles.stepsList}>
              {steps.map((step, idx) => (
                <View key={idx} style={styles.stepRow}>
                  <View style={[styles.stepNum, { backgroundColor: accent + '22' }]}>
                    <Text style={[styles.stepNumText, { color: accent }]}>
                      {idx + 1}
                    </Text>
                  </View>
                  <Text style={[styles.instructionsText, { color: theme.textMuted }]}>
                    {step}
                  </Text>
                </View>
              ))}
            </View>
          </View>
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
    gap: 12,
  },
  headerText: { flex: 1 },
  titleEs: { fontSize: 18, fontWeight: '800' },
  titleEn: { fontSize: 13, marginTop: 2 },
  closeBtn: { padding: 4 },
  body: { padding: 20, gap: 14, paddingBottom: 36 },
  badgeRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  prBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  prText: { flex: 1, fontSize: 13 },
  mediaWrapper: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 240,
  },
  mediaBox: {
    width: '100%',
    height: 260,
    backgroundColor: '#000000',
  },
  demoControls: {
    position: 'absolute',
    right: 10,
    bottom: 10,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(11,15,25,0.82)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  mediaPlaceholder: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  placeholderTitle: { fontSize: 15, fontWeight: '700' },
  placeholderSub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  instructionsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  stepsList: { gap: 10 },
  stepRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 99,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumText: { fontSize: 12, fontWeight: '800' },
  instructionsText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
