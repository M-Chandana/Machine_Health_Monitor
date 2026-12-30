import { useMemo } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import { MachineCard } from '@/components/MachineCard';
import { useMachines } from '@/queries';
import { sortByUrgency } from '@/sortMachines';
import { space } from '@/theme';

export default function MachinesScreen() {
  const machines = useMachines();
  const sorted = useMemo(() => sortByUrgency(machines.data ?? []), [machines.data]);
  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={sorted}
      keyExtractor={(machine) => String(machine.id)}
      renderItem={({ item }) => <MachineCard machine={item} onPress={() => {}} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.md, gap: space.md },
});
