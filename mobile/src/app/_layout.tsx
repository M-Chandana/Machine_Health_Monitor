import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { LiveProvider } from '@/live/LiveProvider';
import { AckProvider } from '@/offline/AckProvider';
import { startSaving } from '@/offline/cache';
import { queryClient } from '@/queries';
import { colors } from '@/theme';

function Navigator() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.ink },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!!user}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Back' }} />
        <Stack.Screen name="machine/[id]" options={{ title: 'Machine' }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => startSaving(queryClient), []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LiveProvider>
          <AckProvider>
            <Navigator />
          </AckProvider>
        </LiveProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
