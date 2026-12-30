import { Text, View } from 'react-native';

import { useAcks } from '@/offline/AckProvider';
import { radius, space } from '@/theme';
import { makeStyles } from '@/ThemeProvider';

import { Button } from './Button';

/** Tells the user when an acknowledgement could not be saved, and why. */
export function AckNotice() {
  const styles = useStyles();
  const { notice, clearNotice } = useAcks();
  if (!notice || !clearNotice) return null;
  return (
    <View role="alert" style={styles.box}>
      <Text style={styles.text}>{notice}</Text>
      <Button label="Close" variant="outline" onPress={clearNotice} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: {
    margin: space.md,
    padding: space.md,
    gap: space.sm,
    borderRadius: radius,
    backgroundColor: colors.status.warning.tint,
  },
  text: { fontSize: 15, color: colors.ink },
}));
