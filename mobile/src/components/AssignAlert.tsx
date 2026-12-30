import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { api } from '@/api/authorized';
import type { Alert } from '@/api/types';
import { showAlert, useOperators } from '@/queries';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { useAction } from '@/useAction';

import { Button } from './Button';
import { ErrorText } from './ErrorText';

export function AssignAlert({ alert }: { alert: Alert }) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <Button
        label={alert.assigned_to ? 'Change who is assigned' : 'Assign to an operator'}
        variant="outline"
        onPress={() => setOpen(true)}
      />
    );
  }
  return (
    <View style={styles.list}>
      <Choices alert={alert} onDone={() => setOpen(false)} />
      <Button label="Cancel" variant="outline" onPress={() => setOpen(false)} />
    </View>
  );
}

/** A separate component, so the names are only loaded when someone wants to assign. */
function Choices({ alert, onDone }: { alert: Alert; onDone: () => void }) {
  const operators = useOperators();
  const { busy, error, run } = useAction();

  const assign = async (userId: number | null) => {
    const body = { user_id: userId };
    showAlert(await api<Alert>(`/alerts/${alert.id}/assignee`, { method: 'PUT', body }));
    onDone();
  };

  return (
    <>
      {operators.isPending && operators.isFetching && <ActivityIndicator />}
      {operators.data
        ?.filter((operator) => operator.email !== alert.assigned_to)
        .map((operator) => (
          <Button
            key={operator.id}
            label={operator.email}
            busy={busy}
            onPress={() => run(() => assign(operator.id))}
          />
        ))}
      {alert.assigned_to && (
        <Button
          label="Remove assignment"
          variant="danger"
          busy={busy}
          onPress={() => run(() => assign(null))}
        />
      )}
      <ErrorText message={error ?? operators.error?.message ?? null} />
    </>
  );
}

const useStyles = makeStyles(() => ({ list: { gap: space.sm } }));
