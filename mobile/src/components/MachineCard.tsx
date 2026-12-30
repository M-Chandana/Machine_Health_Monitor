import { Pressable, Text, View } from 'react-native';

import type { Machine } from '@/api/types';
import { formatDateTime, formatValue, metricNames, metrics } from '@/format';
import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

import { StatusBadge } from './StatusBadge';

export function MachineCard({ machine, onPress }: { machine: Machine; onPress: () => void }) {
  const styles = useStyles();
  const { latest } = machine;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={styles.names}>
          <Text style={styles.name}>{machine.name}</Text>
          <Text style={styles.muted}>{machine.location}</Text>
        </View>
        <StatusBadge status={machine.status} />
      </View>
      {latest && (
        <View style={styles.values}>
          {metricNames.map((metric) => (
            <View key={metric} style={styles.value}>
              <Text style={styles.muted}>{metrics[metric].label}</Text>
              <Text style={styles.number}>{formatValue(metric, latest[metric])}</Text>
            </View>
          ))}
        </View>
      )}
      <Text style={styles.muted}>
        {latest ? `Last reading ${formatDateTime(latest.recorded_at)}` : 'No readings yet'}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    padding: space.md,
    gap: space.md,
  },
  pressed: { backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  names: { flexShrink: 1 },
  name: { fontSize: 17, fontWeight: '700', color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
  values: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  value: { flexGrow: 1 },
  number: { fontSize: 17, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
}));
