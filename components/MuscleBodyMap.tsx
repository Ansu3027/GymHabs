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
  const skinBase = isDark ? '#1E293B' : '#E2E8F0';
  const skinStroke = isDark ? '#475569' : '#94A3B8';
  const hairFill = isDark ? '#090E1A' : '#334155';
  const muscleBase = isDark ? '#2B3B55' : '#CBD5E1';
  const muscleStroke = isDark ? '#0B1120' : '#F8FAFC';
  const fiberLine = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)';
  const activeStroke = isDark ? '#FFFFFF' : '#0F172A';

  // Sportswear fills — become semi-transparent (X-ray reveal) when an underlying muscle is selected
  const topCovered =
    selectedMuscle === 'chest' || selectedMuscle === 'back' || selectedMuscle === 'core';
  const bottomCovered =
    selectedMuscle === 'glutes' || selectedMuscle === 'legs';

  const clothesFill = isDark ? '#111827' : '#475569';
  const clothesStroke = isDark ? '#64748B' : '#334155';
  const topOpacity = topCovered ? 0.24 : 0.86;
  const bottomOpacity = bottomCovered ? 0.24 : 0.88;

  const fillFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? 'url(#activeMuscleGrad)' : muscleBase;

  const strokeFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? activeStroke : muscleStroke;

  const strokeWidthFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? 1.4 : 0.95;

  const toggle = (mg: MuscleGroup) => {
    onSelectMuscle(selectedMuscle === mg ? 'all' : mg);
  };

  // Distinct anatomical silhouettes:
  // Male: wide V-taper shoulders (x:42..178), strong square waist, straight hips
  // Female: refined shoulders (x:62..158), pronounced narrow waist (x:82..138), curved athletic hips (x:58..162)
  const bodyPath = isFemale
    ? 'M 94 72 C 79 75 68 82 63 95 L 54 138 L 43 183 L 38 200 C 36 205 40 209 44 207 L 49 198 L 54 184 L 66 144 L 74 126 C 78 143 83 158 82 172 C 77 186 58 202 58 224 C 58 248 64 274 68 296 L 75 366 L 72 388 C 70 395 79 398 86 394 L 90 372 L 95 300 L 106 238 L 110 232 L 114 238 L 125 300 L 130 372 L 134 394 C 141 398 150 395 148 388 L 145 366 L 152 296 C 156 274 162 248 162 224 C 162 202 143 186 138 172 C 137 158 142 143 146 126 L 154 144 L 166 184 L 171 198 L 176 207 C 180 209 184 205 182 200 L 177 183 L 166 138 L 157 95 C 152 82 141 75 126 72 Z'
    : 'M 80 71 C 62 73 48 80 43 96 L 34 140 L 24 185 L 18 203 C 16 209 20 214 25 212 L 31 203 L 37 188 L 49 146 L 61 128 L 66 160 L 70 192 L 66 220 L 68 294 L 74 366 L 69 388 C 67 395 79 398 86 394 L 91 372 L 96 300 L 106 234 L 110 226 L 114 234 L 124 300 L 129 372 L 134 394 C 141 398 153 395 151 388 L 146 366 L 152 294 L 154 220 L 150 192 L 154 160 L 159 128 L 171 146 L 183 188 L 189 203 L 195 212 C 200 214 204 209 202 203 L 196 185 L 186 140 L 177 96 C 172 80 158 73 140 71 Z';

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.card, borderColor: theme.cardBorder },
      ]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]}>
            Mapa muscular
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {selectedMuscle === 'all'
              ? 'Toca un músculo para filtrar ejercicios'
              : MUSCLE_GROUP_LABELS[selectedMuscle].es}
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

            {/* ================= BACK HAIR LAYER (FEMALE) ================= */}
            {isFemale && side === 'front' && (
              <Path
                d="M 92 18 C 84 26 83 54 88 74 L 132 74 C 137 54 136 26 128 18 C 122 8 98 8 92 18 Z"
                fill={hairFill}
              />
            )}

            {/* ================= BASE ANATOMICAL SILHOUETTE ================= */}
            {/* Head */}
            <Path
              d={
                isFemale
                  ? 'M 97 29 C 97 16 103 10 110 10 C 117 10 123 16 123 29 C 123 39 118 47 114 50 C 112 52 108 52 106 50 C 102 47 97 39 97 29 Z'
                  : 'M 93 28 C 93 13 101 7 110 7 C 119 7 127 13 127 28 C 127 40 122 49 117 52 C 114 55 106 55 103 52 C 98 49 93 40 93 28 Z'
              }
              fill={skinBase}
              stroke={skinStroke}
              strokeWidth={1.3}
            />

            {/* Hair styling (Male short athletic cut vs Female ponytail & bangs) */}
            {isFemale ? (
              side === 'front' ? (
                <>
                  {/* Female front hair framing face */}
                  <Path
                    d="M 96 27 C 96 13 103 8 110 8 C 117 8 124 13 124 27 C 121 19 116 16 110 16 C 104 16 99 19 96 27 Z"
                    fill={hairFill}
                  />
                  {/* High athletic ponytail visible behind crown */}
                  <Path
                    d="M 104 10 C 106 2 114 2 116 10 Z"
                    fill={hairFill}
                  />
                </>
              ) : (
                <>
                  {/* Female back hair + high flowing ponytail */}
                  <Path
                    d="M 96 29 C 96 13 103 8 110 8 C 117 8 124 13 124 29 C 124 41 119 49 110 50 C 101 49 96 41 96 29 Z"
                    fill={hairFill}
                  />
                  <Path
                    d="M 105 26 C 98 38 96 60 104 78 C 109 84 115 80 118 70 C 122 54 120 36 115 26 Z"
                    fill={hairFill}
                    stroke={skinStroke}
                    strokeWidth={0.8}
                  />
                </>
              )
            ) : (
              /* Male short sculpted hair */
              <Path
                d={
                  side === 'front'
                    ? 'M 93 25 C 92 12 100 6 110 6 C 120 6 128 12 127 25 C 124 17 118 14 110 14 C 102 14 96 17 93 25 Z'
                    : 'M 93 28 C 92 12 100 6 110 6 C 120 6 128 12 127 28 C 125 36 120 40 110 40 C 100 40 95 36 93 28 Z'
                }
                fill={hairFill}
              />
            )}

            {/* Neck */}
            <Path
              d={
                isFemale
                  ? 'M 104 50 L 104 64 L 94 72 L 126 72 L 116 64 L 116 50 Z'
                  : 'M 100 52 L 100 64 L 80 71 L 140 71 L 120 64 L 120 52 Z'
              }
              fill={skinBase}
              stroke={skinStroke}
              strokeWidth={1.1}
            />

            {/* Torso + Limbs */}
            <Path
              d={bodyPath}
              fill={skinBase}
              stroke={skinStroke}
              strokeWidth={1.25}
              strokeLinejoin="round"
            />

            {/* ================= ANATOMICAL MUSCLES LAYER ================= */}
            {side === 'front' ? (
              <>
                {/* Upper Traps */}
                <G onPress={() => toggle('back')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 104 60 L 104 67 L 83 75 C 90 69 97 64 104 60 Z'
                        : 'M 100 58 L 100 66 L 70 74 C 80 67 90 62 100 58 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 116 60 L 116 67 L 137 75 C 130 69 123 64 116 60 Z'
                        : 'M 120 58 L 120 66 L 150 74 C 140 67 130 62 120 58 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                </G>

                {/* Shoulders (Deltoids) */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 82 75 C 71 78 63 86 61 99 C 62 107 67 110 72 106 C 76 100 79 90 82 75 Z'
                        : 'M 71 73 C 55 75 44 84 42 101 C 43 111 49 116 57 111 C 63 105 67 92 71 73 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 138 75 C 149 78 157 86 159 99 C 158 107 153 110 148 106 C 144 100 141 90 138 75 Z'
                        : 'M 149 73 C 165 75 176 84 178 101 C 177 111 171 116 163 111 C 157 105 153 92 149 73 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                </G>

                {/* Chest (Pectorals) */}
                <G onPress={() => toggle('chest')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 81 77 C 90 74 101 76 108 83 L 108 113 C 97 119 82 118 76 108 C 74 97 76 86 81 77 Z'
                        : 'M 71 75 C 83 72 99 74 108 82 L 108 115 C 94 120 74 118 65 108 C 62 96 65 84 71 75 Z'
                    }
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWidthFor('chest')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 139 77 C 130 74 119 76 112 83 L 112 113 C 123 119 138 118 144 108 C 146 97 144 86 139 77 Z'
                        : 'M 149 75 C 137 72 121 74 112 82 L 112 115 C 126 120 146 118 155 108 C 158 96 155 84 149 75 Z'
                    }
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWidthFor('chest')}
                  />
                </G>

                {/* Biceps — 3 defined segments per arm (Long head, Short head, Brachialis) */}
                <G onPress={() => toggle('biceps')}>
                  {isFemale ? (
                    <>
                      <Path d="M 60 105 C 56 115 55 127 56 138 L 60 141 C 61 129 62 117 64 107 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 64 107 C 62 118 61 130 61 141 C 65 140 69 133 70 123 C 71 115 70 109 67 106 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 55 126 C 53 134 53 141 55 146 L 60 143 L 58 133 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 160 105 C 164 115 165 127 164 138 L 160 141 C 159 129 158 117 156 107 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 156 107 C 158 118 159 130 159 141 C 155 140 151 133 150 123 C 149 115 150 109 153 106 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 165 126 C 167 134 167 141 165 146 L 160 143 L 162 133 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                    </>
                  ) : (
                    <>
                      <Path d="M 42 108 C 36 120 35 133 38 144 L 45 147 C 46 134 47 121 50 110 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 50 110 C 47 122 46 135 46 147 C 52 146 57 138 59 127 C 60 118 59 111 54 109 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 36 130 C 33 138 34 146 38 151 L 44 148 L 40 138 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 178 108 C 184 120 185 133 182 144 L 175 147 C 174 134 173 121 170 110 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 170 110 C 173 122 174 135 174 147 C 168 146 163 138 161 127 C 160 118 161 111 166 109 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                      <Path d="M 184 130 C 187 138 186 146 182 151 L 176 148 L 180 138 Z" fill={fillFor('biceps')} stroke={strokeFor('biceps')} strokeWidth={strokeWidthFor('biceps')} />
                    </>
                  )}
                </G>

                {/* Core: 6-pack + Obliques */}
                <G onPress={() => toggle('core')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 78 120 L 92 124 L 93 182 L 83 176 C 85 158 83 138 78 120 Z'
                        : 'M 68 119 L 86 123 L 88 186 L 73 180 C 68 160 67 139 68 119 Z'
                    }
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 142 120 L 128 124 L 127 182 L 137 176 C 135 158 137 138 142 120 Z'
                        : 'M 152 119 L 134 123 L 132 186 L 147 180 C 152 160 153 139 152 119 Z'
                    }
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWidthFor('core')}
                  />
                  <Path d="M 93 123 C 98 121 104 121 108 124 L 108 139 C 102 141 97 140 93 137 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 127 123 C 122 121 116 121 112 124 L 112 139 C 118 141 123 140 127 137 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 93 142 C 98 144 104 144 108 143 L 108 159 C 102 161 97 160 93 157 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 127 142 C 122 144 116 144 112 143 L 112 159 C 118 161 123 160 127 157 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 94 162 C 99 164 104 164 108 163 L 108 180 C 102 182 97 179 94 175 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 126 162 C 121 164 116 164 112 163 L 112 180 C 118 182 123 179 126 175 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 95 183 L 108 185 L 108 205 L 99 196 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                  <Path d="M 125 183 L 112 185 L 112 205 L 121 196 Z" fill={fillFor('core')} stroke={strokeFor('core')} strokeWidth={strokeWidthFor('core')} />
                </G>

                {/* Legs (Quadriceps: Vastus Lateralis, Rectus Femoris, VMO) */}
                <G onPress={() => toggle('legs')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 63 206 C 57 228 60 258 70 286 L 80 286 C 77 258 78 230 82 210 Z'
                        : 'M 71 205 C 64 226 65 256 71 285 L 80 285 C 77 256 78 228 82 208 Z'
                    }
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path d="M 83 209 L 96 215 L 93 285 L 81 285 C 79 257 80 231 83 209 Z" fill={fillFor('legs')} stroke={strokeFor('legs')} strokeWidth={strokeWidthFor('legs')} />
                  <Path d="M 97 216 L 106 230 C 105 252 101 271 95 286 L 93 285 Z" fill={fillFor('legs')} stroke={strokeFor('legs')} strokeWidth={strokeWidthFor('legs')} />
                  <Path
                    d={
                      isFemale
                        ? 'M 157 206 C 163 228 160 258 150 286 L 140 286 C 143 258 142 230 138 210 Z'
                        : 'M 149 205 C 156 226 155 256 149 285 L 140 285 C 143 256 142 228 138 208 Z'
                    }
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWidthFor('legs')}
                  />
                  <Path d="M 137 209 L 124 215 L 127 285 L 139 285 C 141 257 140 231 137 209 Z" fill={fillFor('legs')} stroke={strokeFor('legs')} strokeWidth={strokeWidthFor('legs')} />
                  <Path d="M 123 216 L 114 230 C 115 252 119 271 125 286 L 127 285 Z" fill={fillFor('legs')} stroke={strokeFor('legs')} strokeWidth={strokeWidthFor('legs')} />
                </G>

                {/* Front Calves */}
                <G onPress={() => toggle('calves')}>
                  <Path d="M 73 306 C 68 324 70 348 76 368 L 87 368 C 93 348 94 324 91 306 C 85 309 78 309 73 306 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                  <Path d="M 147 306 C 152 324 150 348 144 368 L 133 368 C 127 348 126 324 129 306 C 135 309 142 309 147 306 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                </G>

                {/* ================= ATHLETIC SPORTSWEAR OVERLAY (X-RAY ON SELECT) ================= */}
                {isFemale ? (
                  <>
                    {/* Female Sports Bra — turns translucent when Chest/Core selected */}
                    <Path
                      d="M 86 73 L 94 74 L 94 90 Q 110 96 126 90 L 126 74 L 134 73 L 136 92 C 142 96 146 105 144 118 Q 110 122 76 118 C 74 105 78 96 84 92 Z"
                      fill={clothesFill}
                      fillOpacity={topOpacity}
                      stroke={clothesStroke}
                      strokeWidth={1}
                      pointerEvents="none"
                    />
                    {/* Female Athletic Shorts — turns translucent when Legs/Glutes selected */}
                    <Path
                      d="M 78 182 Q 110 186 142 182 C 152 196 161 212 161 232 L 156 250 L 114 250 L 110 232 L 106 250 L 64 250 L 59 232 C 59 212 68 196 78 182 Z"
                      fill={clothesFill}
                      fillOpacity={bottomOpacity}
                      stroke={clothesStroke}
                      strokeWidth={1}
                      pointerEvents="none"
                    />
                  </>
                ) : (
                  /* Male Athletic Shorts — turns translucent when Legs selected */
                  <Path
                    d="M 71 190 Q 110 194 149 190 L 154 224 L 152 258 L 115 258 L 110 228 L 105 258 L 68 258 L 66 224 Z"
                    fill={clothesFill}
                    fillOpacity={bottomOpacity}
                    stroke={clothesStroke}
                    strokeWidth={1}
                    pointerEvents="none"
                  />
                )}
              </>
            ) : (
              <>
                {/* Rear Deltoids */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 82 75 C 71 78 63 86 61 99 C 62 107 67 110 72 106 C 76 100 80 90 83 76 Z'
                        : 'M 71 73 C 55 75 44 84 42 101 C 43 111 49 116 57 111 C 63 105 68 92 72 75 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 138 75 C 149 78 157 86 159 99 C 158 107 153 110 148 106 C 144 100 140 90 137 76 Z'
                        : 'M 149 73 C 165 75 176 84 178 101 C 177 111 171 116 163 111 C 157 105 152 92 148 75 Z'
                    }
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWidthFor('shoulders')}
                  />
                </G>

                {/* Back: Traps + Lats + Lower Back */}
                <G onPress={() => toggle('back')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 104 60 L 116 60 L 137 77 L 125 98 L 110 128 L 95 98 L 83 77 Z'
                        : 'M 100 58 L 120 58 L 148 75 L 131 98 L 110 134 L 89 98 L 72 75 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 79 97 C 76 116 78 140 84 160 L 98 150 L 106 129 L 92 99 Z'
                        : 'M 68 95 C 61 117 64 145 75 167 L 95 154 L 106 133 L 87 99 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 141 97 C 144 116 142 140 136 160 L 122 150 L 114 129 L 128 99 Z'
                        : 'M 152 95 C 159 117 156 145 145 167 L 125 154 L 114 133 L 133 99 Z'
                    }
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWidthFor('back')}
                  />
                  <Path d="M 97 152 L 108 135 L 108 182 L 84 179 L 83 163 Z" fill={fillFor('back')} stroke={strokeFor('back')} strokeWidth={strokeWidthFor('back')} />
                  <Path d="M 123 152 L 112 135 L 112 182 L 136 179 L 137 163 Z" fill={fillFor('back')} stroke={strokeFor('back')} strokeWidth={strokeWidthFor('back')} />
                  <Path d="M 110 66 L 110 182" fill="none" stroke={fiberLine} strokeWidth={1.1} />
                </G>

                {/* Triceps — 3 defined heads per arm (Lateral, Long, Medial) */}
                <G onPress={() => toggle('triceps')}>
                  {isFemale ? (
                    <>
                      <Path d="M 60 105 C 55 115 54 127 56 137 L 61 133 L 63 108 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 64 108 L 62 133 L 68 136 C 71 126 71 115 68 107 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 56 138 L 62 134 L 67 137 L 61 148 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 160 105 C 165 115 166 127 164 137 L 159 133 L 157 108 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 156 108 L 158 133 L 152 136 C 149 126 149 115 152 107 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 164 138 L 158 134 L 153 137 L 159 148 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                    </>
                  ) : (
                    <>
                      <Path d="M 42 108 C 36 120 35 132 38 142 L 46 136 L 48 110 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 49 110 L 47 136 L 55 140 C 60 129 60 117 55 109 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 39 143 L 47 138 L 54 141 L 46 152 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 178 108 C 184 120 185 132 182 142 L 174 136 L 172 110 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 171 110 L 173 136 L 165 140 C 160 129 160 117 165 109 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                      <Path d="M 181 143 L 173 138 L 166 141 L 174 152 Z" fill={fillFor('triceps')} stroke={strokeFor('triceps')} strokeWidth={strokeWidthFor('triceps')} />
                    </>
                  )}
                </G>

                {/* Glutes */}
                <G onPress={() => toggle('glutes')}>
                  <Path
                    d={
                      isFemale
                        ? 'M 78 182 C 92 180 103 186 109 196 L 109 236 C 90 242 64 236 59 218 C 58 202 66 189 78 182 Z'
                        : 'M 74 186 C 89 184 102 188 109 198 L 109 229 C 95 234 73 230 68 216 C 67 204 69 193 74 186 Z'
                    }
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWidthFor('glutes')}
                  />
                  <Path
                    d={
                      isFemale
                        ? 'M 142 182 C 128 180 117 186 111 196 L 111 236 C 130 242 156 236 161 218 C 162 202 154 189 142 182 Z'
                        : 'M 146 186 C 131 184 118 188 111 198 L 111 229 C 125 234 147 230 152 216 C 153 204 151 193 146 186 Z'
                    }
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWidthFor('glutes')}
                  />
                </G>

                {/* Hamstrings */}
                <G onPress={() => toggle('legs')}>
                  <Path d="M 67 232 C 77 240 94 241 106 235 L 100 289 L 71 289 C 66 269 64 250 67 232 Z" fill={fillFor('legs')} stroke={strokeFor('legs')} strokeWidth={strokeWidthFor('legs')} />
                  <Path d="M 153 232 C 143 240 126 241 114 235 L 120 289 L 149 289 C 154 269 156 250 153 232 Z" fill={fillFor('legs')} stroke={strokeFor('legs')} strokeWidth={strokeWidthFor('legs')} />
                  <Path d="M 85 240 L 84 284 M 135 240 L 136 284" fill="none" stroke={fiberLine} strokeWidth={1} />
                </G>

                {/* Rear Calves */}
                <G onPress={() => toggle('calves')}>
                  <Path d="M 73 302 C 67 318 68 338 75 352 L 82 346 L 82 304 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                  <Path d="M 92 302 C 97 318 95 338 89 352 L 83 346 L 83 304 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                  <Path d="M 76 352 L 82 348 L 88 352 L 86 374 L 78 374 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                  <Path d="M 128 302 C 123 318 125 338 131 352 L 137 346 L 137 304 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                  <Path d="M 147 302 C 153 318 152 338 145 352 L 138 346 L 138 304 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                  <Path d="M 132 352 L 138 348 L 144 352 L 142 374 L 134 374 Z" fill={fillFor('calves')} stroke={strokeFor('calves')} strokeWidth={strokeWidthFor('calves')} />
                </G>

                {/* ================= ATHLETIC SPORTSWEAR OVERLAY (BACK X-RAY) ================= */}
                {isFemale ? (
                  <>
                    {/* Female Racerback Sports Bra — turns translucent when Back selected */}
                    <Path
                      d="M 88 74 L 96 74 L 106 96 L 114 96 L 124 74 L 132 74 L 132 106 L 141 112 L 140 122 Q 110 124 80 122 L 79 112 L 88 106 Z"
                      fill={clothesFill}
                      fillOpacity={topOpacity}
                      stroke={clothesStroke}
                      strokeWidth={1}
                      pointerEvents="none"
                    />
                    {/* Female Athletic Shorts — turns translucent when Glutes/Legs selected */}
                    <Path
                      d="M 78 182 Q 110 185 142 182 C 153 196 161 212 161 232 L 156 250 L 114 250 L 110 234 L 106 250 L 64 250 L 59 232 C 59 212 67 196 78 182 Z"
                      fill={clothesFill}
                      fillOpacity={bottomOpacity}
                      stroke={clothesStroke}
                      strokeWidth={1}
                      pointerEvents="none"
                    />
                  </>
                ) : (
                  /* Male Athletic Shorts — turns translucent when Glutes/Legs selected */
                  <Path
                    d="M 71 190 Q 110 194 149 190 L 154 224 L 152 258 L 115 258 L 110 228 L 105 258 L 68 258 L 66 224 Z"
                    fill={clothesFill}
                    fillOpacity={bottomOpacity}
                    stroke={clothesStroke}
                    strokeWidth={1}
                    pointerEvents="none"
                  />
                )}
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
