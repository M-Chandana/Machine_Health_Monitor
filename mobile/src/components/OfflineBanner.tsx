import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { formatDateTime } from '@/format';
import { useLive } from '@/live/LiveProvider';
import { space } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

/** Shown while the server cannot be reached. `updatedAt` is when the data was last fresh. */
export function OfflineBanner({ updatedAt }: { updatedAt: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { connected } = useLive();
  if (connected) return null;
  return (
    <View accessibilityLiveRegion="polite" role="status" style={styles.banner}>
      <MaterialCommunityIcons name="cloud-off-outline" size={18} color={colors.bannerText} />
      <Text style={styles.text}>
        Offline{updatedAt > 0 && `, last updated ${formatDateTime(updatedAt)}`}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.bannerBackground,
  },
  text: { flexShrink: 1, color: colors.bannerText, fontSize: 14, fontWeight: '600' },
}));
