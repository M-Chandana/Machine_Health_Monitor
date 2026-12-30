import { StyleSheet, Text, View } from 'react-native';

import type { Alert } from '@/api/types';
import { formatDateTime, formatValue, metrics } from '@/format';
import { colors, radius, space } from '@/theme';

import { StatusBadge } from './StatusBadge';

export function AlertCard({ alert }: { alert: Alert }) {
  return (
    <View style={styles.card}>
      <StatusBadge status={alert.severity} />
      <View>
        <Text style={styles.title}>{alert.machine_name}</Text>
        <Text style={styles.text}>
          {metrics[alert.metric].label} reached {formatValue(alert.metric, alert.value)}
        </Text>
        <Text style={styles.muted}>
          Started {formatDateTime(alert.created_at)}
          {alert.resolved_at && `, back to normal ${formatDateTime(alert.resolved_at)}`}
        </Text>
      </View>
      {alert.acknowledged_by && (
        <View>
          <Text style={styles.muted}>
            Acknowledged by {alert.acknowledged_by} {formatDateTime(alert.acknowledged_at!)}
          </Text>
          {alert.note && <Text style={styles.text}>{alert.note}</Text>}
        </View>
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
  text: { fontSize: 15, color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
});
