import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList } from 'react-native';

import { MachineCard } from '@/components/MachineCard';
import { Message } from '@/components/Message';
import { OfflineBanner } from '@/components/OfflineBanner';
import { useMachines } from '@/queries';
import { sortByUrgency } from '@/sortMachines';
import { space } from '@/theme';
import { usePullToRefresh } from '@/usePullToRefresh';
import { makeStyles } from '@/ThemeProvider';

export default function MachinesScreen() {
  const styles = useStyles();
  const machines = useMachines();
  const sorted = useMemo(() => sortByUrgency(machines.data ?? []), [machines.data]);
  const pull = usePullToRefresh(machines.refetch);
  return (
    <>
      <OfflineBanner updatedAt={machines.dataUpdatedAt} />
      <FlatList
        {...pull}
        contentContainerStyle={styles.list}
        data={sorted}
        keyExtractor={(machine) => String(machine.id)}
        ListEmptyComponent={
          <Message
            isLoading={machines.isFetching}
            error={machines.error}
            empty="No machines yet. Run the seed command on the server."
            onRetry={machines.refetch}
          />
        }
        renderItem={({ item }) => (
          <MachineCard machine={item} onPress={() => router.push(`/machine/${item.id}`)} />
        )}
      />
    </>
  );
}

const useStyles = makeStyles(() => ({
  list: { padding: space.md, gap: space.md },
}));
