import * as SecureStore from 'expo-secure-store';

import type { Session } from '@/api/types';

const KEY = 'session';

export async function loadSession(): Promise<Session | null> {
  const saved = await SecureStore.getItemAsync(KEY);
  return saved ? JSON.parse(saved) : null;
}

export async function saveSession(session: Session | null) {
  if (session) await SecureStore.setItemAsync(KEY, JSON.stringify(session));
  else await SecureStore.deleteItemAsync(KEY);
}
