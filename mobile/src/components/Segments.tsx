import { Pressable, Text, View } from 'react-native';

import { radius, touchTarget } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

type Props<T> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** A row of choices where exactly one is selected. */
export function Segments<T extends string | number>({ options, value, onChange }: Props<T>) {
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
