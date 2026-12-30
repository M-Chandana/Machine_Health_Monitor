import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { api } from '@/api/authorized';
import { Button } from '@/components/Button';
import { ErrorText } from '@/components/ErrorText';
import { keys, queryClient, useMachines } from '@/queries';
import { radius, space, touchTarget } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { useAction } from '@/useAction';

export default function NewTaskScreen() {
  const styles = useStyles();
  const machines = useMachines();
  const [machineId, setMachineId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [days, setDays] = useState('30');
  const { busy, error, run } = useAction();

  const save = async () => {
    if (machineId === null) throw new Error('Choose a machine.');
    if (!title.trim()) throw new Error('Enter what needs to be done.');
    const interval = Number(days);
    if (!Number.isInteger(interval) || interval < 1) {
      throw new Error('Enter a whole number of days, 1 or more.');
    }
    const body = { machine_id: machineId, title: title.trim(), interval_days: interval };
    await api('/maintenance', { method: 'POST', body });
    await queryClient.invalidateQueries({ queryKey: keys.maintenance });
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text style={styles.label}>Task</Text>
          <TextInput
            accessibilityLabel="Task"
            maxLength={120}
            onChangeText={setTitle}
            style={styles.input}
            value={title}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Repeat every (days)</Text>
          <TextInput
            accessibilityLabel="Repeat every (days)"
            keyboardType="number-pad"
            onChangeText={setDays}
            style={styles.input}
            value={days}
          />
        </View>
        <View accessibilityRole="radiogroup" style={styles.field}>
          <Text style={styles.label}>Machine</Text>
          {machines.data?.map((machine) => {
            const selected = machine.id === machineId;
            return (
              <Pressable
                key={machine.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setMachineId(machine.id)}
                style={[styles.option, selected && styles.selected]}
              >
                <Text style={[styles.optionText, selected && styles.selectedText]}>
                  {machine.name}, {machine.location}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <ErrorText message={error} />
        <Button label="Add task" busy={busy} onPress={() => run(save)} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  content: { padding: space.md, gap: space.md },
  field: { gap: space.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: touchTarget,
    borderWidth: 1,
    borderColor: colors.muted,
    borderRadius: radius,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  option: {
    minHeight: touchTarget,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  optionText: { fontSize: 15, color: colors.ink },
  selectedText: { color: colors.onPrimary, fontWeight: '600' },
}));
