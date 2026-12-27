import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAuth } from '@/providers/AuthProvider';
import { useAppTheme } from '@/providers/ThemeProvider';
import { MUSCLE_GROUP_LABELS, type MuscleGroup, type UserGender } from '@/types/database';

interface MuscleBodyMapProps {
  selectedMuscle: MuscleGroup | 'all';
  onSelectMuscle: (muscle: MuscleGroup | 'all') => void;
}

const ANATOMY_IMAGES = {
  male: {
    front: require('@/assets/images/anatomy/male_front.jpg'),
    back: require('@/assets/images/anatomy/male_back.jpg'),
  },
  female: {
    front: require('@/assets/images/anatomy/female_front.jpg'),
    back: require('@/assets/images/anatomy/female_back.jpg'),
  },
} as const;

export function MuscleBodyMap({
  selectedMuscle,
  onSelectMuscle,
}: MuscleBodyMapProps) {
  const { theme, accent } = useAppTheme();
  const { profile } = useAuth();
  const [side, setSide] = useState<'front' | 'back'>('front');

  const gender: UserGender = profile?.gender === 'female' ? 'female' : 'male';
  const isFemale = gender === 'female';

  const isSelected = (mg: MuscleGroup) => selectedMuscle === mg;
  const fillFor = (mg: MuscleGroup) =>
    isSelected(mg) ? 'url(#activeMuscleGlow)' : 'transparent';
  const strokeFor = (mg: MuscleGroup) =>
    isSelected(mg) ? '#FFFFFF' : 'transparent';
  const strokeWFor = (mg: MuscleGroup) => (isSelected(mg) ? 1.6 : 0);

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
        <View style={styles.anatomyFrame}>
          <Image
            source={ANATOMY_IMAGES[gender][side]}
            style={styles.anatomyImage}
            resizeMode="contain"
          />
          <Svg
            style={StyleSheet.absoluteFill}
            viewBox="0 0 200 300"
            preserveAspectRatio="xMidYMid meet">
            <Defs>
              <LinearGradient id="activeMuscleGlow" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={accent} stopOpacity="0.62" />
                <Stop offset="100%" stopColor={accent} stopOpacity="0.34" />
              </LinearGradient>
            </Defs>

            {isFemale ? (
              side === 'front' ? (
                /* ===================== FEMALE FRONT OVERLAYS ===================== */
                <G>
                  {/* Shoulders */}
                  <G onPress={() => toggle('shoulders')}>
                    <Path
                      d="M 80 65 C 70 67 64 74 65 87 C 71 86 76 81 80 74 Z"
                      fill={fillFor('shoulders')}
                      stroke={strokeFor('shoulders')}
                      strokeWidth={strokeWFor('shoulders')}
                    />
                    <Path
                      d="M 120 65 C 130 67 136 74 135 87 C 129 86 124 81 120 74 Z"
                      fill={fillFor('shoulders')}
                      stroke={strokeFor('shoulders')}
                      strokeWidth={strokeWFor('shoulders')}
                    />
                  </G>

                  {/* Chest */}
                  <G onPress={() => toggle('chest')}>
                    <Path
                      d="M 78 79 C 86 76 94 76 99 81 L 99 102 C 91 104 81 103 78 97 C 76 91 77 84 78 79 Z"
                      fill={fillFor('chest')}
                      stroke={strokeFor('chest')}
                      strokeWidth={strokeWFor('chest')}
                    />
                    <Path
                      d="M 122 79 C 114 76 106 76 101 81 L 101 102 C 109 104 119 103 122 97 C 124 91 123 84 122 79 Z"
                      fill={fillFor('chest')}
                      stroke={strokeFor('chest')}
                      strokeWidth={strokeWFor('chest')}
                    />
                  </G>

                  {/* Biceps */}
                  <G onPress={() => toggle('biceps')}>
                    <Path
                      d="M 65 87 C 61 97 58 107 58 115 C 63 116 68 112 72 103 C 75 95 75 88 72 85 Z"
                      fill={fillFor('biceps')}
                      stroke={strokeFor('biceps')}
                      strokeWidth={strokeWFor('biceps')}
                    />
                    <Path
                      d="M 135 87 C 139 97 142 107 142 115 C 137 116 132 112 128 103 C 125 95 125 88 128 85 Z"
                      fill={fillFor('biceps')}
                      stroke={strokeFor('biceps')}
                      strokeWidth={strokeWFor('biceps')}
                    />
                  </G>

                  {/* Core */}
                  <G onPress={() => toggle('core')}>
                    <Path
                      d="M 81 104 L 119 104 C 120 116 118 128 120 138 L 100 152 L 80 138 C 82 128 80 116 81 104 Z"
                      fill={fillFor('core')}
                      stroke={strokeFor('core')}
                      strokeWidth={strokeWFor('core')}
                    />
                  </G>

                  {/* Legs (Quadriceps) */}
                  <G onPress={() => toggle('legs')}>
                    <Path
                      d="M 75 140 C 70 160 72 184 78 205 C 84 208 90 207 94 200 C 97 182 99 164 96 153 C 89 149 81 144 75 140 Z"
                      fill={fillFor('legs')}
                      stroke={strokeFor('legs')}
                      strokeWidth={strokeWFor('legs')}
                    />
                    <Path
                      d="M 125 140 C 130 160 128 184 122 205 C 116 208 110 207 106 200 C 103 182 101 164 104 153 C 111 149 119 144 125 140 Z"
                      fill={fillFor('legs')}
                      stroke={strokeFor('legs')}
                      strokeWidth={strokeWFor('legs')}
                    />
                  </G>

                  {/* Calves */}
                  <G onPress={() => toggle('calves')}>
                    <Path
                      d="M 78 218 C 75 232 77 248 81 262 L 89 262 C 92 248 93 232 91 218 Z"
                      fill={fillFor('calves')}
                      stroke={strokeFor('calves')}
                      strokeWidth={strokeWFor('calves')}
                    />
                    <Path
                      d="M 122 218 C 125 232 123 248 119 262 L 111 262 C 108 248 107 232 109 218 Z"
                      fill={fillFor('calves')}
                      stroke={strokeFor('calves')}
                      strokeWidth={strokeWFor('calves')}
                    />
                  </G>
                </G>
              ) : (
                /* ===================== FEMALE BACK OVERLAYS ===================== */
                <G>
                  {/* Back Shoulders */}
                  <G onPress={() => toggle('shoulders')}>
                    <Path
                      d="M 80 65 C 69 67 64 74 65 86 C 71 85 76 80 80 73 Z"
                      fill={fillFor('shoulders')}
                      stroke={strokeFor('shoulders')}
                      strokeWidth={strokeWFor('shoulders')}
                    />
                    <Path
                      d="M 120 65 C 131 67 136 74 135 86 C 129 85 124 80 120 73 Z"
                      fill={fillFor('shoulders')}
                      stroke={strokeFor('shoulders')}
                      strokeWidth={strokeWFor('shoulders')}
                    />
                  </G>

                  {/* Back */}
                  <G onPress={() => toggle('back')}>
                    <Path
                      d="M 93 52 L 107 52 L 125 71 C 124 92 120 112 118 131 L 100 137 L 82 131 C 80 112 76 92 75 71 Z"
                      fill={fillFor('back')}
                      stroke={strokeFor('back')}
                      strokeWidth={strokeWFor('back')}
                    />
                  </G>

                  {/* Triceps */}
                  <G onPress={() => toggle('triceps')}>
                    <Path
                      d="M 65 86 C 61 96 58 107 58 115 C 64 116 69 112 73 102 C 75 94 75 88 72 84 Z"
                      fill={fillFor('triceps')}
                      stroke={strokeFor('triceps')}
                      strokeWidth={strokeWFor('triceps')}
                    />
                    <Path
                      d="M 135 86 C 139 96 142 107 142 115 C 136 116 131 112 127 102 C 125 94 125 88 128 84 Z"
                      fill={fillFor('triceps')}
                      stroke={strokeFor('triceps')}
                      strokeWidth={strokeWFor('triceps')}
                    />
                  </G>

                  {/* Glutes */}
                  <G onPress={() => toggle('glutes')}>
                    <Path
                      d="M 76 133 C 71 146 72 159 81 166 C 90 170 98 167 100 158 L 100 137 Z"
                      fill={fillFor('glutes')}
                      stroke={strokeFor('glutes')}
                      strokeWidth={strokeWFor('glutes')}
                    />
                    <Path
                      d="M 124 133 C 129 146 128 159 119 166 C 110 170 102 167 100 158 L 100 137 Z"
                      fill={fillFor('glutes')}
                      stroke={strokeFor('glutes')}
                      strokeWidth={strokeWFor('glutes')}
                    />
                  </G>

                  {/* Hamstrings */}
                  <G onPress={() => toggle('legs')}>
                    <Path
                      d="M 74 163 C 73 183 76 199 80 211 L 94 211 C 97 196 98 180 97 167 C 90 170 81 169 74 163 Z"
                      fill={fillFor('legs')}
                      stroke={strokeFor('legs')}
                      strokeWidth={strokeWFor('legs')}
                    />
                    <Path
                      d="M 126 163 C 127 183 124 199 120 211 L 106 211 C 103 196 102 180 103 167 C 110 170 119 169 126 163 Z"
                      fill={fillFor('legs')}
                      stroke={strokeFor('legs')}
                      strokeWidth={strokeWFor('legs')}
                    />
                  </G>

                  {/* Calves Back */}
                  <G onPress={() => toggle('calves')}>
                    <Path
                      d="M 77 216 C 74 230 76 246 81 262 L 90 262 C 93 246 95 230 91 216 Z"
                      fill={fillFor('calves')}
                      stroke={strokeFor('calves')}
                      strokeWidth={strokeWFor('calves')}
                    />
                    <Path
                      d="M 123 216 C 126 230 124 246 119 262 L 110 262 C 107 246 105 230 109 216 Z"
                      fill={fillFor('calves')}
                      stroke={strokeFor('calves')}
                      strokeWidth={strokeWFor('calves')}
                    />
                  </G>
                </G>
              )
            ) : side === 'front' ? (
              /* ===================== MALE FRONT OVERLAYS ===================== */
              <G>
                {/* Shoulders */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d="M 78 63 C 66 64 59 73 61 88 C 68 87 74 81 79 73 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWFor('shoulders')}
                  />
                  <Path
                    d="M 122 63 C 134 64 141 73 139 88 C 132 87 126 81 121 73 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWFor('shoulders')}
                  />
                </G>

                {/* Chest */}
                <G onPress={() => toggle('chest')}>
                  <Path
                    d="M 74 71 C 83 65 93 65 99 70 L 99 91 C 90 96 78 96 74 88 C 72 82 72 76 74 71 Z"
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWFor('chest')}
                  />
                  <Path
                    d="M 126 71 C 117 65 107 65 101 70 L 101 91 C 110 96 122 96 126 88 C 128 82 128 76 126 71 Z"
                    fill={fillFor('chest')}
                    stroke={strokeFor('chest')}
                    strokeWidth={strokeWFor('chest')}
                  />
                </G>

                {/* Biceps */}
                <G onPress={() => toggle('biceps')}>
                  <Path
                    d="M 62 85 C 58 95 54 106 54 114 C 60 116 66 111 71 101 C 74 93 74 86 71 82 Z"
                    fill={fillFor('biceps')}
                    stroke={strokeFor('biceps')}
                    strokeWidth={strokeWFor('biceps')}
                  />
                  <Path
                    d="M 138 85 C 142 95 146 106 146 114 C 140 116 134 111 129 101 C 126 93 126 86 129 82 Z"
                    fill={fillFor('biceps')}
                    stroke={strokeFor('biceps')}
                    strokeWidth={strokeWFor('biceps')}
                  />
                </G>

                {/* Core */}
                <G onPress={() => toggle('core')}>
                  <Path
                    d="M 78 95 L 122 95 C 124 112 122 126 122 136 L 100 154 L 78 136 C 78 126 76 112 78 95 Z"
                    fill={fillFor('core')}
                    stroke={strokeFor('core')}
                    strokeWidth={strokeWFor('core')}
                  />
                </G>

                {/* Legs (Quadriceps) */}
                <G onPress={() => toggle('legs')}>
                  <Path
                    d="M 76 138 C 70 158 71 182 77 204 C 83 207 90 206 94 199 C 97 180 99 162 96 152 C 89 148 82 143 76 138 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWFor('legs')}
                  />
                  <Path
                    d="M 124 138 C 130 158 129 182 123 204 C 117 207 110 206 106 199 C 103 180 101 162 104 152 C 111 148 118 143 124 138 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWFor('legs')}
                  />
                </G>

                {/* Calves */}
                <G onPress={() => toggle('calves')}>
                  <Path
                    d="M 76 218 C 73 232 76 248 80 262 L 89 262 C 92 248 94 232 91 218 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWFor('calves')}
                  />
                  <Path
                    d="M 124 218 C 127 232 124 248 120 262 L 111 262 C 108 248 106 232 109 218 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWFor('calves')}
                  />
                </G>
              </G>
            ) : (
              /* ===================== MALE BACK OVERLAYS ===================== */
              <G>
                {/* Back Shoulders */}
                <G onPress={() => toggle('shoulders')}>
                  <Path
                    d="M 78 62 C 65 64 59 73 61 86 C 69 85 75 79 79 71 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWFor('shoulders')}
                  />
                  <Path
                    d="M 122 62 C 135 64 141 73 139 86 C 131 85 125 79 121 71 Z"
                    fill={fillFor('shoulders')}
                    stroke={strokeFor('shoulders')}
                    strokeWidth={strokeWFor('shoulders')}
                  />
                </G>

                {/* Back */}
                <G onPress={() => toggle('back')}>
                  <Path
                    d="M 92 50 L 108 50 L 128 69 C 127 92 124 114 121 134 L 100 140 L 79 134 C 76 114 73 92 72 69 Z"
                    fill={fillFor('back')}
                    stroke={strokeFor('back')}
                    strokeWidth={strokeWFor('back')}
                  />
                </G>

                {/* Triceps */}
                <G onPress={() => toggle('triceps')}>
                  <Path
                    d="M 62 84 C 58 94 55 106 55 115 C 62 117 68 112 72 102 C 74 93 74 86 71 82 Z"
                    fill={fillFor('triceps')}
                    stroke={strokeFor('triceps')}
                    strokeWidth={strokeWFor('triceps')}
                  />
                  <Path
                    d="M 138 84 C 142 94 145 106 145 115 C 138 117 132 112 128 102 C 126 93 126 86 129 82 Z"
                    fill={fillFor('triceps')}
                    stroke={strokeFor('triceps')}
                    strokeWidth={strokeWFor('triceps')}
                  />
                </G>

                {/* Glutes */}
                <G onPress={() => toggle('glutes')}>
                  <Path
                    d="M 77 134 C 72 146 73 159 81 165 C 90 169 98 166 100 158 L 100 138 Z"
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWFor('glutes')}
                  />
                  <Path
                    d="M 123 134 C 128 146 127 159 119 165 C 110 169 102 166 100 158 L 100 138 Z"
                    fill={fillFor('glutes')}
                    stroke={strokeFor('glutes')}
                    strokeWidth={strokeWFor('glutes')}
                  />
                </G>

                {/* Hamstrings */}
                <G onPress={() => toggle('legs')}>
                  <Path
                    d="M 74 162 C 73 182 76 198 79 211 L 94 211 C 97 196 98 180 97 166 C 90 169 81 168 74 162 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWFor('legs')}
                  />
                  <Path
                    d="M 126 162 C 127 182 124 198 121 211 L 106 211 C 103 196 102 180 103 166 C 110 169 119 168 126 162 Z"
                    fill={fillFor('legs')}
                    stroke={strokeFor('legs')}
                    strokeWidth={strokeWFor('legs')}
                  />
                </G>

                {/* Calves Back */}
                <G onPress={() => toggle('calves')}>
                  <Path
                    d="M 76 216 C 73 230 75 246 80 262 L 90 262 C 93 246 95 230 91 216 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWFor('calves')}
                  />
                  <Path
                    d="M 124 216 C 127 230 125 246 120 262 L 110 262 C 107 246 105 230 109 216 Z"
                    fill={fillFor('calves')}
                    stroke={strokeFor('calves')}
                    strokeWidth={strokeWFor('calves')}
                  />
                </G>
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
    gap: 12,
  },
  anatomyFrame: {
    width: 184,
    height: 276,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  anatomyImage: {
    width: '100%',
    height: '100%',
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
