import { ActivityIndicator, Text, View } from 'react-native';

import { space } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

import { Button } from './Button';

type Props = {
  isLoading: boolean;
  error: Error | null;
  empty: string;
  onRetry: () => void;
};

/** Fills a screen that has no data to show, and says why. */
export function Message({ isLoading, error, empty, onRetry }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  if (isLoading) {
    return (
      <View style={styles.box}>
        <ActivityIndicator accessibilityLabel="Loading" color={colors.primary} size="large" />
      </View>
    );
  }
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{error ? error.message : empty}</Text>
      {error && <Button label="Try again" variant="outline" onPress={onRetry} />}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: { padding: space.xl, gap: space.md, alignItems: 'center' },
  text: { fontSize: 16, color: colors.muted, textAlign: 'center' },
}));
