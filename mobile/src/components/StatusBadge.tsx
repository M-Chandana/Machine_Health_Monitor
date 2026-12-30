import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import type { MachineStatus } from '@/api/types';
import { space, statusLabels } from '@/theme';
import { makeStyles, useTheme } from '@/ThemeProvider';

export function StatusBadge({ status }: { status: MachineStatus }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { label, icon } = statusLabels[status];
  const { color, tint } = colors.status[status];
  return (
    <View style={[styles.badge, { backgroundColor: tint }]}>
      <MaterialCommunityIcons name={icon} size={16} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: 6,
  },
  label: { fontSize: 13, fontWeight: '700' },
}));
