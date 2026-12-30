import { ActivityIndicator, Pressable, Text } from 'react-native';

import { radius, space, touchTarget } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

type Props = {
  label: string;
  onPress: () => void;
  busy?: boolean;
  variant?: 'primary' | 'outline' | 'danger';
};

export function Button({ label, onPress, busy = false, variant = 'primary' }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const filled = variant === 'primary';
  const color = filled ? colors.onPrimary : variant === 'danger' ? colors.danger : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        filled ? styles.filled : { borderColor: color, borderWidth: 1 },
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <Text style={[styles.label, { color }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  button: {
    minHeight: touchTarget,
    borderRadius: radius,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  filled: { backgroundColor: colors.primary },
  pressed: { opacity: 0.75 },
  label: { fontSize: 16, fontWeight: '600' },
}));
