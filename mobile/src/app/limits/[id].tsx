import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, TextInput, View } from 'react-native';

import { api } from '@/api/authorized';
import type { Limits, Machine } from '@/api/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ErrorText } from '@/components/ErrorText';
import { Message } from '@/components/Message';
import { metricNames, metrics } from '@/format';
import { parseLimits, toTexts } from '@/limitForm';
import { keys, queryClient, useMachines } from '@/queries';
import { radius, space, touchTarget } from '@/theme';
import { makeStyles } from '@/ThemeProvider';
import { useAction } from '@/useAction';

export default function LimitsScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const machines = useMachines();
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
  return <LimitsForm machine={machine} />;
}

function LimitsForm({ machine }: { machine: Machine }) {
  const styles = useStyles();
  const [texts, setTexts] = useState(() => toTexts(machine.limits));
  const { busy, error, run } = useAction();

  const save = async () => {
    const limits = parseLimits(texts);
    if (typeof limits === 'string') throw new Error(limits);
    await api<Limits>(`/machines/${machine.id}/limits`, { method: 'PUT', body: limits });
    await queryClient.invalidateQueries({ queryKey: keys.machines });
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill}>
      <Stack.Screen options={{ title: `Limits: ${machine.name}` }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.muted}>
          New limits apply to the next readings from this machine. Alerts already raised stay.
        </Text>
        {metricNames.map((metric) => (
          <Card key={metric} title={`${metrics[metric].label} (${metrics[metric].unit})`}>
            <View style={styles.row}>
              {(['warning', 'critical'] as const).map((level) => (
                <View key={level} style={styles.field}>
                  <Text style={styles.label}>
                    {level === 'warning' ? 'Warning above' : 'Critical above'}
                  </Text>
                  <TextInput
                    accessibilityLabel={`${metrics[metric].label} ${level} limit`}
                    keyboardType="decimal-pad"
                    onChangeText={(text) =>
                      setTexts((old) => ({ ...old, [metric]: { ...old[metric], [level]: text } }))
                    }
                    style={styles.input}
                    value={texts[metric][level]}
                  />
                </View>
              ))}
            </View>
          </Card>
        ))}
        <ErrorText message={error} />
        <Button label="Save limits" busy={busy} onPress={() => run(save)} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  content: { padding: space.md, gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  field: { flex: 1, gap: space.xs },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  muted: { fontSize: 14, color: colors.muted },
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
}));
