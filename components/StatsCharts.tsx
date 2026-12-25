import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { Palette } from '@/constants/Theme';
import type { HeatmapDay } from '@/lib/stats';
import { useAppTheme } from '@/providers/ThemeProvider';

export function HabitHeatmap({ days }: { days: HeatmapDay[] }) {
  const { theme } = useAppTheme();

  const getCellColor = (ratio: number) => {
    if (ratio <= 0) return theme.inputBg;
    if (ratio < 0.35) return Palette.habit + '40';
    if (ratio < 0.7) return Palette.habit + '88';
    if (ratio < 1) return Palette.habit + 'CC';
    return Palette.habit;
  };

  return (
    <View style={styles.heatmapWrap}>
      <View style={styles.heatmapGrid}>
        {days.map((day) => (
          <View
            key={day.dateKey}
            style={[
              styles.heatCell,
              {
                backgroundColor: getCellColor(day.ratio),
                borderColor: theme.cardBorder,
              },
            ]}>
            <Text
              style={[
                styles.heatCellText,
                { color: day.ratio >= 0.7 ? '#0B0F19' : theme.textMuted },
              ]}>
              {day.dateKey.slice(8)}
            </Text>
          </View>
        ))}
      </View>
      <View style={styles.legendRow}>
        <Text style={[styles.legendLabel, { color: theme.textMuted }]}>Menos</Text>
        {[0, 0.25, 0.55, 0.85, 1].map((r) => (
          <View
            key={r}
            style={[
              styles.legendDot,
              { backgroundColor: getCellColor(r), borderColor: theme.cardBorder },
            ]}
          />
        ))}
        <Text style={[styles.legendLabel, { color: theme.textMuted }]}>Más</Text>
      </View>
    </View>
  );
}

export interface ChartDatum {
  label: string;
  value: number;
}

export function SimpleBarChart({
  data,
  color = Palette.gym,
  unit = '',
}: {
  data: ChartDatum[];
  color?: string;
  unit?: string;
}) {
  const { theme } = useAppTheme();

  if (data.length === 0) return null;

  const width = 310;
  const height = 150;
  const padTop = 22;
  const padBottom = 26;
  const chartH = height - padTop - padBottom;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const slotW = width / data.length;
  const barW = Math.min(28, slotW * 0.58);

  return (
    <View style={styles.chartCenter}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {data.map((d, idx) => {
          const barH = Math.max(4, (d.value / maxVal) * chartH);
          const x = idx * slotW + (slotW - barW) / 2;
          const y = padTop + (chartH - barH);
          return (
            <React.Fragment key={`${d.label}-${idx}`}>
              <Rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={5}
                fill={color}
              />
              <SvgText
                x={x + barW / 2}
                y={y - 6}
                fontSize={9}
                fontWeight="700"
                fill={theme.textMuted}
                textAnchor="middle">
                {d.value >= 1000
                  ? `${(d.value / 1000).toFixed(1)}k`
                  : `${d.value}${unit}`}
              </SvgText>
              <SvgText
                x={x + barW / 2}
                y={height - 8}
                fontSize={9}
                fill={theme.textMuted}
                textAnchor="middle">
                {d.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

export function SimpleLineChart({
  data,
  color = Palette.streak,
  unit = '',
}: {
  data: ChartDatum[];
  color?: string;
  unit?: string;
}) {
  const { theme } = useAppTheme();

  if (data.length === 0) return null;

  const width = 310;
  const height = 150;
  const padX = 24;
  const padTop = 24;
  const padBottom = 26;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const values = data.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = Math.max(1, maxVal - minVal);

  const coords = data.map((d, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * chartW;
    const y = padTop + chartH - ((d.value - minVal) / range) * chartH;
    return { x, y, ...d };
  });

  const linePath = coords
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + chartH).toFixed(1)} Z`
      : '';

  return (
    <View style={styles.chartCenter}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <LinearGradient id="lineAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>

        {areaPath ? <Path d={areaPath} fill="url(#lineAreaGrad)" /> : null}
        {coords.length > 1 ? (
          <Path
            d={linePath}
            stroke={color}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {coords.map((p, idx) => (
          <React.Fragment key={`${p.label}-${idx}`}>
            <Circle cx={p.x} cy={p.y} r={4} fill={color} />
            <SvgText
              x={p.x}
              y={p.y - 8}
              fontSize={9}
              fontWeight="700"
              fill={theme.text}
              textAnchor="middle">
              {p.value}
              {unit}
            </SvgText>
            <SvgText
              x={p.x}
              y={height - 8}
              fontSize={9}
              fill={theme.textMuted}
              textAnchor="middle">
              {p.label}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  heatmapWrap: { gap: 10 },
  heatmapGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatCell: {
    width: '12.5%',
    aspectRatio: 1,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatCellText: {
    fontSize: 10,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
  },
  legendLabel: { fontSize: 11, fontWeight: '600' },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 4,
    borderWidth: 1,
  },
  chartCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

