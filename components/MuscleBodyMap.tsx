import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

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

  // Flat-vector anatomical illustration palette
  const skinBase = '#F7C9A0';
  const skinShadow = '#E2A878';
  const skinLine = '#C8895B';
  const hairBase = '#9B7458';
  const hairShadow = '#7E5B42';
  const clothBase = '#F1F5F9';
  const clothShadow = '#CBD5E1';
  const clothStroke = '#94A3B8';

  const fiberLine = 'rgba(255,255,255,0.48)';
  const activeStroke = isDark ? '#FFFFFF' : '#0F172A';

  // X-ray reveal: clothing fades smoothly when selecting an underlying muscle group
  const topCovered =
    selectedMuscle === 'chest' || selectedMuscle === 'back';
  const bottomCovered =
    selectedMuscle === 'glutes' ||
    selectedMuscle === 'legs' ||
    selectedMuscle === 'core';

  const topOpacity = topCovered ? 0.22 : 0.96;
  const bottomOpacity = bottomCovered ? 0.22 : 0.96;

  const isSelected = (mg: MuscleGroup) => selectedMuscle === mg;
  const muscleFill = (mg: MuscleGroup) =>
    isSelected(mg) ? 'url(#activeMuscleGrad)' : 'transparent';
  const muscleStroke = (mg: MuscleGroup) =>
    isSelected(mg) ? activeStroke : 'transparent';
  const muscleStrokeW = (mg: MuscleGroup) => (isSelected(mg) ? 1.15 : 0);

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
          <Svg width={174} height={340} viewBox="0 0 220 440">
            <Defs>
              <LinearGradient id="activeMuscleGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={accent} stopOpacity="0.92" />
                <Stop offset="100%" stopColor={accent} stopOpacity="0.68" />
              </LinearGradient>
            </Defs>

            {isFemale ? (
              /* ===================== FEMALE FLAT-VECTOR MODEL ===================== */
              <G>
                {/* Back layer of bob hair (behind head & neck) */}
                <Path
                  d="M 85 52 C 83 34 93 20 110 20 C 127 20 137 34 135 52 C 136 68 134 78 124 81 L 96 81 C 86 78 84 68 85 52 Z"
                  fill={hairShadow}
                />

                {/* Full female body silhouette (slender neck, soft shoulders, hourglass waist, curved hips, graceful limbs) */}
                <Path
                  d="M 102 72 L 102 88 C 94 92 78 96 71 104 C 65 111 63 126 60 144 C 58 158 55 170 50 185 C 46 196 42 206 39 214 C 36 220 35 225 38 228 C 40 230 43 227 45 222 C 47 227 50 226 51 221 C 52 217 51 213 52 208 C 56 196 63 182 67 167 C 71 153 74 139 78 127 C 81 142 86 157 86 171 C 86 182 74 195 70 212 C 66 229 70 256 76 286 C 79 302 83 314 82 326 C 80 342 82 365 86 388 C 88 398 89 406 87 413 C 84 419 79 423 82 426 C 86 429 97 428 100 423 C 102 418 100 407 100 397 C 102 374 106 346 104 326 C 102 314 105 301 106 284 C 107 262 108 240 110 232 C 112 240 113 262 114 284 C 115 301 118 314 116 326 C 114 346 118 374 120 397 C 120 407 118 418 120 423 C 123 428 134 429 138 426 C 141 423 136 419 133 413 C 131 406 132 398 134 388 C 138 365 140 342 138 326 C 137 314 141 302 144 286 C 150 256 154 229 150 212 C 146 195 134 182 134 171 C 134 157 139 142 142 127 C 146 139 149 153 153 167 C 157 182 164 196 168 208 C 169 213 168 217 169 221 C 170 226 173 227 175 222 C 177 227 180 230 182 228 C 185 225 184 220 181 214 C 178 206 174 196 170 185 C 165 170 162 158 160 144 C 157 126 155 111 149 104 C 142 96 126 92 118 88 L 118 72 Z"
                  fill={skinBase}
                />

                {/* Subtle anatomical flat-vector shading on female skin */}
                {side === 'front' ? (
                  <G opacity={0.78}>
                    {/* Neck & collarbone shading */}
                    <Path d="M 102 74 Q 110 81 118 74 L 118 81 Q 110 87 102 81 Z" fill={skinShadow} />
                    <Path d="M 86 98 Q 98 103 108 100" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    <Path d="M 134 98 Q 122 103 112 100" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    {/* Side waist & ribcage soft shading */}
                    <Path d="M 80 140 C 86 154 89 166 86 178 C 82 166 80 152 80 140 Z" fill={skinShadow} />
                    <Path d="M 140 140 C 134 154 131 166 134 178 C 138 166 140 152 140 140 Z" fill={skinShadow} />
                    {/* Subtle navel */}
                    <Ellipse cx="110" cy="176" rx="1.6" ry="2.2" fill={skinLine} />
                    {/* Arm inner shadows */}
                    <Path d="M 69 132 L 59 166 L 64 167 L 73 134 Z" fill={skinShadow} opacity={0.6} />
                    <Path d="M 151 132 L 161 166 L 156 167 L 147 134 Z" fill={skinShadow} opacity={0.6} />
                    {/* Knee & shin shading */}
                    <Path d="M 88 318 Q 93 324 98 318" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    <Path d="M 122 318 Q 127 324 132 318" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    <Path d="M 84 334 C 85 356 89 378 92 396 L 87 396 C 83 374 81 350 84 334 Z" fill={skinShadow} opacity={0.65} />
                    <Path d="M 136 334 C 135 356 131 378 128 396 L 133 396 C 137 374 139 350 136 334 Z" fill={skinShadow} opacity={0.65} />
                  </G>
                ) : (
                  <G opacity={0.78}>
                    {/* Back spine & shoulder blades shading */}
                    <Path d="M 110 96 L 110 194" stroke={skinShadow} strokeWidth="2.4" strokeLinecap="round" />
                    <Path d="M 85 112 Q 95 128 104 126" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <Path d="M 135 112 Q 125 128 116 126" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    {/* Back of knees & calves */}
                    <Path d="M 86 322 Q 93 326 100 322" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <Path d="M 120 322 Q 127 326 134 322" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <Path d="M 86 342 Q 93 364 98 344" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <Path d="M 122 344 Q 127 364 134 342" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                  </G>
                )}

                {/* Female Head, Ears & Bob Hair */}
                <Ellipse cx="93" cy="54" rx="2.8" ry="5" fill={skinBase} />
                <Ellipse cx="127" cy="54" rx="2.8" ry="5" fill={skinBase} />
                <Path
                  d="M 94 46 C 94 34 101 28 110 28 C 119 28 126 34 126 46 C 126 60 119 73 110 74 C 101 73 94 60 94 46 Z"
                  fill={skinBase}
                />
                {side === 'front' ? (
                  <G>
                    {/* Subtle stylized face features */}
                    <Path d="M 100 47 Q 104 45.5 107 47" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path d="M 113 47 Q 116 45.5 120 47" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path d="M 110 49 L 109.2 57 Q 110 58 111 57" stroke={skinLine} strokeWidth="1.1" fill="none" strokeLinecap="round" />
                    <Path d="M 106 63 Q 110 65.5 114 63" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    {/* Front bob framing hair with center part */}
                    <Path
                      d="M 110 20 C 93 20 82 32 82 52 C 82 68 85 78 94 80 C 92 71 92 56 94 44 C 98 37 104 34 110 30 C 116 34 122 37 126 44 C 128 56 128 71 126 80 C 135 78 138 68 138 52 C 138 32 127 20 110 20 Z"
                      fill={hairBase}
                    />
                  </G>
                ) : (
                  /* Back view full smooth bob hair */
                  <Path
                    d="M 110 20 C 92 20 82 33 82 54 C 82 70 86 80 98 82 L 122 82 C 134 80 138 70 138 54 C 138 33 128 20 110 20 Z"
                    fill={hairBase}
                  />
                )}

                {/* Female White Sportswear (fades to X-ray when underlying muscle selected) */}
                {side === 'front' ? (
                  <G opacity={topOpacity}>
                    <Path
                      d="M 81 122 C 88 119 100 120 110 124 C 120 120 132 119 139 122 C 141 128 140 135 137 139 C 128 141 118 140 110 138 C 102 140 92 141 83 139 C 80 135 79 128 81 122 Z"
                      fill={clothBase}
                      stroke={clothStroke}
                      strokeWidth="0.8"
                    />
                    <Path
                      d="M 83 136 Q 96 139 110 135 Q 124 139 137 136"
                      stroke={clothShadow}
                      strokeWidth="1.6"
                      fill="none"
                    />
                  </G>
                ) : (
                  <G opacity={topOpacity}>
                    <Path
                      d="M 81 124 L 139 124 L 137 138 L 83 138 Z"
                      fill={clothBase}
                      stroke={clothStroke}
                      strokeWidth="0.8"
                    />
                  </G>
                )}

                <G opacity={bottomOpacity}>
                  <Path
                    d={
                      side === 'front'
                        ? 'M 74 196 Q 110 206 146 196 L 148 205 C 136 213 122 223 114 233 L 106 233 C 98 223 84 213 72 205 Z'
                        : 'M 74 196 Q 110 202 146 196 L 149 212 C 140 226 124 234 110 232 C 96 234 80 226 71 212 Z'
                    }
                    fill={clothBase}
                    stroke={clothStroke}
                    strokeWidth="0.8"
                  />
                  <Path
                    d="M 74 199 Q 110 208 146 199"
                    stroke={clothShadow}
                    strokeWidth="1.4"
                    fill="none"
                  />
                </G>

                {/* ===================== FEMALE INTERACTIVE MUSCLE OVERLAYS ===================== */}
                {side === 'front' ? (
                  <G>
                    {/* Shoulders */}
                    <G onPress={() => toggle('shoulders')}>
                      <Path
                        d="M 79 96 C 69 99 63 109 64 123 C 70 124 76 119 82 110 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                      <Path
                        d="M 141 96 C 151 99 157 109 156 123 C 150 124 144 119 138 110 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                    </G>

                    {/* Chest */}
                    <G onPress={() => toggle('chest')}>
                      <Path
                        d="M 81 110 C 90 106 102 108 109 114 L 109 137 C 98 140 85 139 81 132 C 79 124 80 116 81 110 Z"
                        fill={muscleFill('chest')}
                        stroke={muscleStroke('chest')}
                        strokeWidth={muscleStrokeW('chest')}
                      />
                      <Path
                        d="M 139 110 C 130 106 118 108 111 114 L 111 137 C 122 140 135 139 139 132 C 141 124 140 116 139 110 Z"
                        fill={muscleFill('chest')}
                        stroke={muscleStroke('chest')}
                        strokeWidth={muscleStrokeW('chest')}
                      />
                      {isSelected('chest') && (
                        <>
                          <Path d="M 84 124 Q 96 126 107 123" stroke={fiberLine} strokeWidth="0.85" fill="none" />
                          <Path d="M 136 124 Q 124 126 113 123" stroke={fiberLine} strokeWidth="0.85" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Biceps (3 defined segments: cabeza larga, corta y braquial) */}
                    <G onPress={() => toggle('biceps')}>
                      <Path
                        d="M 64 124 C 60 139 58 153 58 164 C 63 165 68 161 72 152 C 75 142 75 131 73 124 Z"
                        fill={muscleFill('biceps')}
                        stroke={muscleStroke('biceps')}
                        strokeWidth={muscleStrokeW('biceps')}
                      />
                      <Path
                        d="M 156 124 C 160 139 162 153 162 164 C 157 165 152 161 148 152 C 145 142 145 131 147 124 Z"
                        fill={muscleFill('biceps')}
                        stroke={muscleStroke('biceps')}
                        strokeWidth={muscleStrokeW('biceps')}
                      />
                      {isSelected('biceps') && (
                        <>
                          <Path d="M 68 126 L 64 162" stroke={fiberLine} strokeWidth="0.85" />
                          <Path d="M 152 126 L 156 162" stroke={fiberLine} strokeWidth="0.85" />
                        </>
                      )}
                    </G>

                    {/* Core */}
                    <G onPress={() => toggle('core')}>
                      <Path
                        d="M 86 142 L 134 142 C 134 160 133 174 134 196 L 110 218 L 86 196 C 87 174 86 160 86 142 Z"
                        fill={muscleFill('core')}
                        stroke={muscleStroke('core')}
                        strokeWidth={muscleStrokeW('core')}
                      />
                      {isSelected('core') && (
                        <>
                          <Path d="M 110 144 L 110 214" stroke={fiberLine} strokeWidth="0.9" />
                          <Path d="M 94 156 L 126 156" stroke={fiberLine} strokeWidth="0.85" />
                          <Path d="M 93 171 L 127 171" stroke={fiberLine} strokeWidth="0.85" />
                          <Path d="M 95 186 L 125 186" stroke={fiberLine} strokeWidth="0.85" />
                        </>
                      )}
                    </G>

                    {/* Legs (Quadriceps) */}
                    <G onPress={() => toggle('legs')}>
                      <Path
                        d="M 73 212 C 69 242 75 280 83 314 C 91 317 98 316 103 310 C 106 280 107 248 106 232 C 95 224 83 217 73 212 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                      <Path
                        d="M 147 212 C 151 242 145 280 137 314 C 129 317 122 316 117 310 C 114 280 113 248 114 232 C 125 224 137 217 147 212 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                      {isSelected('legs') && (
                        <>
                          <Path d="M 88 226 L 91 310" stroke={fiberLine} strokeWidth="0.85" />
                          <Path d="M 132 226 L 129 310" stroke={fiberLine} strokeWidth="0.85" />
                        </>
                      )}
                    </G>

                    {/* Calves */}
                    <G onPress={() => toggle('calves')}>
                      <Path
                        d="M 83 332 C 81 352 84 374 88 394 L 98 394 C 101 372 103 350 102 332 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                      <Path
                        d="M 137 332 C 139 352 136 374 132 394 L 122 394 C 119 372 117 350 118 332 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                    </G>
                  </G>
                ) : (
                  <G>
                    {/* Back Shoulders */}
                    <G onPress={() => toggle('shoulders')}>
                      <Path
                        d="M 79 96 C 69 99 63 109 64 123 C 70 124 76 119 82 110 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                      <Path
                        d="M 141 96 C 151 99 157 109 156 123 C 150 124 144 119 138 110 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                    </G>

                    {/* Back (Traps + Lats + Lower Back) */}
                    <G onPress={() => toggle('back')}>
                      <Path
                        d="M 101 88 L 119 88 L 140 106 C 141 132 136 164 133 190 L 110 198 L 87 190 C 84 164 79 132 80 106 Z"
                        fill={muscleFill('back')}
                        stroke={muscleStroke('back')}
                        strokeWidth={muscleStrokeW('back')}
                      />
                      {isSelected('back') && (
                        <>
                          <Path d="M 110 92 L 110 194" stroke={fiberLine} strokeWidth="0.95" />
                          <Path d="M 85 124 Q 98 134 110 144 Q 122 134 135 124" stroke={fiberLine} strokeWidth="0.85" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Triceps (3 heads) */}
                    <G onPress={() => toggle('triceps')}>
                      <Path
                        d="M 64 124 C 60 139 58 153 58 164 C 63 165 68 161 72 152 C 75 142 75 131 73 124 Z"
                        fill={muscleFill('triceps')}
                        stroke={muscleStroke('triceps')}
                        strokeWidth={muscleStrokeW('triceps')}
                      />
                      <Path
                        d="M 156 124 C 160 139 162 153 162 164 C 157 165 152 161 148 152 C 145 142 145 131 147 124 Z"
                        fill={muscleFill('triceps')}
                        stroke={muscleStroke('triceps')}
                        strokeWidth={muscleStrokeW('triceps')}
                      />
                      {isSelected('triceps') && (
                        <>
                          <Path d="M 68 126 Q 64 144 65 162" stroke={fiberLine} strokeWidth="0.85" fill="none" />
                          <Path d="M 152 126 Q 156 144 155 162" stroke={fiberLine} strokeWidth="0.85" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Glutes */}
                    <G onPress={() => toggle('glutes')}>
                      <Path
                        d="M 74 196 C 68 214 70 232 82 242 C 94 248 106 244 109 233 L 109 200 Z"
                        fill={muscleFill('glutes')}
                        stroke={muscleStroke('glutes')}
                        strokeWidth={muscleStrokeW('glutes')}
                      />
                      <Path
                        d="M 146 196 C 152 214 150 232 138 242 C 126 248 114 244 111 233 L 111 200 Z"
                        fill={muscleFill('glutes')}
                        stroke={muscleStroke('glutes')}
                        strokeWidth={muscleStrokeW('glutes')}
                      />
                    </G>

                    {/* Hamstrings (Legs Back) */}
                    <G onPress={() => toggle('legs')}>
                      <Path
                        d="M 74 238 C 75 268 79 296 84 318 L 102 318 C 105 292 106 266 106 242 C 96 248 84 246 74 238 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                      <Path
                        d="M 146 238 C 145 268 141 296 136 318 L 118 318 C 115 292 114 266 114 242 C 124 248 136 246 146 238 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                    </G>

                    {/* Calves Back */}
                    <G onPress={() => toggle('calves')}>
                      <Path
                        d="M 83 330 C 80 352 84 374 88 396 L 98 396 C 102 374 104 352 102 330 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                      <Path
                        d="M 137 330 C 140 352 136 374 132 396 L 122 396 C 118 374 116 352 118 330 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                      {isSelected('calves') && (
                        <>
                          <Path d="M 92 334 L 93 376" stroke={fiberLine} strokeWidth="0.85" />
                          <Path d="M 128 334 L 127 376" stroke={fiberLine} strokeWidth="0.85" />
                        </>
                      )}
                    </G>
                  </G>
                )}
              </G>
            ) : (
              /* ===================== MALE FLAT-VECTOR MODEL ===================== */
              <G>
                {/* Full male body silhouette (broad shoulders, muscular arms/torso, athletic waist, strong legs) */}
                <Path
                  d="M 98 64 L 98 82 C 86 87 64 90 55 100 C 48 109 47 124 47 142 C 47 156 45 168 44 184 C 44 196 45 207 45 215 C 45 221 48 228 52 232 C 55 234 58 232 58 228 C 58 224 57 220 58 216 C 60 220 63 221 64 217 C 64 211 61 204 60 198 C 62 184 65 170 67 156 C 69 144 71 134 73 126 C 75 144 77 166 78 188 C 75 204 71 224 72 252 C 73 276 77 298 79 316 C 78 336 79 362 84 388 C 86 398 87 407 85 414 C 81 420 75 424 79 428 C 84 431 98 430 101 424 C 103 418 101 407 101 396 C 104 372 107 346 104 322 C 102 310 105 296 106 276 C 107 258 108 242 110 234 C 112 242 113 258 114 276 C 115 296 118 310 116 322 C 113 346 116 372 119 396 C 119 407 117 418 119 424 C 122 430 136 431 141 428 C 145 424 139 420 135 414 C 133 407 134 398 136 388 C 141 362 142 336 141 316 C 143 298 147 276 148 252 C 149 224 145 204 142 188 C 143 166 145 144 147 126 C 149 134 151 144 153 156 C 155 170 158 184 160 198 C 159 204 156 211 156 217 C 157 221 160 220 162 216 C 163 220 162 224 162 228 C 162 232 165 234 168 232 C 172 228 175 221 175 215 C 175 207 176 196 176 184 C 175 168 173 156 173 142 C 173 124 172 109 165 100 C 156 90 134 87 122 82 L 122 64 Z"
                  fill={skinBase}
                />

                {/* Subtle anatomical flat-vector shading on male skin */}
                {side === 'front' ? (
                  <G opacity={0.8}>
                    {/* Neck & clavicles */}
                    <Path d="M 98 66 Q 110 74 122 66 L 122 75 Q 110 82 98 75 Z" fill={skinShadow} />
                    <Path d="M 78 94 Q 94 100 108 96" stroke={skinShadow} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <Path d="M 142 94 Q 126 100 112 96" stroke={skinShadow} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    {/* Pec lower contour & chest shadow */}
                    <Path d="M 76 128 Q 92 137 108 131" stroke={skinShadow} strokeWidth="2.6" fill="none" strokeLinecap="round" />
                    <Path d="M 144 128 Q 128 137 112 131" stroke={skinShadow} strokeWidth="2.6" fill="none" strokeLinecap="round" />
                    {/* Subtle abs & side torso shading */}
                    <Path d="M 76 138 C 82 154 84 172 82 188 C 78 174 75 156 76 138 Z" fill={skinShadow} opacity={0.65} />
                    <Path d="M 144 138 C 138 154 136 172 138 188 C 142 174 145 156 144 138 Z" fill={skinShadow} opacity={0.65} />
                    <Path d="M 96 154 L 106 154 M 114 154 L 124 154 M 97 168 L 106 168 M 114 168 L 123 168" stroke={skinShadow} strokeWidth="1.8" strokeLinecap="round" />
                    <Circle cx="110" cy="180" r="1.8" fill={skinLine} />
                    {/* Deltoid / bicep / forearm shadows */}
                    <Path d="M 50 118 Q 60 125 69 120" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    <Path d="M 170 118 Q 160 125 151 120" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    <Path d="M 52 162 Q 59 166 64 160" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <Path d="M 168 162 Q 161 166 156 160" stroke={skinShadow} strokeWidth="2" fill="none" strokeLinecap="round" />
                    {/* Knees & shins */}
                    <Path d="M 85 316 Q 92 323 100 316" stroke={skinShadow} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <Path d="M 120 316 Q 128 323 135 316" stroke={skinShadow} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <Path d="M 81 334 C 83 358 87 380 90 398 L 85 398 C 81 376 79 352 81 334 Z" fill={skinShadow} opacity={0.65} />
                    <Path d="M 139 334 C 137 358 133 380 130 398 L 135 398 C 139 376 141 352 139 334 Z" fill={skinShadow} opacity={0.65} />
                  </G>
                ) : (
                  <G opacity={0.8}>
                    {/* Male back traps, scapulae & spine shading */}
                    <Path d="M 110 88 L 110 192" stroke={skinShadow} strokeWidth="2.8" strokeLinecap="round" />
                    <Path d="M 78 112 Q 92 130 105 128" stroke={skinShadow} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <Path d="M 142 112 Q 128 130 115 128" stroke={skinShadow} strokeWidth="2.4" fill="none" strokeLinecap="round" />
                    <Path d="M 84 320 Q 92 325 100 320" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                    <Path d="M 120 320 Q 128 325 136 320" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  </G>
                )}

                {/* Male Head, Ears & Short Cropped Hair */}
                <Ellipse cx="90" cy="46" rx="3.2" ry="5.5" fill={skinBase} />
                <Ellipse cx="130" cy="46" rx="3.2" ry="5.5" fill={skinBase} />
                <Path
                  d="M 91 36 C 91 22 99 16 110 16 C 121 16 129 22 129 36 C 129 52 122 67 110 68 C 98 67 91 52 91 36 Z"
                  fill={skinBase}
                />
                {side === 'front' ? (
                  <G>
                    {/* Subtle stylized face features */}
                    <Path d="M 98 38 L 106 38.5" stroke={skinLine} strokeWidth="1.5" strokeLinecap="round" />
                    <Path d="M 114 38.5 L 122 38" stroke={skinLine} strokeWidth="1.5" strokeLinecap="round" />
                    <Path d="M 110 41 L 109.2 50 Q 110 51.5 111.2 50" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path d="M 105 56 Q 110 58 115 56" stroke={skinLine} strokeWidth="1.3" fill="none" strokeLinecap="round" />
                    {/* Short cropped hair */}
                    <Path
                      d="M 90 36 C 89 21 97 14 110 14 C 123 14 131 21 130 36 L 127 40 C 126 32 123 28 110 28 C 97 28 94 32 93 40 Z"
                      fill={hairBase}
                    />
                  </G>
                ) : (
                  /* Back view cropped hair */
                  <Path
                    d="M 90 38 C 89 20 97 14 110 14 C 123 14 131 20 130 38 C 129 48 125 56 121 59 L 99 59 C 95 56 91 48 90 38 Z"
                    fill={hairBase}
                  />
                )}

                {/* Male White Athletic Briefs (fades to X-ray when underlying muscle selected) */}
                <G opacity={bottomOpacity}>
                  <Path
                    d="M 76 192 Q 110 198 144 192 L 147 224 C 136 226 124 228 116 234 L 104 234 C 96 228 84 226 73 224 Z"
                    fill={clothBase}
                    stroke={clothStroke}
                    strokeWidth="0.85"
                  />
                  <Path
                    d="M 76 196 Q 110 202 144 196"
                    stroke={clothShadow}
                    strokeWidth="1.8"
                    fill="none"
                  />
                </G>

                {/* ===================== MALE INTERACTIVE MUSCLE OVERLAYS ===================== */}
                {side === 'front' ? (
                  <G>
                    {/* Shoulders */}
                    <G onPress={() => toggle('shoulders')}>
                      <Path
                        d="M 74 90 C 60 93 49 103 48 122 C 56 124 65 119 74 109 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                      <Path
                        d="M 146 90 C 160 93 171 103 172 122 C 164 124 155 119 146 109 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                    </G>

                    {/* Chest */}
                    <G onPress={() => toggle('chest')}>
                      <Path
                        d="M 74 104 C 86 98 100 100 109 107 L 109 133 C 96 138 78 135 73 125 C 71 117 72 110 74 104 Z"
                        fill={muscleFill('chest')}
                        stroke={muscleStroke('chest')}
                        strokeWidth={muscleStrokeW('chest')}
                      />
                      <Path
                        d="M 146 104 C 134 98 120 100 111 107 L 111 133 C 124 138 142 135 147 125 C 149 117 148 110 146 104 Z"
                        fill={muscleFill('chest')}
                        stroke={muscleStroke('chest')}
                        strokeWidth={muscleStrokeW('chest')}
                      />
                      {isSelected('chest') && (
                        <>
                          <Path d="M 78 118 Q 92 122 106 118" stroke={fiberLine} strokeWidth="0.9" fill="none" />
                          <Path d="M 142 118 Q 128 122 114 118" stroke={fiberLine} strokeWidth="0.9" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Biceps (3 defined segments) */}
                    <G onPress={() => toggle('biceps')}>
                      <Path
                        d="M 48 123 C 45 138 45 153 47 164 C 54 166 61 161 66 151 C 69 140 69 130 67 122 Z"
                        fill={muscleFill('biceps')}
                        stroke={muscleStroke('biceps')}
                        strokeWidth={muscleStrokeW('biceps')}
                      />
                      <Path
                        d="M 172 123 C 175 138 175 153 173 164 C 166 166 159 161 154 151 C 151 140 151 130 153 122 Z"
                        fill={muscleFill('biceps')}
                        stroke={muscleStroke('biceps')}
                        strokeWidth={muscleStrokeW('biceps')}
                      />
                      {isSelected('biceps') && (
                        <>
                          <Path d="M 56 124 L 54 162" stroke={fiberLine} strokeWidth="0.9" />
                          <Path d="M 164 124 L 166 162" stroke={fiberLine} strokeWidth="0.9" />
                        </>
                      )}
                    </G>

                    {/* Core */}
                    <G onPress={() => toggle('core')}>
                      <Path
                        d="M 80 136 L 140 136 L 139 194 L 110 214 L 81 194 Z"
                        fill={muscleFill('core')}
                        stroke={muscleStroke('core')}
                        strokeWidth={muscleStrokeW('core')}
                      />
                      {isSelected('core') && (
                        <>
                          <Path d="M 110 138 L 110 210" stroke={fiberLine} strokeWidth="0.95" />
                          <Path d="M 90 152 L 130 152" stroke={fiberLine} strokeWidth="0.9" />
                          <Path d="M 90 168 L 130 168" stroke={fiberLine} strokeWidth="0.9" />
                          <Path d="M 92 184 L 128 184" stroke={fiberLine} strokeWidth="0.9" />
                        </>
                      )}
                    </G>

                    {/* Legs (Quadriceps) */}
                    <G onPress={() => toggle('legs')}>
                      <Path
                        d="M 74 220 C 71 252 75 286 81 314 C 89 318 98 316 103 310 C 106 282 107 252 106 232 C 95 228 83 224 74 220 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                      <Path
                        d="M 146 220 C 149 252 145 286 139 314 C 131 318 122 316 117 310 C 114 282 113 252 114 232 C 125 228 137 224 146 220 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                      {isSelected('legs') && (
                        <>
                          <Path d="M 89 230 L 90 310" stroke={fiberLine} strokeWidth="0.9" />
                          <Path d="M 131 230 L 130 310" stroke={fiberLine} strokeWidth="0.9" />
                        </>
                      )}
                    </G>

                    {/* Calves */}
                    <G onPress={() => toggle('calves')}>
                      <Path
                        d="M 80 330 C 78 352 81 376 86 396 L 99 396 C 103 374 105 352 103 330 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                      <Path
                        d="M 140 330 C 142 352 139 376 134 396 L 121 396 C 117 374 115 352 117 330 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                    </G>
                  </G>
                ) : (
                  <G>
                    {/* Back Shoulders */}
                    <G onPress={() => toggle('shoulders')}>
                      <Path
                        d="M 74 90 C 60 93 49 103 48 122 C 56 124 65 119 74 109 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                      <Path
                        d="M 146 90 C 160 93 171 103 172 122 C 164 124 155 119 146 109 Z"
                        fill={muscleFill('shoulders')}
                        stroke={muscleStroke('shoulders')}
                        strokeWidth={muscleStrokeW('shoulders')}
                      />
                    </G>

                    {/* Back (Traps + Lats + Lower Back) */}
                    <G onPress={() => toggle('back')}>
                      <Path
                        d="M 98 82 L 122 82 L 147 104 C 147 132 143 164 140 190 L 110 198 L 80 190 C 77 164 73 132 73 104 Z"
                        fill={muscleFill('back')}
                        stroke={muscleStroke('back')}
                        strokeWidth={muscleStrokeW('back')}
                      />
                      {isSelected('back') && (
                        <>
                          <Path d="M 110 86 L 110 194" stroke={fiberLine} strokeWidth="0.95" />
                          <Path d="M 79 124 Q 95 136 110 146 Q 125 136 141 124" stroke={fiberLine} strokeWidth="0.9" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Triceps */}
                    <G onPress={() => toggle('triceps')}>
                      <Path
                        d="M 48 123 C 45 138 45 153 47 164 C 54 166 61 161 66 151 C 69 140 69 130 67 122 Z"
                        fill={muscleFill('triceps')}
                        stroke={muscleStroke('triceps')}
                        strokeWidth={muscleStrokeW('triceps')}
                      />
                      <Path
                        d="M 172 123 C 175 138 175 153 173 164 C 166 166 159 161 154 151 C 151 140 151 130 153 122 Z"
                        fill={muscleFill('triceps')}
                        stroke={muscleStroke('triceps')}
                        strokeWidth={muscleStrokeW('triceps')}
                      />
                      {isSelected('triceps') && (
                        <>
                          <Path d="M 56 124 Q 54 144 55 162" stroke={fiberLine} strokeWidth="0.9" fill="none" />
                          <Path d="M 164 124 Q 166 144 165 162" stroke={fiberLine} strokeWidth="0.9" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Glutes */}
                    <G onPress={() => toggle('glutes')}>
                      <Path
                        d="M 76 194 C 71 212 72 228 82 238 C 94 244 106 240 109 230 L 109 196 Z"
                        fill={muscleFill('glutes')}
                        stroke={muscleStroke('glutes')}
                        strokeWidth={muscleStrokeW('glutes')}
                      />
                      <Path
                        d="M 144 194 C 149 212 148 228 138 238 C 126 244 114 240 111 230 L 111 196 Z"
                        fill={muscleFill('glutes')}
                        stroke={muscleStroke('glutes')}
                        strokeWidth={muscleStrokeW('glutes')}
                      />
                    </G>

                    {/* Hamstrings (Legs Back) */}
                    <G onPress={() => toggle('legs')}>
                      <Path
                        d="M 74 236 C 74 266 78 294 82 316 L 102 316 C 105 290 106 264 106 240 C 96 244 84 242 74 236 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                      <Path
                        d="M 146 236 C 146 266 142 294 138 316 L 118 316 C 115 290 114 264 114 240 C 124 244 136 242 146 236 Z"
                        fill={muscleFill('legs')}
                        stroke={muscleStroke('legs')}
                        strokeWidth={muscleStrokeW('legs')}
                      />
                    </G>

                    {/* Calves Back */}
                    <G onPress={() => toggle('calves')}>
                      <Path
                        d="M 80 330 C 78 352 81 376 86 396 L 99 396 C 103 374 105 352 103 330 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                      <Path
                        d="M 140 330 C 142 352 139 376 134 396 L 121 396 C 117 374 115 352 117 330 Z"
                        fill={muscleFill('calves')}
                        stroke={muscleStroke('calves')}
                        strokeWidth={muscleStrokeW('calves')}
                      />
                      {isSelected('calves') && (
                        <>
                          <Path d="M 91 334 L 92 376" stroke={fiberLine} strokeWidth="0.9" />
                          <Path d="M 129 334 L 128 376" stroke={fiberLine} strokeWidth="0.9" />
                        </>
                      )}
                    </G>
                  </G>
                )}
              </G>
            )}
          </Svg>
        </View>

        <View style={styles.chipCol}>
          <Pressable
            onPress={() => onSelectMuscle('all')}
            style={[
              styles.chip,
              {
                backgroundColor:
                  selectedMuscle === 'all' ? accent : theme.inputBg,
                borderColor:
                  selectedMuscle === 'all' ? accent : theme.cardBorder,
              },
            ]}>
            <Text
              style={[
                styles.chipText,
                {
                  color: selectedMuscle === 'all' ? '#FFFFFF' : theme.text,
                },
              ]}>
              Todos
            </Text>
          </Pressable>
          {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((mg) => {
            const active = selectedMuscle === mg;
            return (
              <Pressable
                key={mg}
                onPress={() => toggle(mg)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? accent : theme.inputBg,
                    borderColor: active ? accent : theme.cardBorder,
                  },
                ]}>
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? '#FFFFFF' : theme.text },
                  ]}
                  numberOfLines={1}>
                  {MUSCLE_GROUP_LABELS[mg].es}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  sideToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  sideBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sideText: {
    fontSize: 12,
    fontWeight: '600',
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCol: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
