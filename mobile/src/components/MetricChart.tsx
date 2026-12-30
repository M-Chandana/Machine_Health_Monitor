import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Metric, ReadingPoint } from '@/api/types';
import { formatValue, metrics } from '@/format';
import { colors, radius, space } from '@/theme';

import { LineChart } from './LineChart';

export function MetricChart({ metric, readings }: { metric: Metric; readings: ReadingPoint[] }) {
  const { label, warning, critical } = metrics[metric];
  const points = useMemo(
    () =>
      readings.map((reading) => ({
        time: Date.parse(reading.recorded_at),
        value: reading[metric],
      })),
    [metric, readings],
  );
  const highest = Math.max(...points.map((point) => point.value));

  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.title}>{label}</Text>
        <Text style={styles.muted}>
          {points.length > 1 && `Highest ${formatValue(metric, highest)}. `}
          Dashed lines: warning {formatValue(metric, warning)}, critical{' '}
          {formatValue(metric, critical)}
        </Text>
      </View>
      {points.length > 1 ? (
        <View style={styles.chart}>
          <LineChart points={points} warning={warning} critical={critical} />
        </View>
      ) : (
        <Text style={styles.muted}>No readings in this period.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    padding: space.md,
    gap: space.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
  chart: { height: 180 },
});
