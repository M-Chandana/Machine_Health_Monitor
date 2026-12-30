import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import type { Range } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { AlertCard } from '@/components/AlertCard';
import { Button } from '@/components/Button';
import { CurrentValues } from '@/components/CurrentValues';
import { Message } from '@/components/Message';
import { MetricChart } from '@/components/MetricChart';
import { OfflineBanner } from '@/components/OfflineBanner';
import { RangePicker } from '@/components/RangePicker';
import { StatusBadge } from '@/components/StatusBadge';
import { TaskCard } from '@/components/TaskCard';
import { metricNames } from '@/format';
import { useAlerts, useMachines, useMaintenance, useReadings } from '@/queries';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

export default function MachineScreen() {
  const styles = useStyles();
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const { user } = useAuth();
  const [range, setRange] = useState<Range>('15m');
  const machines = useMachines();
  const readings = useReadings(id, range);
  const tasks = useMaintenance().data?.filter((task) => task.machine_id === id);
  const openAlerts = useAlerts().data?.filter(
    (alert) => alert.machine_id === id && alert.status === 'active',
  );
  const machine = machines.data?.find((item) => item.id === id);

  if (!machine) {
    return (
      <Message
        isLoading={machines.isFetching}
        error={machines.error}
        empty="This machine was not found."
        onRetry={machines.refetch}
      />
    );
  }

  return (
    <>
      <OfflineBanner updatedAt={machines.dataUpdatedAt} />
      <ScrollView contentContainerStyle={styles.content}>
        <Stack.Screen options={{ title: machine.name }} />
        <Text style={styles.location}>{machine.location}</Text>
        <StatusBadge status={machine.status} />
        {openAlerts?.map((alert) => (
          <AlertCard key={alert.id} alert={alert} />
        ))}
        {machine.latest && <CurrentValues reading={machine.latest} limits={machine.limits} />}
        <RangePicker value={range} onChange={setRange} />
        {readings.data ? (
          metricNames.map((metric) => (
            <MetricChart
              key={metric}
              metric={metric}
              range={range}
              readings={readings.data}
              limits={machine.limits}
            />
          ))
        ) : (
          <Message
            isLoading={readings.isFetching}
            error={readings.error}
            empty="No readings in this period."
            onRetry={readings.refetch}
          />
        )}
        {tasks?.map((task) => (
          <TaskCard key={task.id} task={task} />
        ))}
        {user?.role === 'manager' && (
          <Button
            label="Change limits"
            variant="outline"
            onPress={() => router.push(`/limits/${id}`)}
          />
        )}
      </ScrollView>
    </>
  );
}

const useStyles = makeStyles((colors) => ({
  content: { padding: space.md, gap: space.md },
  location: { fontSize: 16, color: colors.muted },
}));
