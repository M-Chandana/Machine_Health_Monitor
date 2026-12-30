import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList } from 'react-native';

import type { MachineStatus } from '@/api/types';
import { MachineCard } from '@/components/MachineCard';
import { MachineFilters } from '@/components/MachineFilters';
import { Message } from '@/components/Message';
import { OfflineBanner } from '@/components/OfflineBanner';
import { filterMachines } from '@/filterMachines';
import { useMachines } from '@/queries';
import { sortByUrgency } from '@/sortMachines';
import { space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { usePullToRefresh } from '@/usePullToRefresh';

export default function MachinesScreen() {
  const styles = useStyles();
  const machines = useMachines();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<MachineStatus | null>(null);
  const all = useMemo(() => machines.data ?? [], [machines.data]);
  const shown = useMemo(
    () => sortByUrgency(filterMachines(all, search, status)),
    [all, search, status],
  );
  const pull = usePullToRefresh(machines.refetch);
  return (
    <>
      <OfflineBanner updatedAt={machines.dataUpdatedAt} />
      <FlatList
        {...pull}
        contentContainerStyle={styles.list}
        data={shown}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          all.length > 0 ? (
            <MachineFilters
              machines={all}
              search={search}
              onSearch={setSearch}
              status={status}
              onStatus={setStatus}
            />
          ) : undefined
        }
        keyExtractor={(machine) => String(machine.id)}
        ListEmptyComponent={
          <Message
            isLoading={machines.isFetching && !machines.data}
            error={machines.data ? null : machines.error}
            empty={
              all.length > 0
                ? 'No machines match your search.'
                : 'No machines yet. Run the seed command on the server.'
            }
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
