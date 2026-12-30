import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import type { MachineStatus } from '@/api/types';
import { space, statusStyles } from '@/theme';

export function StatusBadge({ status }: { status: MachineStatus }) {
  const { label, color, tint, icon } = statusStyles[status];
  return (
    <View style={[styles.badge, { backgroundColor: tint }]}>
      <MaterialCommunityIcons name={icon} size={16} color={color} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
