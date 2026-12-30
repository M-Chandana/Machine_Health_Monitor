import { Text, View } from 'react-native';

import type { Summary } from '@/api/types';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

/** Bars share one scale, so machines can be compared at a glance. */
export function AlertCounts({ machines }: { machines: Summary['alerts_per_machine'] }) {
  const styles = useStyles();
  const most = Math.max(1, ...machines.map((machine) => machine.total));
  return machines.map((machine) => {
    const warnings = machine.total - machine.critical;
    return (
      <View key={machine.machine_id} style={styles.item}>
        <View style={styles.row}>
          <Text style={styles.name}>{machine.machine_name}</Text>
          <Text style={styles.count}>
            {machine.critical} critical, {warnings} warning
          </Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.critical, { width: `${(100 * machine.critical) / most}%` }]} />
          <View style={[styles.warning, { width: `${(100 * warnings) / most}%` }]} />
        </View>
      </View>
    );
  });
}

const useStyles = makeStyles((colors) => ({
  item: { gap: space.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
  name: { flexShrink: 1, fontSize: 15, color: colors.ink },
  count: { fontSize: 13, color: colors.muted },
  track: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden' },
  critical: { backgroundColor: colors.status.critical.color },
  warning: { backgroundColor: colors.warningBar },
}));
