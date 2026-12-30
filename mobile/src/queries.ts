import { focusManager, QueryClient, onlineManager, useQuery } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { AppState, Platform } from 'react-native';

import { api } from '@/api/authorized';
import { ApiError } from '@/api/client';
import { upsertAlert } from '@/live/merge';
import type {
  Alert,
  Machine,
  MaintenanceTask,
  Range,
  ReadingPoint,
  Summary,
  User,
} from '@/api/types';

const ONE_DAY = 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      gcTime: ONE_DAY,
      // An error answer will not change by asking again. A lost connection might.
      retry: (count, error) => !(error instanceof ApiError) && count < 1,
    },
  },
});

if (Platform.OS !== 'web') {
  // The plant network may have no internet, so only the local connection matters.
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
  );
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (state) =>
      setFocused(state === 'active'),
    );
    return () => subscription.remove();
  });
}

export const keys = {
  machines: ['machines'] as const,
  alerts: ['alerts'] as const,
  operators: ['operators'] as const,
  maintenance: ['maintenance'] as const,
  summary: (days: number) => ['summary', days] as const,
  readings: (machineId: number, range: Range) => ['readings', machineId, range] as const,
};

export function useMachines() {
  return useQuery({
    queryKey: keys.machines,
    queryFn: () => api<Machine[]>('/machines'),
    // The server decides when a machine has gone silent, so ask regularly.
    refetchInterval: 15_000,
  });
}

export function useReadings(machineId: number, range: Range) {
  return useQuery({
    queryKey: keys.readings(machineId, range),
    queryFn: () => api<ReadingPoint[]>(`/machines/${machineId}/readings?range=${range}`),
  });
}

export function useAlerts() {
  return useQuery({ queryKey: keys.alerts, queryFn: () => api<Alert[]>('/alerts') });
}

export function useOperators() {
  return useQuery({ queryKey: keys.operators, queryFn: () => api<User[]>('/auth/operators') });
}

/** Show an alert the server just sent back, without loading the whole list again. */
export const showAlert = (alert: Alert) =>
  queryClient.setQueryData<Alert[]>(keys.alerts, (old) => old && upsertAlert(old, alert));

export function useSummary(days: number) {
  return useQuery({
    queryKey: keys.summary(days),
    queryFn: () => api<Summary>(`/analytics/summary?days=${days}`),
  });
}

export function useMaintenance() {
  return useQuery({
    queryKey: keys.maintenance,
    queryFn: () => api<MaintenanceTask[]>('/maintenance'),
  });
}
