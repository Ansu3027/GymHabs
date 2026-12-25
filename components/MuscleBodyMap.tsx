import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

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

  const baseFill = scheme === 'dark' ? '#1E293B' : '#CBD5E1';
  const bodySilhouette = scheme === 'dark' ? '#131C2E' : '#E2E8F0';
  const strokeColor = scheme === 'dark' ? '#334155' : '#94A3B8';

  const fillFor = (mg: MuscleGroup) =>
    selectedMuscle === mg ? accent : baseFill;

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
        <View>
          <Text style={[styles.title, { color: theme.text }]}>
            Mapa muscular interactivo
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {selectedMuscle === 'all'
              ? 'Toca un músculo para filtrar ejercicios'
              : `Filtro activo: ${MUSCLE_GROUP_LABELS[selectedMuscle].es}`}
          </Text>
        </View>
        <View style={styles.sideToggle}>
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
        <Svg width={150} height={240} viewBox="0 0 150 240">
          {/* Head & Neck */}
          <Circle cx={75} cy={22} r={14} fill={bodySilhouette} stroke={strokeColor} strokeWidth={1.2} />
          <Rect x={69} y={35} width={12} height={9} rx={4} fill={bodySilhouette} />

          {/* Base torso & limbs outline */}
          <Path
            d="M 48 46 Q 75 40 102 46 L 97 120 L 53 120 Z"
            fill={bodySilhouette}
            stroke={strokeColor}
            strokeWidth={1}
          />
          {/* Forearms */}
          <Rect x={24} y={92} width={12} height={36} rx={6} fill={bodySilhouette} stroke={strokeColor} strokeWidth={1} />
          <Rect x={114} y={92} width={12} height={36} rx={6} fill={bodySilhouette} stroke={strokeColor} strokeWidth={1} />

          {side === 'front' ? (
            <>
              {/* Shoulders (Delts) */}
              <G onPress={() => toggle('shoulders')}>
                <Ellipse cx={42} cy={56} rx={12} ry={11} fill={fillFor('shoulders')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={108} cy={56} rx={12} ry={11} fill={fillFor('shoulders')} stroke={strokeColor} strokeWidth={1} />
              </G>

              {/* Chest (Pectorals) */}
              <G onPress={() => toggle('chest')}>
                <Path
                  d="M 52 50 Q 63 48 74 53 L 74 75 Q 60 79 51 71 Z"
                  fill={fillFor('chest')}
                  stroke={strokeColor}
                  strokeWidth={1}
                />
                <Path
                  d="M 98 50 Q 87 48 76 53 L 76 75 Q 90 79 99 71 Z"
                  fill={fillFor('chest')}
                  stroke={strokeColor}
                  strokeWidth={1}
                />
              </G>

              {/* Biceps */}
              <G onPress={() => toggle('biceps')}>
                <Ellipse cx={33} cy={79} rx={8} ry={15} fill={fillFor('biceps')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={117} cy={79} rx={8} ry={15} fill={fillFor('biceps')} stroke={strokeColor} strokeWidth={1} />
              </G>

              {/* Core / Abs */}
              <G onPress={() => toggle('core')}>
                <Rect x={60} y={79} width={13} height={11} rx={3} fill={fillFor('core')} stroke={strokeColor} strokeWidth={0.8} />
                <Rect x={77} y={79} width={13} height={11} rx={3} fill={fillFor('core')} stroke={strokeColor} strokeWidth={0.8} />
                <Rect x={60} y={92} width={13} height={11} rx={3} fill={fillFor('core')} stroke={strokeColor} strokeWidth={0.8} />
                <Rect x={77} y={92} width={13} height={11} rx={3} fill={fillFor('core')} stroke={strokeColor} strokeWidth={0.8} />
                <Rect x={62} y={105} width={26} height={12} rx={4} fill={fillFor('core')} stroke={strokeColor} strokeWidth={0.8} />
              </G>

              {/* Legs (Quads) */}
              <G onPress={() => toggle('legs')}>
                <Path
                  d="M 53 122 L 73 122 L 70 178 L 53 178 Z"
                  fill={fillFor('legs')}
                  stroke={strokeColor}
                  strokeWidth={1}
                />
                <Path
                  d="M 77 122 L 97 122 L 97 178 L 80 178 Z"
                  fill={fillFor('legs')}
                  stroke={strokeColor}
                  strokeWidth={1}
                />
              </G>

              {/* Calves */}
              <G onPress={() => toggle('calves')}>
                <Ellipse cx={61} cy={205} rx={8} ry={22} fill={fillFor('calves')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={89} cy={205} rx={8} ry={22} fill={fillFor('calves')} stroke={strokeColor} strokeWidth={1} />
              </G>
            </>
          ) : (
            <>
              {/* Rear Shoulders */}
              <G onPress={() => toggle('shoulders')}>
                <Ellipse cx={42} cy={56} rx={12} ry={11} fill={fillFor('shoulders')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={108} cy={56} rx={12} ry={11} fill={fillFor('shoulders')} stroke={strokeColor} strokeWidth={1} />
              </G>

              {/* Back (Traps + Lats + Lower back) */}
              <G onPress={() => toggle('back')}>
                <Path
                  d="M 50 48 L 100 48 L 93 108 L 57 108 Z"
                  fill={fillFor('back')}
                  stroke={strokeColor}
                  strokeWidth={1}
                />
              </G>

              {/* Triceps */}
              <G onPress={() => toggle('triceps')}>
                <Ellipse cx={33} cy={79} rx={8} ry={15} fill={fillFor('triceps')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={117} cy={79} rx={8} ry={15} fill={fillFor('triceps')} stroke={strokeColor} strokeWidth={1} />
              </G>

              {/* Glutes */}
              <G onPress={() => toggle('glutes')}>
                <Ellipse cx={64} cy={121} rx={12} ry={12} fill={fillFor('glutes')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={86} cy={121} rx={12} ry={12} fill={fillFor('glutes')} stroke={strokeColor} strokeWidth={1} />
              </G>

              {/* Hamstrings (Legs) */}
              <G onPress={() => toggle('legs')}>
                <Rect x={53} y={134} width={19} height={44} rx={8} fill={fillFor('legs')} stroke={strokeColor} strokeWidth={1} />
                <Rect x={78} y={134} width={19} height={44} rx={8} fill={fillFor('legs')} stroke={strokeColor} strokeWidth={1} />
              </G>

              {/* Calves */}
              <G onPress={() => toggle('calves')}>
                <Ellipse cx={62} cy={205} rx={9} ry={22} fill={fillFor('calves')} stroke={strokeColor} strokeWidth={1} />
                <Ellipse cx={88} cy={205} rx={9} ry={22} fill={fillFor('calves')} stroke={strokeColor} strokeWidth={1} />
              </G>
            </>
          )}
        </Svg>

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
  sideToggle: { flexDirection: 'row', gap: 4 },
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
    gap: 12,
  },
  quickList: {
    flex: 1,
    gap: 6,
  },
  zoneBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  zoneText: { fontSize: 12, fontWeight: '700' },
  resetBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 6,
    alignItems: 'center',
    marginTop: 2,
  },
  resetText: { fontSize: 11, fontWeight: '800' },
});

