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

  // Flat-vector anatomical illustration palette with sharper muscle definition
  const skinBase = '#F7C9A0';
  const skinShadow = '#D99563';
  const skinLine = '#A86438';
  const muscleContour = '#9A582E';
  const hairBase = '#9B7458';
  const hairShadow = '#7E5B42';
  const clothBase = '#F1F5F9';
  const clothShadow = '#CBD5E1';
  const clothStroke = '#94A3B8';

  const fiberLine = 'rgba(255,255,255,0.78)';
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
  const muscleStrokeW = (mg: MuscleGroup) => (isSelected(mg) ? 1.45 : 0);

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
                <Stop offset="0%" stopColor={accent} stopOpacity="0.94" />
                <Stop offset="100%" stopColor={accent} stopOpacity="0.72" />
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

                {/* Full female body silhouette */}
                <Path
                  d="M 102 72 L 102 88 C 94 92 78 96 71 104 C 65 111 63 126 60 144 C 58 158 55 170 50 185 C 46 196 42 206 39 214 C 36 220 35 225 38 228 C 40 230 43 227 45 222 C 47 227 50 226 51 221 C 52 217 51 213 52 208 C 56 196 63 182 67 167 C 71 153 74 139 78 127 C 81 142 86 157 86 171 C 86 182 74 195 70 212 C 66 229 70 256 76 286 C 79 302 83 314 82 326 C 80 342 82 365 86 388 C 88 398 89 406 87 413 C 84 419 79 423 82 426 C 86 429 97 428 100 423 C 102 418 100 407 100 397 C 102 374 106 346 104 326 C 102 314 105 301 106 284 C 107 262 108 240 110 232 C 112 240 113 262 114 284 C 115 301 118 314 116 326 C 114 346 118 374 120 397 C 120 407 118 418 120 423 C 123 428 134 429 138 426 C 141 423 136 419 133 413 C 131 406 132 398 134 388 C 138 365 140 342 138 326 C 137 314 141 302 144 286 C 150 256 154 229 150 212 C 146 195 134 182 134 171 C 134 157 139 142 142 127 C 146 139 149 153 153 167 C 157 182 164 196 168 208 C 169 213 168 217 169 221 C 170 226 173 227 175 222 C 177 227 180 230 182 228 C 185 225 184 220 181 214 C 178 206 174 196 170 185 C 165 170 162 158 160 144 C 157 126 155 111 149 104 C 142 96 126 92 118 88 L 118 72 Z"
                  fill={skinBase}
                  stroke={skinLine}
                  strokeWidth="0.7"
                />

                {/* Marked anatomical muscle lines on female skin */}
                {side === 'front' ? (
                  <G>
                    {/* Neck, traps & clavicles */}
                    <Path d="M 102 74 Q 110 81 118 74 L 118 82 Q 110 88 102 82 Z" fill={skinShadow} />
                    <Path d="M 105 78 L 103 95 M 115 78 L 117 95" stroke={muscleContour} strokeWidth="1.15" strokeLinecap="round" opacity={0.75} />
                    <Path d="M 84 99 Q 97 104 108 100" stroke={muscleContour} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <Path d="M 136 99 Q 123 104 112 100" stroke={muscleContour} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    {/* Deltoid caps */}
                    <Path d="M 78 102 C 72 110 68 119 65 125" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <Path d="M 142 102 C 148 110 152 119 155 125" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    {/* Biceps & forearm definition */}
                    <Path d="M 68 128 C 65 140 63 152 62 162" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" />
                    <Path d="M 152 128 C 155 140 157 152 158 162" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" />
                    <Path d="M 60 166 Q 63 170 67 166 M 160 166 Q 157 170 153 166" stroke={muscleContour} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    {/* Core: linea alba, toned abs & obliques */}
                    <Path d="M 81 140 C 87 154 90 167 87 182 C 83 168 80 154 81 140 Z" fill={skinShadow} opacity={0.7} />
                    <Path d="M 139 140 C 133 154 130 167 133 182 C 137 168 140 154 139 140 Z" fill={skinShadow} opacity={0.7} />
                    <Path d="M 110 142 L 110 194" stroke={muscleContour} strokeWidth="1.35" strokeLinecap="round" opacity={0.85} />
                    <Path d="M 96 144 C 95 162 96 178 100 194 M 124 144 C 125 162 124 178 120 194" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" opacity={0.8} />
                    <Path d="M 98 156 Q 104 158 108 156 M 112 156 Q 116 158 122 156" stroke={muscleContour} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity={0.75} />
                    <Path d="M 98 169 Q 104 171 108 169 M 112 169 Q 116 171 122 169" stroke={muscleContour} strokeWidth="1.2" fill="none" strokeLinecap="round" opacity={0.75} />
                    <Ellipse cx="110" cy="176" rx="1.7" ry="2.3" fill={muscleContour} />
                    {/* Quads (rectus femoris, vastus lateralis & medialis) */}
                    <Path d="M 83 224 C 81 254 84 282 88 308" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" opacity={0.82} />
                    <Path d="M 97 234 C 96 262 96 286 98 308" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" opacity={0.78} />
                    <Path d="M 137 224 C 139 254 136 282 132 308" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" opacity={0.82} />
                    <Path d="M 123 234 C 124 262 124 286 122 308" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" opacity={0.78} />
                    {/* Knees & calves */}
                    <Path d="M 87 315 Q 93 323 99 315 M 89 325 Q 93 328 97 325" stroke={muscleContour} strokeWidth="1.4" fill="none" strokeLinecap="round" />
                    <Path d="M 121 315 Q 127 323 133 315 M 123 325 Q 127 328 131 325" stroke={muscleContour} strokeWidth="1.4" fill="none" strokeLinecap="round" />
                    <Path d="M 84 334 C 86 356 90 378 93 396" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" opacity={0.75} />
                    <Path d="M 136 334 C 134 356 130 378 127 396" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" opacity={0.75} />
                  </G>
                ) : (
                  <G>
                    {/* Traps, scapulae, lats & spinal erectors */}
                    <Path d="M 110 92 L 110 198" stroke={muscleContour} strokeWidth="1.8" strokeLinecap="round" />
                    <Path d="M 101 92 Q 92 104 82 108 M 119 92 Q 128 104 138 108" stroke={muscleContour} strokeWidth="1.4" fill="none" strokeLinecap="round" />
                    <Path d="M 84 114 Q 95 130 105 128 M 136 114 Q 125 130 115 128" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <Path d="M 84 142 C 91 154 98 164 106 172 M 136 142 C 129 154 122 164 114 172" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" opacity={0.85} />
                    <Path d="M 103 162 L 104 192 M 117 162 L 116 192" stroke={muscleContour} strokeWidth="1.25" strokeLinecap="round" opacity={0.8} />
                    {/* Rear delts & triceps horseshoe */}
                    <Path d="M 76 104 Q 70 116 65 124 M 144 104 Q 150 116 155 124" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" />
                    <Path d="M 67 128 Q 62 145 64 160 M 153 128 Q 158 145 156 160" stroke={muscleContour} strokeWidth="1.4" fill="none" strokeLinecap="round" />
                    {/* Glute fold & hamstrings */}
                    <Path d="M 78 236 Q 94 246 109 234 M 142 236 Q 126 246 111 234" stroke={muscleContour} strokeWidth="1.65" fill="none" strokeLinecap="round" />
                    <Path d="M 88 248 L 91 312 M 132 248 L 129 312" stroke={muscleContour} strokeWidth="1.4" strokeLinecap="round" opacity={0.8} />
                    {/* Back of knees & gastrocnemius calves */}
                    <Path d="M 85 322 Q 93 326 101 322 M 119 322 Q 127 326 135 322" stroke={muscleContour} strokeWidth="1.35" fill="none" strokeLinecap="round" />
                    <Path d="M 86 338 Q 92 364 98 340 M 92 340 L 93 374" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" />
                    <Path d="M 134 338 Q 128 364 122 340 M 128 340 L 127 374" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" />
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
                    <Path d="M 100 47 Q 104 45.5 107 47" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path d="M 113 47 Q 116 45.5 120 47" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path d="M 110 49 L 109.2 57 Q 110 58 111 57" stroke={skinLine} strokeWidth="1.1" fill="none" strokeLinecap="round" />
                    <Path d="M 106 63 Q 110 65.5 114 63" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path
                      d="M 110 20 C 93 20 82 32 82 52 C 82 68 85 78 94 80 C 92 71 92 56 94 44 C 98 37 104 34 110 30 C 116 34 122 37 126 44 C 128 56 128 71 126 80 C 135 78 138 68 138 52 C 138 32 127 20 110 20 Z"
                      fill={hairBase}
                    />
                  </G>
                ) : (
                  <Path
                    d="M 110 20 C 92 20 82 33 82 54 C 82 70 86 80 98 82 L 122 82 C 134 80 138 70 138 54 C 138 33 128 20 110 20 Z"
                    fill={hairBase}
                  />
                )}

                {/* Female White Sportswear (X-ray fades on selection) */}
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
                      {isSelected('shoulders') && (
                        <>
                          <Path d="M 74 101 Q 70 112 69 121 M 146 101 Q 150 112 151 121" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                        </>
                      )}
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
                          <Path d="M 83 118 Q 96 120 107 117 M 84 128 Q 96 131 107 127" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                          <Path d="M 137 118 Q 124 120 113 117 M 136 128 Q 124 131 113 127" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Biceps */}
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
                          <Path d="M 68 126 L 64 162 M 63 144 Q 67 148 70 144" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                          <Path d="M 152 126 L 156 162 M 157 144 Q 153 148 150 144" stroke={fiberLine} strokeWidth="1.2" fill="none" />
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
                          <Path d="M 110 144 L 110 214" stroke={fiberLine} strokeWidth="1.35" />
                          <Path d="M 97 144 L 97 202 M 123 144 L 123 202" stroke={fiberLine} strokeWidth="1.15" />
                          <Path d="M 94 156 L 126 156 M 93 171 L 127 171 M 95 186 L 125 186" stroke={fiberLine} strokeWidth="1.2" />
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
                          <Path d="M 85 224 L 88 310 M 96 234 L 97 308" stroke={fiberLine} strokeWidth="1.2" />
                          <Path d="M 135 224 L 132 310 M 124 234 L 123 308" stroke={fiberLine} strokeWidth="1.2" />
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
                      {isSelected('calves') && (
                        <>
                          <Path d="M 92 336 L 93 386 M 128 336 L 127 386" stroke={fiberLine} strokeWidth="1.2" />
                        </>
                      )}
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

                    {/* Back */}
                    <G onPress={() => toggle('back')}>
                      <Path
                        d="M 101 88 L 119 88 L 140 106 C 141 132 136 164 133 190 L 110 198 L 87 190 C 84 164 79 132 80 106 Z"
                        fill={muscleFill('back')}
                        stroke={muscleStroke('back')}
                        strokeWidth={muscleStrokeW('back')}
                      />
                      {isSelected('back') && (
                        <>
                          <Path d="M 110 92 L 110 194" stroke={fiberLine} strokeWidth="1.35" />
                          <Path d="M 85 118 Q 98 130 110 138 Q 122 130 135 118" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                          <Path d="M 86 144 Q 98 158 110 166 Q 122 158 134 144" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Triceps */}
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
                          <Path d="M 68 126 Q 63 144 65 162 M 152 126 Q 157 144 155 162" stroke={fiberLine} strokeWidth="1.2" fill="none" />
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
                      {isSelected('glutes') && (
                        <>
                          <Path d="M 78 218 Q 92 228 106 220 M 142 218 Q 128 228 114 220" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Hamstrings */}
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
                      {isSelected('legs') && (
                        <>
                          <Path d="M 88 246 L 91 314 M 132 246 L 129 314" stroke={fiberLine} strokeWidth="1.2" />
                        </>
                      )}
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
                          <Path d="M 92 334 L 93 378 M 86 356 Q 92 364 98 356" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                          <Path d="M 128 334 L 127 378 M 122 356 Q 128 364 134 356" stroke={fiberLine} strokeWidth="1.2" fill="none" />
                        </>
                      )}
                    </G>
                  </G>
                )}
              </G>
            ) : (
              /* ===================== MALE FLAT-VECTOR MODEL ===================== */
              <G>
                {/* Full male body silhouette */}
                <Path
                  d="M 98 64 L 98 82 C 86 87 64 90 55 100 C 48 109 47 124 47 142 C 47 156 45 168 44 184 C 44 196 45 207 45 215 C 45 221 48 228 52 232 C 55 234 58 232 58 228 C 58 224 57 220 58 216 C 60 220 63 221 64 217 C 64 211 61 204 60 198 C 62 184 65 170 67 156 C 69 144 71 134 73 126 C 75 144 77 166 78 188 C 75 204 71 224 72 252 C 73 276 77 298 79 316 C 78 336 79 362 84 388 C 86 398 87 407 85 414 C 81 420 75 424 79 428 C 84 431 98 430 101 424 C 103 418 101 407 101 396 C 104 372 107 346 104 322 C 102 310 105 296 106 276 C 107 258 108 242 110 234 C 112 242 113 258 114 276 C 115 296 118 310 116 322 C 113 346 116 372 119 396 C 119 407 117 418 119 424 C 122 430 136 431 141 428 C 145 424 139 420 135 414 C 133 407 134 398 136 388 C 141 362 142 336 141 316 C 143 298 147 276 148 252 C 149 224 145 204 142 188 C 143 166 145 144 147 126 C 149 134 151 144 153 156 C 155 170 158 184 160 198 C 159 204 156 211 156 217 C 157 221 160 220 162 216 C 163 220 162 224 162 228 C 162 232 165 234 168 232 C 172 228 175 221 175 215 C 175 207 176 196 176 184 C 175 168 173 156 173 142 C 173 124 172 109 165 100 C 156 90 134 87 122 82 L 122 64 Z"
                  fill={skinBase}
                  stroke={skinLine}
                  strokeWidth="0.75"
                />

                {/* Marked anatomical muscle lines on male skin */}
                {side === 'front' ? (
                  <G>
                    {/* Neck, sternocleidomastoid, traps & clavicles */}
                    <Path d="M 98 66 Q 110 74 122 66 L 122 76 Q 110 83 98 76 Z" fill={skinShadow} />
                    <Path d="M 103 72 L 106 94 M 117 72 L 114 94" stroke={muscleContour} strokeWidth="1.3" strokeLinecap="round" opacity={0.85} />
                    <Path d="M 76 95 Q 93 101 108 96 M 144 95 Q 127 101 112 96" stroke={muscleContour} strokeWidth="1.8" fill="none" strokeLinecap="round" />
                    {/* Pectorals (lower contour, center sternum split & upper line) */}
                    <Path d="M 110 105 L 110 134" stroke={muscleContour} strokeWidth="1.75" strokeLinecap="round" />
                    <Path d="M 74 126 Q 90 139 109 131" stroke={muscleContour} strokeWidth="2.1" fill="none" strokeLinecap="round" />
                    <Path d="M 146 126 Q 130 139 111 131" stroke={muscleContour} strokeWidth="2.1" fill="none" strokeLinecap="round" />
                    <Path d="M 73 108 Q 72 120 75 127 M 147 108 Q 148 120 145 127" stroke={muscleContour} strokeWidth="1.4" fill="none" strokeLinecap="round" opacity={0.8} />
                    {/* Serratus, 6-pack abs & obliques */}
                    <Path d="M 76 136 C 82 152 84 170 82 188 C 78 174 75 154 76 136 Z" fill={skinShadow} opacity={0.75} />
                    <Path d="M 144 136 C 138 152 136 170 138 188 C 142 174 145 154 144 136 Z" fill={skinShadow} opacity={0.75} />
                    <Path d="M 110 136 L 110 192" stroke={muscleContour} strokeWidth="1.55" strokeLinecap="round" />
                    <Path d="M 92 138 C 91 156 91 174 94 190 M 128 138 C 129 156 129 174 126 190" stroke={muscleContour} strokeWidth="1.65" fill="none" strokeLinecap="round" />
                    <Path d="M 94 149 Q 101 151 108 149 M 112 149 Q 119 151 126 149" stroke={muscleContour} strokeWidth="1.55" fill="none" strokeLinecap="round" />
                    <Path d="M 94 163 Q 101 165 108 163 M 112 163 Q 119 165 126 163" stroke={muscleContour} strokeWidth="1.55" fill="none" strokeLinecap="round" />
                    <Path d="M 95 177 Q 101 179 108 177 M 112 177 Q 119 179 125 177" stroke={muscleContour} strokeWidth="1.55" fill="none" strokeLinecap="round" />
                    <Circle cx="110" cy="180" r="1.9" fill={muscleContour} />
                    {/* Deltoids, biceps (long/short head) & forearms */}
                    <Path d="M 50 118 Q 61 126 72 117 M 170 118 Q 159 126 148 117" stroke={muscleContour} strokeWidth="1.85" fill="none" strokeLinecap="round" />
                    <Path d="M 56 125 C 55 139 55 152 56 162 M 164 125 C 165 139 165 152 164 162" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <Path d="M 63 130 C 65 142 64 152 62 160 M 157 130 C 155 142 156 152 158 160" stroke={muscleContour} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity={0.8} />
                    <Path d="M 49 164 Q 56 169 63 163 M 171 164 Q 164 169 157 163" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <Path d="M 53 170 L 52 200 M 167 170 L 168 200" stroke={muscleContour} strokeWidth="1.35" strokeLinecap="round" opacity={0.8} />
                    {/* Quads (vasto lateral, recto femoral, lágrima/vasto medial) */}
                    <Path d="M 82 228 C 79 256 81 284 85 308" stroke={muscleContour} strokeWidth="1.7" fill="none" strokeLinecap="round" />
                    <Path d="M 96 236 C 95 262 96 286 98 308" stroke={muscleContour} strokeWidth="1.65" fill="none" strokeLinecap="round" />
                    <Path d="M 96 284 Q 103 296 101 309" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <Path d="M 138 228 C 141 256 139 284 135 308" stroke={muscleContour} strokeWidth="1.7" fill="none" strokeLinecap="round" />
                    <Path d="M 124 236 C 125 262 124 286 122 308" stroke={muscleContour} strokeWidth="1.65" fill="none" strokeLinecap="round" />
                    <Path d="M 124 284 Q 117 296 119 309" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    {/* Knees, tibialis & calves */}
                    <Path d="M 84 314 Q 92 323 100 314 M 87 325 Q 92 328 97 325" stroke={muscleContour} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <Path d="M 120 314 Q 128 323 136 314 M 123 325 Q 128 328 133 325" stroke={muscleContour} strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    <Path d="M 83 334 C 85 358 88 380 91 398 M 96 336 C 98 356 97 374 95 394" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" opacity={0.85} />
                    <Path d="M 137 334 C 135 358 132 380 129 398 M 124 336 C 122 356 123 374 125 394" stroke={muscleContour} strokeWidth="1.45" fill="none" strokeLinecap="round" opacity={0.85} />
                  </G>
                ) : (
                  <G>
                    {/* Traps, scapulae, lats, spinal groove & lower back */}
                    <Path d="M 110 86 L 110 196" stroke={muscleContour} strokeWidth="2.1" strokeLinecap="round" />
                    <Path d="M 98 86 Q 86 102 74 106 M 122 86 Q 134 102 146 106" stroke={muscleContour} strokeWidth="1.65" fill="none" strokeLinecap="round" />
                    <Path d="M 76 112 Q 91 132 106 128 M 144 112 Q 129 132 114 128" stroke={muscleContour} strokeWidth="1.8" fill="none" strokeLinecap="round" />
                    <Path d="M 77 140 C 86 154 96 164 106 172 M 143 140 C 134 154 124 164 114 172" stroke={muscleContour} strokeWidth="1.75" fill="none" strokeLinecap="round" />
                    <Path d="M 102 158 L 103 192 M 118 158 L 117 192" stroke={muscleContour} strokeWidth="1.5" strokeLinecap="round" />
                    {/* Rear delts & triceps horseshoe */}
                    <Path d="M 72 102 Q 62 116 50 122 M 148 102 Q 158 116 170 122" stroke={muscleContour} strokeWidth="1.75" fill="none" strokeLinecap="round" />
                    <Path d="M 56 126 Q 52 144 55 162 M 63 130 Q 60 144 56 156" stroke={muscleContour} strokeWidth="1.55" fill="none" strokeLinecap="round" />
                    <Path d="M 164 126 Q 168 144 165 162 M 157 130 Q 160 144 164 156" stroke={muscleContour} strokeWidth="1.55" fill="none" strokeLinecap="round" />
                    {/* Glutes & hamstrings */}
                    <Path d="M 78 234 Q 94 244 109 232 M 142 234 Q 126 244 111 232" stroke={muscleContour} strokeWidth="1.85" fill="none" strokeLinecap="round" />
                    <Path d="M 88 244 L 90 312 M 96 248 L 97 310" stroke={muscleContour} strokeWidth="1.55" strokeLinecap="round" opacity={0.85} />
                    <Path d="M 132 244 L 130 312 M 124 248 L 123 310" stroke={muscleContour} strokeWidth="1.55" strokeLinecap="round" opacity={0.85} />
                    {/* Back of knees & diamond calves */}
                    <Path d="M 83 320 Q 92 326 101 320 M 119 320 Q 128 326 137 320" stroke={muscleContour} strokeWidth="1.5" fill="none" strokeLinecap="round" />
                    <Path d="M 83 336 Q 91 366 100 338 M 91 336 L 92 378" stroke={muscleContour} strokeWidth="1.7" fill="none" strokeLinecap="round" />
                    <Path d="M 137 336 Q 129 366 120 338 M 129 336 L 128 378" stroke={muscleContour} strokeWidth="1.7" fill="none" strokeLinecap="round" />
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
                    <Path d="M 98 38 L 106 38.5" stroke={skinLine} strokeWidth="1.5" strokeLinecap="round" />
                    <Path d="M 114 38.5 L 122 38" stroke={skinLine} strokeWidth="1.5" strokeLinecap="round" />
                    <Path d="M 110 41 L 109.2 50 Q 110 51.5 111.2 50" stroke={skinLine} strokeWidth="1.2" fill="none" strokeLinecap="round" />
                    <Path d="M 105 56 Q 110 58 115 56" stroke={skinLine} strokeWidth="1.3" fill="none" strokeLinecap="round" />
                    <Path
                      d="M 90 36 C 89 21 97 14 110 14 C 123 14 131 21 130 36 L 127 40 C 126 32 123 28 110 28 C 97 28 94 32 93 40 Z"
                      fill={hairBase}
                    />
                  </G>
                ) : (
                  <Path
                    d="M 90 38 C 89 20 97 14 110 14 C 123 14 131 20 130 38 C 129 48 125 56 121 59 L 99 59 C 95 56 91 48 90 38 Z"
                    fill={hairBase}
                  />
                )}

                {/* Male White Athletic Briefs */}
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
                      {isSelected('shoulders') && (
                        <>
                          <Path d="M 65 96 Q 58 109 55 120 M 155 96 Q 162 109 165 120" stroke={fiberLine} strokeWidth="1.3" fill="none" />
                        </>
                      )}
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
                          <Path d="M 77 114 Q 92 118 106 114 M 77 125 Q 92 129 106 124" stroke={fiberLine} strokeWidth="1.3" fill="none" />
                          <Path d="M 143 114 Q 128 118 114 114 M 143 125 Q 128 129 114 124" stroke={fiberLine} strokeWidth="1.3" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Biceps */}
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
                          <Path d="M 56 124 L 54 162 M 62 128 L 60 157" stroke={fiberLine} strokeWidth="1.25" />
                          <Path d="M 164 124 L 166 162 M 158 128 L 160 157" stroke={fiberLine} strokeWidth="1.25" />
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
                          <Path d="M 110 138 L 110 210" stroke={fiberLine} strokeWidth="1.4" />
                          <Path d="M 93 138 L 94 198 M 127 138 L 126 198" stroke={fiberLine} strokeWidth="1.2" />
                          <Path d="M 90 152 L 130 152 M 90 168 L 130 168 M 92 184 L 128 184" stroke={fiberLine} strokeWidth="1.25" />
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
                          <Path d="M 84 228 L 86 310 M 96 236 L 97 308" stroke={fiberLine} strokeWidth="1.3" />
                          <Path d="M 136 228 L 134 310 M 124 236 L 123 308" stroke={fiberLine} strokeWidth="1.3" />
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
                      {isSelected('calves') && (
                        <>
                          <Path d="M 91 334 L 92 388 M 129 334 L 128 388" stroke={fiberLine} strokeWidth="1.25" />
                        </>
                      )}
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

                    {/* Back */}
                    <G onPress={() => toggle('back')}>
                      <Path
                        d="M 98 82 L 122 82 L 147 104 C 147 132 143 164 140 190 L 110 198 L 80 190 C 77 164 73 132 73 104 Z"
                        fill={muscleFill('back')}
                        stroke={muscleStroke('back')}
                        strokeWidth={muscleStrokeW('back')}
                      />
                      {isSelected('back') && (
                        <>
                          <Path d="M 110 86 L 110 194" stroke={fiberLine} strokeWidth="1.4" />
                          <Path d="M 79 116 Q 95 130 110 138 Q 125 130 141 116" stroke={fiberLine} strokeWidth="1.3" fill="none" />
                          <Path d="M 80 144 Q 95 158 110 168 Q 125 158 140 144" stroke={fiberLine} strokeWidth="1.3" fill="none" />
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
                          <Path d="M 56 124 Q 53 144 55 162 M 164 124 Q 167 144 165 162" stroke={fiberLine} strokeWidth="1.3" fill="none" />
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
                      {isSelected('glutes') && (
                        <>
                          <Path d="M 80 216 Q 94 226 106 218 M 140 216 Q 126 226 114 218" stroke={fiberLine} strokeWidth="1.25" fill="none" />
                        </>
                      )}
                    </G>

                    {/* Hamstrings */}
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
                      {isSelected('legs') && (
                        <>
                          <Path d="M 88 244 L 90 312 M 132 244 L 130 312" stroke={fiberLine} strokeWidth="1.3" />
                        </>
                      )}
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
                          <Path d="M 91 334 L 92 380 M 84 356 Q 91 365 98 356" stroke={fiberLine} strokeWidth="1.3" fill="none" />
                          <Path d="M 129 334 L 128 380 M 122 356 Q 129 365 136 356" stroke={fiberLine} strokeWidth="1.3" fill="none" />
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
