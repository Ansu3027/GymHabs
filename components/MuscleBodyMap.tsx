import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import { MUSCLE_GROUP_LABELS, type MuscleGroup, type UserGender } from '@/types/database';

interface MuscleBodyMapProps {
  selectedMuscle: MuscleGroup | 'all';
  onSelectMuscle: (muscle: MuscleGroup | 'all') => void;
}

export function MuscleBodyMap({
  selectedMuscle,
  onSelectMuscle,
}: MuscleBodyMapProps) {
  const { theme, accent, scheme } = useAppTheme();
  const { profile } = useAuth();
  const [side, setSide] = useState<'front' | 'back'>('front');

  const gender: UserGender = profile?.gender === 'female' ? 'female' : 'male';
  const isFemale = gender === 'female';

  const isDark = scheme === 'dark';
  const silhouetteFill = isDark ? '#0F172A' : '#E2E8F0';
  const silhouetteStroke = isDark ? '#334155' : '#94A3B8';
  const muscleBase = isDark ? '#243247' : '#CBD5E1';
  const muscleStroke = isDark ? '#0B1120' : '#F8FAFC';
  const fiberLine = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.18)';
  const activeStroke = isDark ? '#FFFFFF' : '#0F172A';

  const fillFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? 'url(#activeMuscleGrad)' : muscleBase;

  const strokeFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? activeStroke : muscleStroke;

  const strokeWidthFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? 1.3 : 1.0;

  const toggle = (mg: MuscleGroup) => {
    onSelectMuscle(selectedMuscle === mg ? 'all' : mg);
  };

  // Silhouette differs smoothly between Male (broader V-taper) and Female (curved waist & hips)
  const bodySilhouettePath = isFemale
    ? 'M 89 72 C 74 75 63 82 58 96 L 48 139 L 37 184 L 31 202 C 29 208 33 212 37 210 L 42 201 L 48 186 L 60 144 L 68 126 C 72 146 77 162 76 176 C 73 190 62 204 62 222 L 66 294 L 74 366 L 71 388 C 69 395 79 398 86 394 L 90 372 L 95 300 L 106 236 L 110 229 L 114 236 L 125 300 L 130 372 L 134 394 C 141 398 151 395 149 388 L 146 366 L 154 294 L 158 222 C 158 204 147 190 144 176 C 143 162 148 146 152 126 L 160 144 L 172 186 L 178 201 L 183 210 C 187 212 191 208 189 202 L 183 184 L 172 139 L 162 96 C 157 82 146 75 131 72 Z'
    : 'M 84 72 C 68 74 56 80 51 94 L 41 138 L 30 184 L 24 202 C 22 208 26 213 30 211 L 36 202 L 42 187 L 54 144 L 64 126 L 68 158 L 72 192 L 66 218 L 68 294 L 74 366 L 70 388 C 68 395 79 398 86 394 L 91 372 L 96 300 L 106 234 L 110 226 L 114 234 L 124 300 L 129 372 L 134 394 C 141 398 152 395 150 388 L 146 366 L 152 294 L 154 218 L 148 192 L 152 158 L 156 126 L 166 144 L 178 187 L 184 202 L 190 211 C 194 213 198 208 196 202 L 190 184 L 179 138 L 169 94 C 164 80 152 74 136 72 Z';

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]}>
            Mapa muscular interactivo ({isFemale ? 'Mujer' : 'Hombre'})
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
            {/* Head + Jawline (slightly softer/slimmer for female) */}
            <Path
              d={
                isFemale
                  ? 'M 96 28 C 96 15 103 9 110 9 C 117 9 124 15 124 28 C 124 38 119 47 115 50 C 112 53 108 53 105 50 C 101 47 96 38 96 28 Z'
                  : 'M 94 28 C 94 14 102 8 110 8 C 118 8 126 14 126 28 C 126 39 121 48 117 51 C 114 54 106 54 103 51 C 99 48 94 39 94 28 Z'
              }
              fill={silhouetteFill}
              stroke={silhouetteStroke}
              strokeWidth={1.3}
            />
            <Path
              d={
                isFemale
                  ? 'M 94 27 C 92 28 92 34 95 35 M 126 27 C 128 28 128 34 125 35'
                  : 'M 92 27 C 90 28 90 35 93 36 M 128 27 C 130 28 130 35 127 36'
              }
              fill="none"
              stroke={silhouetteStroke}
              strokeWidth={1.2}
              strokeLinecap="round"
            />
            {/* Neck */}
            <Path
              d={
                isFemale
                  ? 'M 103 50 L 103 64 L 89 72 L 131 72 L 117 64 L 117 50 Z'
                  : 'M 101 51 L 101 64 L 84 72 L 136 72 L 119 64 L 119 51 Z'
              }
              fill={silhouetteFill}
              stroke={silhouetteStroke}
              strokeWidth={1.1}
            />

            {/* Torso + Limbs Silhouette */}
            <Path
              d={bodySilhouettePath}
              fill={silhouetteFill}
              stroke={silhouetteStroke}
              strokeWidth={1.2}
              strokeLinejoin="round"
            />

            {/* Forearms & Knees contour details */}
            <Path
              d={
                isFemale
                  ? 'M 48 144 C 44 157 42 170 41 182 M 172 144 C 176 157 178 170 179 182 M 75 293 Q 83 298 92 293 M 128 293 Q 137 298 145 293'
                  : 'M 41 142 C 37 156 35 170 34 182 M 179 142 C 183 156 185 170 186 182 M 75 293 Q 83 298 92 293 M 128 293 Q 137 298 145 293'
              }
              fill="none"
              stroke={fiberLine}
              strokeWidth={1.1}
              strokeLinecap="round"
            />

            {side === 'front' ? (
              <>
                {/* Upper Traps */}
                <G onPress={() => toggle('back')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 103 59 L 103 66 L 79 75 C 87 69 95 64 103 59 Z'
                        : 'M 101 58 L 101 66 L 74 75 C 83 68 92 63 101 58 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 117 59 L 117 66 L 141 75 C 133 69 125 64 117 59 Z'
                        : 'M 119 58 L 119 66 L 146 75 C 137 68 128 63 119 58 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                </G>

                {/* Deltoids (Shoulders) */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 78 75 C 66 78 58 86 55 100 C 56 108 61 111 67 107 C 71 101 75 90 78 75 Z'
                        : 'M 74 74 C 60 76 50 84 48 100 C 48 110 54 114 61 110 C 66 104 70 92 74 74 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 142 75 C 154 78 162 86 165 100 C 164 108 159 111 153 107 C 149 101 145 90 142 75 Z'
                        : 'M 146 74 C 160 76 170 84 172 100 C 172 110 166 114 159 110 C 154 104 150 92 146 74 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 68 82 C 63 90 61 97 62 104 M 152 82 C 157 90 159 97 158 104'
                        : 'M 62 81 C 57 90 55 98 56 106 M 158 81 C 163 90 165 98 164 106'
                    }
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.9}
                  />
                </G>

                {/* Chest (Pectorals — broader squared for male, contoured athletic for female) */}
                <G onPress={() => toggle('chest')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 78 77 C 88 74 100 76 108 83 L 108 113 C 97 120 80 119 73 109 C 71 98 73 86 78 77 Z'
                        : 'M 74 76 C 85 73 99 75 108 82 L 108 114 C 95 119 77 117 69 107 C 66 96 68 85 74 76 Z'
                    }
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWidthFor('chest')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 142 77 C 132 74 120 76 112 83 L 112 113 C 123 120 140 119 147 109 C 149 98 147 86 142 77 Z'
                        : 'M 146 76 C 135 73 121 75 112 82 L 112 114 C 125 119 143 117 151 107 C 154 96 152 85 146 76 Z'
                    }
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWidthFor('chest')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 78 96 Q 92 102 105 97 M 142 96 Q 128 102 115 97'
                        : 'M 75 94 Q 91 96 105 93 M 145 94 Q 129 96 115 93'
                    }
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={0.9}
                  />
                </G>

                {/* Biceps — Defined Long Head (outer), Short Head (inner) & Brachialis */}
                <G onPress={() => toggle('biceps')}>
                  {isFemale ? (
                    <>
                      {/* Left Arm: Long head (outer), Short head (inner), Brachialis */}
                      <Path
                        d="M 55 106 C 51 116 50 128 51 139 L 55 142 C 56 130 57 118 59 108 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 59 108 C 57 119 56 131 56 142 C 60 141 64 134 65 124 C 66 116 65 110 62 107 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 50 126 C 48 134 48 142 50 147 L 55 144 L 53 134 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      {/* Right Arm: Long head, Short head, Brachialis */}
                      <Path
                        d="M 165 106 C 169 116 170 128 169 139 L 165 142 C 164 130 163 118 161 108 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 161 108 C 163 119 164 131 164 142 C 160 141 156 134 155 124 C 154 116 155 110 158 107 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 170 126 C 172 134 172 142 170 147 L 165 144 L 167 134 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                    </>
                  ) : (
                    <>
                      {/* Left Arm: Long head (outer peak), Short head (inner), Brachialis (lateral ridge) */}
                      <Path
                        d="M 48 107 C 43 118 42 131 44 142 L 50 145 C 51 132 52 119 54 109 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 54 109 C 52 120 51 133 51 145 C 56 144 60 136 62 126 C 63 117 62 110 58 108 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 43 128 C 40 136 41 144 44 149 L 49 146 L 46 136 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      {/* Right Arm: Long head, Short head, Brachialis */}
                      <Path
                        d="M 172 107 C 177 118 178 131 176 142 L 170 145 C 169 132 168 119 166 109 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 166 109 C 168 120 169 133 169 145 C 164 144 160 136 158 126 C 157 117 158 110 162 108 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                      <Path
                        d="M 177 128 C 180 136 179 144 176 149 L 171 146 L 174 136 Z"
                        fill={fillFor('biceps')}
                        stroke={strokeFor('biceps')}
                        strokeWidth={strokeWidthFor('biceps')}
                      />
                    </>
                  )}
                </G>

                {/* Core: 6-pack Rectus Abdominis + External Obliques */}
                <G onPress={() => toggle('core')}>
                  {/* Obliques (narrower waist curve for female) */}
                  <Path
                    d={
                      isFemale
                        ? 'M 75 119 L 90 123 L 91 184 L 78 178 C 80 158 78 138 75 119 Z'
                        : 'M 71 118 L 87 123 L 88 186 L 74 180 C 70 160 69 138 71 118 Z'
                    }
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 145 119 L 130 123 L 129 184 L 142 178 C 140 158 142 138 145 119 Z'
                        : 'M 149 118 L 133 123 L 132 186 L 146 180 C 150 160 151 138 149 118 Z'
                    }
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Upper Abs */}
                  <Path
                    d="M 92 122 C 97 120 103 120 108 123 L 108 139 C 102 141 96 140 92 137 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 128 122 C 123 120 117 120 112 123 L 112 139 C 118 141 124 140 128 137 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Mid Abs */}
                  <Path
                    d="M 92 142 C 97 144 103 144 108 143 L 108 159 C 102 161 96 160 92 157 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 128 142 C 123 144 117 144 112 143 L 112 159 C 118 161 124 160 128 157 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Lower Abs */}
                  <Path
                    d="M 93 162 C 98 164 103 164 108 163 L 108 180 C 102 182 97 179 93 175 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 127 162 C 122 164 117 164 112 163 L 112 180 C 118 182 123 179 127 175 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  {/* Lower V-taper abs */}
                  <Path
                    d="M 94 183 L 108 185 L 108 205 L 98 196 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d="M 126 183 L 112 185 L 112 205 L 122 196 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                </G>

                {/* Quadriceps (Legs) — Vastus Lateralis + Rectus Femoris + VMO */}
                <G onPress={() => toggle('legs')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 68 202 C 62 224 63 256 71 284 L 80 284 C 77 256 78 228 82 208 Z'
                        : 'M 72 204 C 65 224 65 256 71 284 L 80 284 C 77 256 78 228 82 208 Z'
                    }
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d="M 83 208 L 96 214 L 93 284 L 81 284 C 79 256 80 230 83 208 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d="M 97 215 L 106 228 C 105 250 101 270 95 286 L 93 284 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 152 202 C 158 224 157 256 149 284 L 140 284 C 143 256 142 228 138 208 Z'
                        : 'M 148 204 C 155 224 155 256 149 284 L 140 284 C 143 256 142 228 138 208 Z'
                    }
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d="M 137 208 L 124 214 L 127 284 L 139 284 C 141 256 140 230 137 208 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d="M 123 215 L 114 228 C 115 250 119 270 125 286 L 127 284 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                </G>

                {/* Front Calves */}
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
                    d={
                      isFemale
                        ? 'M 78 75 C 66 78 58 86 55 100 C 56 108 61 111 67 107 C 72 100 76 90 79 76 Z'
                        : 'M 74 74 C 60 76 50 84 48 100 C 49 109 55 112 63 108 C 69 101 73 90 76 76 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 142 75 C 154 78 162 86 165 100 C 164 108 159 111 153 107 C 148 100 144 90 141 76 Z'
                        : 'M 146 74 C 160 76 170 84 172 100 C 171 109 165 112 157 108 C 151 101 147 90 144 76 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                </G>

                {/* Back: Traps + Lats + Spinal Erectors */}
                <G onPress={() => toggle('back')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 103 59 L 117 59 L 140 77 L 127 98 L 110 130 L 93 98 L 80 77 Z'
                        : 'M 101 58 L 119 58 L 145 76 L 130 98 L 110 132 L 90 98 L 75 76 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 76 96 C 72 115 74 142 81 163 L 97 152 L 106 130 L 90 99 Z'
                        : 'M 72 95 C 65 116 68 144 77 166 L 96 154 L 106 132 L 88 99 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 144 96 C 148 115 146 142 139 163 L 123 152 L 114 130 L 130 99 Z'
                        : 'M 148 95 C 155 116 152 144 143 166 L 124 154 L 114 132 L 132 99 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d="M 96 155 L 108 136 L 108 184 L 82 182 L 80 166 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d="M 124 155 L 112 136 L 112 184 L 138 182 L 140 166 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d="M 110 66 L 110 184"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={1.1}
                  />
                </G>

                {/* Triceps — Defined 3 Heads: Lateral (outer), Long (inner) & Medial (lower) */}
                <G onPress={() => toggle('triceps')}>
                  {isFemale ? (
                    <>
                      {/* Left Arm: Lateral, Long, Medial */}
                      <Path
                        d="M 55 106 C 50 116 49 128 51 138 L 56 134 L 58 109 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 59 109 L 57 134 L 63 137 C 66 127 66 116 63 108 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 51 139 L 57 135 L 62 138 L 56 149 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      {/* Right Arm: Lateral, Long, Medial */}
                      <Path
                        d="M 165 106 C 170 116 171 128 169 138 L 164 134 L 162 109 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 161 109 L 163 134 L 157 137 C 154 127 154 116 157 108 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 169 139 L 163 135 L 158 138 L 164 149 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                    </>
                  ) : (
                    <>
                      {/* Left Arm: Lateral, Long, Medial */}
                      <Path
                        d="M 48 107 C 43 118 42 130 44 140 L 51 135 L 53 109 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 54 109 L 52 135 L 59 138 C 63 128 63 116 59 108 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 45 141 L 52 136 L 58 139 L 51 150 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      {/* Right Arm: Lateral, Long, Medial */}
                      <Path
                        d="M 172 107 C 177 118 178 130 176 140 L 169 135 L 167 109 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 166 109 L 168 135 L 161 138 C 157 128 157 116 161 108 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                      <Path
                        d="M 175 141 L 168 136 L 162 139 L 169 150 Z"
                        fill={fillFor('triceps')}
                        stroke={strokeFor('triceps')}
                        strokeWidth={strokeWidthFor('triceps')}
                      />
                    </>
                  )}
                </G>

                {/* Glutes — Fuller anatomical curve for female, compact athletic for male */}
                <G onPress={() => toggle('glutes')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 75 184 C 90 182 103 187 109 197 L 109 233 C 92 238 69 233 63 218 C 62 203 67 191 75 184 Z'
                        : 'M 76 186 C 90 184 102 188 109 198 L 109 229 C 95 234 74 230 68 216 C 67 204 70 193 76 186 Z'
                    }
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWidthFor('glutes')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 145 184 C 130 182 117 187 111 197 L 111 233 C 128 238 151 233 157 218 C 158 203 153 191 145 184 Z'
                        : 'M 144 186 C 130 184 118 188 111 198 L 111 229 C 125 234 146 230 152 216 C 153 204 150 193 144 186 Z'
                    }
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWidthFor('glutes')}
                  />
                </G>

                {/* Hamstrings */}
                <G onPress={() => toggle('legs')}>
                  <Path
                    d="M 70 230 C 79 238 95 239 106 233 L 100 288 L 72 288 C 67 268 67 248 70 230 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d="M 150 230 C 141 238 125 239 114 233 L 120 288 L 148 288 C 153 268 153 248 150 230 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path
                    d="M 86 238 L 85 284 M 134 238 L 135 284"
                    fill="none"
                    stroke={fiberLine}
                    strokeWidth={1}
                  />
                </G>

                {/* Rear Calves — Twin-head Gastrocnemius + Achilles */}
                <G onPress={() => toggle('calves')}>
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
                  <Path
                    d="M 76 352 L 82 348 L 88 352 L 86 374 L 78 374 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWidthFor('calves')}
                  />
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
