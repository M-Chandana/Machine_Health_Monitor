import { Text, View } from 'react-native';

import type { Limits, Metric, Reading } from '@/api/types';
import { formatDateTime, formatValue, metricNames, metrics } from '@/format';
import { radius, space } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

function levelOf(limits: Limits, metric: Metric, value: number) {
  if (value > limits[metric].critical) return 'critical';
  return value > limits[metric].warning ? 'warning' : null;
}

export function CurrentValues({ reading, limits }: { reading: Reading; limits: Limits }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.card}>
      {metricNames.map((metric) => {
        const level = levelOf(limits, metric, reading[metric]);
        return (
          <View key={metric} style={styles.row}>
            <Text style={styles.label}>{metrics[metric].label}</Text>
            {level && (
              <Text style={[styles.level, { color: colors.status[level].color }]}>
                Above {level} limit
              </Text>
            )}
            <Text style={[styles.value, level && { color: colors.status[level].color }]}>
              {formatValue(metric, reading[metric])}
            </Text>
          </View>
        );
      })}
      <Text style={styles.time}>Last reading {formatDateTime(reading.recorded_at)}</Text>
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
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.sm },
  label: { flexGrow: 1, fontSize: 16, color: colors.ink },
  level: { fontSize: 13, fontWeight: '600' },
  value: { fontSize: 22, fontWeight: '700', color: colors.ink, fontVariant: ['tabular-nums'] },
  time: { fontSize: 13, color: colors.muted },
}));
