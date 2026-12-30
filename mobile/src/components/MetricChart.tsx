import { useMemo } from 'react';
import { Text, View } from 'react-native';

import type { Limits, Metric, Range, ReadingPoint } from '@/api/types';
import { toChartPoints } from '@/chartPoints';
import { formatValue, metrics } from '@/format';
import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

import { LineChart } from './LineChart';

// Longer charts show averages, which can hide a short peak. Say so instead of naming a highest.
const averages: Partial<Record<Range, string>> = {
  '1h': 'Average of every 12 seconds',
  '24h': 'Average of every 5 minutes',
};

type Props = { metric: Metric; range: Range; readings: ReadingPoint[]; limits: Limits };

export function MetricChart({ metric, range, readings, limits }: Props) {
  const styles = useStyles();
  const { label } = metrics[metric];
  const { warning, critical } = limits[metric];
  const points = useMemo(() => toChartPoints(readings, metric), [metric, readings]);
  const highest = Math.max(...readings.map((reading) => reading[metric]));

  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.title}>{label}</Text>
        <Text style={styles.muted}>
          {points.length > 1 && `${averages[range] ?? `Highest ${formatValue(metric, highest)}`}. `}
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

const useStyles = makeStyles((colors) => ({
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
}));
