import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { CurrentValues } from '@/components/CurrentValues';
import { Message } from '@/components/Message';
import { MetricChart } from '@/components/MetricChart';
import { StatusBadge } from '@/components/StatusBadge';
import { metricNames } from '@/format';
import { useMachines, useReadings } from '@/queries';
import { colors, space } from '@/theme';

export default function MachineScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const machines = useMachines();
  const readings = useReadings(id, '1h');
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
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: machine.name }} />
      <Text style={styles.location}>{machine.location}</Text>
      <StatusBadge status={machine.status} />
      {machine.latest && <CurrentValues reading={machine.latest} />}
      {readings.data ? (
        metricNames.map((metric) => (
          <MetricChart key={metric} metric={metric} readings={readings.data} />
        ))
      ) : (
        <Message
          isLoading={readings.isFetching}
          error={readings.error}
          empty="No readings in this period."
          onRetry={readings.refetch}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.md, gap: space.md },
  location: { fontSize: 16, color: colors.muted },
});
