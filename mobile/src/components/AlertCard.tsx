import { Text, View } from 'react-native';

import type { Alert } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { formatDateTime, formatValue, metrics } from '@/format';
import { useAcks } from '@/offline/AckProvider';
import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

import { AcknowledgeForm } from './AcknowledgeForm';
import { AlertPhotos } from './AlertPhotos';
import { AssignAlert } from './AssignAlert';
import { StatusBadge } from './StatusBadge';

export function AlertCard({ alert }: { alert: Alert }) {
  const styles = useStyles();
  const { user } = useAuth();
  const { pending, acknowledge } = useAcks();
  const waiting = pending.find((ack) => ack.alertId === alert.id);
  const canAcknowledge = user?.role === 'operator' && !alert.acknowledged_by && !waiting;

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
      {alert.escalated_at && (
        <Text style={styles.escalated}>
          No one responded in time. Managers were told {formatDateTime(alert.escalated_at)}.
        </Text>
      )}
      {alert.assigned_to && (
        <Text style={styles.text}>
          Assigned to {alert.assigned_to === user?.email ? 'you' : alert.assigned_to}
        </Text>
      )}
      {user?.role === 'manager' && alert.status === 'active' && <AssignAlert alert={alert} />}
      {alert.acknowledged_by && (
        <View>
          <Text style={styles.muted}>
            Acknowledged by {alert.acknowledged_by} {formatDateTime(alert.acknowledged_at!)}
          </Text>
          {alert.note && <Text style={styles.text}>{alert.note}</Text>}
        </View>
      )}
      {waiting && !alert.acknowledged_by && (
        <View>
          <Text style={styles.muted}>Acknowledged on this phone, waiting to send</Text>
          {waiting.note !== '' && <Text style={styles.text}>{waiting.note}</Text>}
        </View>
      )}
      <AlertPhotos alert={alert} />
      {canAcknowledge && (
        <AcknowledgeForm onSubmit={(note) => acknowledge?.({ alertId: alert.id, note })} />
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
  text: { fontSize: 15, color: colors.ink },
  escalated: { fontSize: 14, fontWeight: '600', color: colors.status.critical.color },
  muted: { fontSize: 13, color: colors.muted },
}));
