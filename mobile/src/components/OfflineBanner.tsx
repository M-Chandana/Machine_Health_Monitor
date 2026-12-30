import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { formatDateTime } from '@/format';
import { useLive } from '@/live/LiveProvider';
import { colors, space } from '@/theme';

/** Shown while the server cannot be reached. `updatedAt` is when the data was last fresh. */
export function OfflineBanner({ updatedAt }: { updatedAt: number }) {
  const { connected } = useLive();
  if (connected) return null;
  return (
    <View accessibilityLiveRegion="polite" role="status" style={styles.banner}>
      <MaterialCommunityIcons name="cloud-off-outline" size={18} color={colors.onPrimary} />
      <Text style={styles.text}>
        Offline{updatedAt > 0 && `, last updated ${formatDateTime(updatedAt)}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.ink,
  },
  text: { flexShrink: 1, color: colors.onPrimary, fontSize: 14, fontWeight: '600' },
});
