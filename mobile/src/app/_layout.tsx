import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { PhoneFrame } from '@/components/PhoneFrame';
import { LiveProvider } from '@/live/LiveProvider';
import { AckProvider } from '@/offline/AckProvider';
import { startSaving } from '@/offline/cache';
import { queryClient } from '@/queries';
import { ThemeProvider, useTheme } from '@/ThemeProvider';

function Navigator() {
  const { user, isLoading } = useAuth();
  const { colors, isDark } = useTheme();
  if (isLoading) return null;
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.ink },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
          <Stack.Screen name="machine/[id]" options={{ title: 'Machine' }} />
          <Stack.Screen name="scan" options={{ title: 'Scan a machine' }} />
          <Stack.Protected guard={user?.role === 'manager'}>
            <Stack.Screen name="limits/[id]" options={{ title: 'Limits' }} />
            <Stack.Screen name="new-task" options={{ title: 'New maintenance task' }} />
          </Stack.Protected>
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

function App() {
  useEffect(() => startSaving(queryClient), []);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <LiveProvider>
            <AckProvider>
              <Navigator />
            </AckProvider>
          </LiveProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <PhoneFrame>
      <App />
    </PhoneFrame>
  );
}
