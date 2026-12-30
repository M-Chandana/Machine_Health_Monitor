import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import type { Machine, MachineStatus } from '@/api/types';
import { radius, space, statusLabels, touchTarget } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

type Props = {
  machines: Machine[];
  search: string;
  onSearch: (text: string) => void;
  status: MachineStatus | null;
  onStatus: (status: MachineStatus | null) => void;
};

const statuses: MachineStatus[] = ['critical', 'warning', 'no_data', 'normal'];

export function MachineFilters({ machines, search, onSearch, status, onStatus }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const choices = [
    { value: null, label: 'All', count: machines.length },
    ...statuses.map((value) => ({
      value,
      label: statusLabels[value].label,
      count: machines.filter((machine) => machine.status === value).length,
    })),
  ];

  return (
    <View style={styles.box}>
      <TextInput
        accessibilityLabel="Search machines"
        autoCorrect={false}
        clearButtonMode="while-editing"
        onChangeText={onSearch}
        placeholder="Search by name or location"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={search}
      />
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        {choices.map(({ value, label, count }) => {
          const selected = value === status;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onStatus(value)}
              style={[styles.chip, selected && styles.selected]}
            >
              <Text style={[styles.label, selected && styles.selectedLabel]}>
                {label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: { gap: space.sm },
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
  chips: { gap: space.sm },
  chip: {
    minHeight: touchTarget,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: touchTarget / 2,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  label: { fontSize: 14, fontWeight: '600', color: colors.ink },
  selectedLabel: { color: colors.onPrimary },
}));
