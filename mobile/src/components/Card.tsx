import type { PropsWithChildren } from 'react';
import { Text, View } from 'react-native';

import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

export function Card({ title, children }: PropsWithChildren<{ title: string }>) {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius,
    padding: space.md,
    gap: space.sm,
  },
  title: { fontSize: 17, fontWeight: '700', color: colors.ink },
}));
