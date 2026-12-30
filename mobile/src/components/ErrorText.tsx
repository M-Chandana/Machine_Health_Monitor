import { Text } from 'react-native';

import { makeStyles } from '@/ThemeProvider';

export function ErrorText({ message }: { message: string | null }) {
  const styles = useStyles();
  if (!message) return null;
  return (
    <Text accessibilityLiveRegion="polite" role="alert" style={styles.text}>
      {message}
    </Text>
  );
}

const useStyles = makeStyles((colors) => ({
  text: { fontSize: 15, color: colors.danger },
}));
