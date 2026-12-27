import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAppTheme } from '@/providers/ThemeProvider';
import { MUSCLE_GROUP_LABELS, type MuscleGroup } from '@/types/database';

interface MuscleBodyMapProps {
  selectedMuscle: MuscleGroup | 'all';
  onSelectMuscle: (muscle: MuscleGroup | 'all') => void;
}

export function MuscleBodyMap({
  selectedMuscle,
  onSelectMuscle,
}: MuscleBodyMapProps) {
  const { theme, accent, scheme } = useAppTheme();
  const [side, setSide] = useState<'front' | 'back'>('front');

  const isDark = scheme === 'dark';
  const silhouetteFill = isDark ? '#0F172A' : '#E2E8F0';
  const silhouetteStroke = isDark ? '#334155' : '#94A3B8';
  const muscleBase = isDark ? '#243247' : '#CBD5E1';
  const muscleStroke = isDark ? '#0B1120' : '#F8FAFC';
  const fiberLine = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.14)';
  const activeStroke = isDark ? '#FFFFFF' : '#0F172A';

  const fillFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? 'url(#activeMuscleGrad)' : muscleBase;

  const strokeFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? activeStroke : muscleStroke;

  const strokeWidthFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? 1.3 : 1.05;

  const toggle = (mg: MuscleGroup) => {
    onSelectMuscle(selectedMuscle === mg ? 'all' : mg);
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]}>
            Mapa muscular interactivo
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {selectedMuscle === 'all'
              ? 'Toca un músculo para filtrar ejercicios'
              : `Filtro activo: ${MUSCLE_GROUP_LABELS[selectedMuscle].es}`}
          </Text>
        </View>
        <View style={[styles.sideToggle, { backgroundColor: theme.inputBg }]}>
          <Pressable
            onPress={() => setSide('front')}
            style={[
              styles.sideBtn,
              side === 'front' && { backgroundColor: accent },
            ]}>
            <Text
              style={[
                styles.sideText,
                { color: side === 'front' ? '#FFFFFF' : theme.textMuted },
              ]}>
              Frente
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSide('back')}
            style={[
              styles.sideBtn,
              side === 'back' && { backgroundColor: accent },
            ]}>
            <Text
              style={[
                styles.sideText,
                { color: side === 'back' ? '#FFFFFF' : theme.textMuted },
              ]}>
              Espalda
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.bodyRow}>
        <View style={styles.svgWrap}>
          <Svg width={174} height={320} viewBox="0 0 220 410">
            <Defs>
              <LinearGradient id="activeMuscleGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={accent} stopOpacity="1" />
                <Stop offset="100%" stopColor={accent} stopOpacity="0.72" />
              </LinearGradient>
            </Defs>

            {/* ================= BASE ANATOMICAL SILHOUETTE ================= */}
            {/* Head + Jaw + Ears */}
            <Path
              d="M 94 28 C 94 14 102 8 110 8 C 118 8 126 14 126 28 C 126 39 121 48 117 51 C 114 54 106 54 103 51 C 99 48 94 39 94 28 Z"
              fill={silhouetteFill}
              stroke={silhouetteStroke}
              strokeWidth={1.3}
            />
            <Path
              d="M 92 27 C 90 28 90 35 93 36 M 128 27 C 130 28 130 35 127 36"
              fill="none"
              stroke={silhouetteStroke}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
            {/* Neck */}
            <Path
              d="M 101 51 L 101 64 L 84 72 L 136 72 L 119 64 L 119 51 Z"
              fill={silhouetteFill}
              stroke={silhouetteStroke}
              strokeWidth={1.1}
            />

            {/* Torso + Arms + Forearms + Hands Silhouette */}
            <Path
              d="M 84 72 C 68 74 56 80 51 94 L 41 138 L 30 184 L 24 202 C 22 208 26 213 30 211 L 36 202 L 42 187 L 54 144 L 64 126 L 68 158 L 72 192 L 66 218 L 68 294 L 74 366 L 70 388 C 68 395 79 398 86 394 L 91 372 L 96 300 L 106 234 L 110 226 L 114 234 L 124 300 L 129 372 L 134 394 C 141 398 152 395 150 388 L 146 366 L 152 294 L 154 218 L 148 192 L 152 158 L 156 126 L 166 144 L 178 187 L 184 202 L 190 211 C 194 213 198 208 196 202 L 190 184 L 179 138 L 169 94 C 164 80 152 74 136 72 Z"
              fill={silhouetteFill}
              stroke={silhouetteStroke}
              strokeWidth={1.2}
              strokeLinejoin="round"
            />

            {/* Forearm muscle contour lines (non-interactive anatomical detail) */}
            <Path
              d="M 41 142 C 37 156 35 170 34 182 M 179 142 C 183 156 185 170 186 182"
              fill="none"
              stroke={fiberLine}
              strokeWidth={1.1}
              strokeLinecap="round"
            />
            {/* Kneecaps / Joint detail */}
            <Path
              d="M 75 293 Q 83 298 92 293 M 128 293 Q 137 298 145 293"
              fill="none"
              stroke={fiberLine}
              strokeWidth={1.2}
              strokeLinecap="round"
            />

            {side === 'front' ? (
              <>
                {/* Upper Traps (front slope) */}
                <G onPress={() => toggle('back')}>
                  <Path
                    d="M 101 58 L 101 66 L 74 75 C 83 68 92 63 101 58 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d="M 119 58 L 119 66 L 146 75 C 137 68 128 63 119 58 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                </G>

                {/* Deltoids (Shoulders) — sculpted teardrop caps */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d="M 74 74 C 60 76 50 84 48 100 C 48 110 54 114 61 110 C 66 104 70 92 74 74 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d="M 146 74 C 160 76 170 84 172 100 C 172 110 166 114 159 110 C 154 104 150 92 146 74 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  {/* Deltoid head separation lines */}
                  <Path
                    d="M 62 81 C 57 90 55 98 56 106 M 158 81 C 163 90 165 98 164 106"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.9}
                  />
                </G>

                {/* Pectorals (Chest) — anatomical fan shape with sternal cleft */}
                <G onPress={() => toggle('chest')}>
                  <Path
                    d="M 74 76 C 85 73 99 75 108 82 L 108 114 C 95 119 77 117 69 107 C 66 96 68 85 74 76 Z"
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWidthFor('chest')}
                  />
                  <Path
                    d="M 146 76 C 135 73 121 75 112 82 L 112 114 C 125 119 143 117 151 107 C 154 96 152 85 146 76 Z"
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWidthFor('chest')}
                  />
                  {/* Clavicular / sternal pec definition */}
                  <Path
                    d="M 75 94 Q 91 96 105 93 M 145 94 Q 129 96 115 93"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.9}
                  />
                </G>

                {/* Biceps — sculpted long & short head */}
                <G onPress={() => toggle('biceps')}>
                  <Path
                    d="M 48 108 C 43 120 42 134 45 146 C 50 148 56 144 59 134 C 61 124 61 114 58 109 Z"
                    fill={fillFor('biceps')}
                    stroke={strokeFor('biceps')}
                    strokeWidth={strokeWidthFor('biceps')}
                  />
                  <Path
                    d="M 172 108 C 177 120 178 134 175 146 C 170 148 164 144 161 134 C 159 124 159 114 162 109 Z"
                    fill={fillFor('biceps')}
                    stroke={strokeFor('biceps')}
                    strokeWidth={strokeWidthFor('biceps')}
                  />
                  <Path
                    d="M 52 115 C 50 124 49 133 50 141 M 168 115 C 170 124 171 133 170 141"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.9}
                  />
                </G>

                {/* Core: 6-pack Rectus Abdominis + External Obliques */}
                <G onPress={() => toggle('core')}>
                  {/* Obliques */}
                  <Path
                    d="M 71 118 L 87 123 L 88 186 L 74 180 C 70 160 69 138 71 118 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 149 118 L 133 123 L 132 186 L 146 180 C 150 160 151 138 149 118 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Upper Abs */}
                  <Path
                    d="M 90 122 C 96 120 103 120 108 123 L 108 139 C 102 141 95 140 90 137 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 130 122 C 124 120 117 120 112 123 L 112 139 C 118 141 125 140 130 137 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Mid Abs */}
                  <Path
                    d="M 90 142 C 96 144 103 144 108 143 L 108 159 C 102 161 95 160 90 157 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 130 142 C 124 144 117 144 112 143 L 112 159 C 118 161 125 160 130 157 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Lower Abs */}
                  <Path
                    d="M 91 162 C 97 164 103 164 108 163 L 108 180 C 102 182 96 179 92 175 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 129 162 C 123 164 117 164 112 163 L 112 180 C 118 182 124 179 128 175 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Lower V-taper abs */}
                  <Path
                    d="M 93 183 L 108 185 L 108 205 L 97 196 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 127 183 L 112 185 L 112 205 L 123 196 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                </G>

                {/* Quadriceps (Legs) — Vastus Lateralis + Rectus Femoris + VMO Teardrop */}
                <G onPress={() => toggle('legs')}>
                  {/* Left Leg: Vastus Lateralis (outer sweep) */}
                  <Path
                    d="M 72 204 C 65 224 65 256 71 284 L 80 284 C 77 256 78 228 82 208 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  {/* Left Leg: Rectus Femoris (center) */}
                  <Path
                    d="M 83 208 L 96 214 L 93 284 L 81 284 C 79 256 80 230 83 208 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  {/* Left Leg: Vastus Medialis (inner teardrop) */}
                  <Path
                    d="M 97 215 L 106 228 C 105 250 101 270 95 286 L 93 284 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />

                  {/* Right Leg: Vastus Lateralis */}
                  <Path
                    d="M 148 204 C 155 224 155 256 149 284 L 140 284 C 143 256 142 228 138 208 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  {/* Right Leg: Rectus Femoris */}
                  <Path
                    d="M 137 208 L 124 214 L 127 284 L 139 284 C 141 256 140 230 137 208 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  {/* Right Leg: Vastus Medialis */}
                  <Path
                    d="M 123 215 L 114 228 C 115 250 119 270 125 286 L 127 284 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                </G>

                {/* Front Calves / Tibialis */}
                <G onPress={() => toggle('calves')}>
                  <Path
                    d="M 73 306 C 68 324 70 348 76 368 L 87 368 C 93 348 94 324 91 306 C 85 309 78 309 73 306 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                  <Path
                    d="M 147 306 C 152 324 150 348 144 368 L 133 368 C 127 348 126 324 129 306 C 135 309 142 309 147 306 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                  <Path
                    d="M 81 312 L 82 362 M 139 312 L 138 362"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.9}
                  />
                </G>
              </>
            ) : (
              <>
                {/* Rear Deltoids (Shoulders) */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d="M 74 74 C 60 76 50 84 48 100 C 49 109 55 112 63 108 C 69 101 73 90 76 76 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d="M 146 74 C 160 76 170 84 172 100 C 171 109 165 112 157 108 C 151 101 147 90 144 76 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                </G>

                {/* Back: Trapezius Diamond + Lats V-Taper + Spinal Erectors */}
                <G onPress={() => toggle('back')}>
                  {/* Trapezius kite/diamond */}
                  <Path
                    d="M 101 58 L 119 58 L 145 76 L 130 98 L 110 132 L 90 98 L 75 76 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  {/* Left Lat (Dorsal ancho) */}
                  <Path
                    d="M 72 95 C 65 116 68 144 77 166 L 96 154 L 106 132 L 88 99 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  {/* Right Lat (Dorsal ancho) */}
                  <Path
                    d="M 148 95 C 155 116 152 144 143 166 L 124 154 L 114 132 L 132 99 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  {/* Lower Back / Spinal Erectors */}
                  <Path
                    d="M 96 155 L 108 136 L 108 186 L 80 184 L 78 168 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d="M 124 155 L 112 136 L 112 186 L 140 184 L 142 168 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  {/* Spine center groove */}
                  <Path
                    d="M 110 66 L 110 186"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={1.1}
                  />
                </G>

                {/* Triceps — Horseshoe lateral & long head */}
                <G onPress={() => toggle('triceps')}>
                  <Path
                    d="M 48 108 C 43 122 42 136 45 147 C 51 148 58 143 60 132 C 62 121 61 112 57 109 Z"
                    fill={fillFor('triceps')}
                    stroke={strokeFor('triceps')}
                    strokeWidth={strokeWidthFor('triceps')}
                  />
                  <Path
                    d="M 172 108 C 177 122 178 136 175 147 C 169 148 162 143 160 132 C 158 121 159 112 163 109 Z"
                    fill={fillFor('triceps')}
                    stroke={strokeFor('triceps')}
                    strokeWidth={strokeWidthFor('triceps')}
                  />
                  <Path
                    d="M 52 114 L 51 134 L 57 124 M 168 114 L 169 134 L 163 124"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.95}
                  />
                </G>

                {/* Glutes — Sculpted Gluteus Maximus + Medius */}
                <G onPress={() => toggle('glutes')}>
                  <Path
                    d="M 76 186 C 90 184 102 188 109 198 L 109 229 C 95 234 74 230 68 216 C 67 204 70 193 76 186 Z"
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWidthFor('glutes')}
                  />
                  <Path
                    d="M 144 186 C 130 184 118 188 111 198 L 111 229 C 125 234 146 230 152 216 C 153 204 150 193 144 186 Z"
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWidthFor('glutes')}
                  />
                </G>

                {/* Hamstrings (Legs) — Biceps Femoris + Semitendinosus */}
                <G onPress={() => toggle('legs')}>
                  {/* Left Hamstring */}
                  <Path
                    d="M 70 227 C 79 235 95 236 106 231 L 100 288 L 72 288 C 67 268 67 246 70 227 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  {/* Right Hamstring */}
                  <Path
                    d="M 150 227 C 141 235 125 236 114 231 L 120 288 L 148 288 C 153 268 153 246 150 227 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  {/* Hamstring head split */}
                  <Path
                    d="M 86 236 L 85 284 M 134 236 L 135 284"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={1}
                  />
                </G>

                {/* Rear Calves — Twin-head Gastrocnemius Diamond + Achilles */}
                <G onPress={() => toggle('calves')}>
                  {/* Left Gastrocnemius (Lateral & Medial heads) */}
                  <Path
                    d="M 73 302 C 67 318 68 338 75 352 L 82 346 L 82 304 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                  <Path
                    d="M 92 302 C 97 318 95 338 89 352 L 83 346 L 83 304 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                  {/* Left Soleus / Achilles taper */}
                  <Path
                    d="M 76 352 L 82 348 L 88 352 L 86 374 L 78 374 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />

                  {/* Right Gastrocnemius (Medial & Lateral heads) */}
                  <Path
                    d="M 128 302 C 123 318 125 338 131 352 L 137 346 L 137 304 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                  <Path
                    d="M 147 302 C 153 318 152 338 145 352 L 138 346 L 138 304 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                  {/* Right Soleus / Achilles taper */}
                  <Path
                    d="M 132 352 L 138 348 L 144 352 L 142 374 L 134 374 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
                </G>
              </>
            )}
          </Svg>
        </View>

        <View style={styles.quickList}>
          {(side === 'front'
            ? (['chest', 'shoulders', 'biceps', 'core', 'legs', 'calves'] as MuscleGroup[])
            : (['back', 'shoulders', 'triceps', 'glutes', 'legs', 'calves'] as MuscleGroup[])
          ).map((mg) => {
            const active = selectedMuscle === mg;
            return (
              <Pressable
                key={mg}
                onPress={() => toggle(mg)}
                style={[
                  styles.zoneBtn,
                  {
                    backgroundColor: active ? accent : theme.inputBg,
                    borderColor: active ? accent : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.zoneText,
                    { color: active ? '#FFFFFF' : theme.text },
                  ]}>
                  {MUSCLE_GROUP_LABELS[mg].es}
                </Text>
              </Pressable>
            );
          })}
          {selectedMuscle !== 'all' && (
            <Pressable
              onPress={() => onSelectMuscle('all')}
              style={[styles.resetBtn, { borderColor: accent + '66' }]}>
              <Text style={[styles.resetText, { color: accent }]}>Ver todos</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: { fontSize: 13, fontWeight: '800' },
  subtitle: { fontSize: 11, marginTop: 1 },
  sideToggle: {
    flexDirection: 'row',
    gap: 4,
    padding: 3,
    borderRadius: 10,
  },
  sideBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sideText: { fontSize: 11, fontWeight: '800' },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    gap: 10,
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickList: {
    flex: 1,
    gap: 7,
  },
  zoneBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  zoneText: { fontSize: 12, fontWeight: '700' },
  resetBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
    marginTop: 2,
  },
  resetText: { fontSize: 11, fontWeight: '800' },
});
