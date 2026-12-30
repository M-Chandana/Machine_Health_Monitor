import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Pressable } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { listenForPush } from '@/push';
import { useTheme } from '@/ThemeProvider';

export default function TabLayout() {
  const { colors } = useTheme();
  const { user } = useAuth();

  useEffect(() => {
    const listening = listenForPush((data) =>
      router.navigate(data.maintenanceId ? '/service' : '/alerts'),
    );
    return () => {
      void listening.then((stop) => stop());
    };
  }, []);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.ink },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Machines',
          headerRight: () => (
            <Pressable
              accessibilityLabel="Scan a machine label"
              accessibilityRole="button"
              onPress={() => router.push('/scan')}
              style={{ padding: 12 }}
            >
              <MaterialCommunityIcons name="qrcode-scan" color={colors.primary} size={24} />
            </Pressable>
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="factory" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="bell-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="service"
        options={{
          title: 'Service',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="wrench-outline" color={color as string} size={size} />
          ),
        }}
      />
      <Tabs.Protected guard={user?.role === 'manager'}>
        <Tabs.Screen
          name="analytics"
          options={{
            title: 'Analytics',
            tabBarIcon: ({ color, size }) => (
              <MaterialCommunityIcons name="chart-line" color={color as string} size={size} />
            ),
          }}
        />
      </Tabs.Protected>
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog-outline" color={color as string} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}
