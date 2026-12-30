import { Pressable, Text, View } from 'react-native';

import type { Range } from '@/api/types';
import { radius, touchTarget } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

const options: { value: Range; label: string }[] = [
  { value: '15m', label: '15 min' },
  { value: '1h', label: '1 hour' },
  { value: '24h', label: '24 hours' },
];

export function RangePicker({
  value,
  onChange,
}: {
  value: Range;
  onChange: (range: Range) => void;
}) {
  const styles = useStyles();
  return (
    <View accessibilityRole="radiogroup" style={styles.group}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={[styles.label, selected && styles.selectedLabel]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  group: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius,
    overflow: 'hidden',
  },
  option: { flex: 1, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.primary },
  label: { fontSize: 15, fontWeight: '600', color: colors.primary },
  selectedLabel: { color: colors.onPrimary },
}));
