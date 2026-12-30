import { useState } from 'react';
import { Text, View } from 'react-native';

import { api } from '@/api/authorized';
import type { MaintenanceTask } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { dueLabel, todayUtc } from '@/dueLabel';
import { formatDateTime } from '@/format';
import { keys, queryClient } from '@/queries';
import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { useAction } from '@/useAction';

import { Button } from './Button';
import { ErrorText } from './ErrorText';

export function TaskCard({ task }: { task: MaintenanceTask }) {
  const styles = useStyles();
  const { user } = useAuth();
  const { busy, error, run } = useAction();
  const [removing, setRemoving] = useState(false);
  const due = dueLabel(task.due_on, todayUtc());

  const change = (path: string, options: { method: string; body?: unknown }) =>
    run(async () => {
      try {
        await api(`/maintenance/${task.id}${path}`, options);
      } finally {
        // Also after an error, because someone else may have changed the task.
        await queryClient.invalidateQueries({ queryKey: keys.maintenance });
      }
    });

  return (
    <View style={styles.card}>
      <Text style={[styles.due, due.urgent && styles.urgent]}>{due.text}</Text>
      <View>
        <Text style={styles.title}>{task.title}</Text>
        <Text style={styles.text}>{task.machine_name}</Text>
        <Text style={styles.muted}>
          Every {task.interval_days} {task.interval_days === 1 ? 'day' : 'days'}
          {task.done_at && `. Last done ${formatDateTime(task.done_at)} by ${task.done_by}`}
        </Text>
      </View>
      {user?.role === 'operator' && (
        <Button
          label="Mark as done"
          variant={due.urgent ? 'primary' : 'outline'}
          busy={busy}
          onPress={() => change('/done', { method: 'POST', body: { due_on: task.due_on } })}
        />
      )}
      {user?.role === 'manager' && !removing && (
        <Button label="Remove" variant="outline" onPress={() => setRemoving(true)} />
      )}
      {removing && (
        <>
          <Button
            label="Remove this task for good"
            variant="danger"
            busy={busy}
            onPress={() => change('', { method: 'DELETE' })}
          />
          <Button label="Keep" variant="outline" onPress={() => setRemoving(false)} />
        </>
      )}
      <ErrorText message={error} />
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
  due: { fontSize: 14, fontWeight: '700', color: colors.muted },
  urgent: { color: colors.status.critical.color },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
  text: { fontSize: 15, color: colors.ink },
  muted: { fontSize: 13, color: colors.muted },
}));
