import { FlatList, StyleSheet } from 'react-native';

import { MachineCard } from '@/components/MachineCard';
import { useMachines } from '@/queries';
import { space } from '@/theme';

export default function MachinesScreen() {
  const machines = useMachines();
  return (
    <FlatList
      contentContainerStyle={styles.list}
      data={machines.data}
      keyExtractor={(machine) => String(machine.id)}
      renderItem={({ item }) => <MachineCard machine={item} onPress={() => {}} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.md, gap: space.md },
});
