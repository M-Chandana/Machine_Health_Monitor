import type { Session } from '@/api/types';

// The browser is only a development preview. SecureStore exists on phones only.
const KEY = 'session';

export async function loadSession(): Promise<Session | null> {
  const saved = sessionStorage.getItem(KEY);
  return saved ? JSON.parse(saved) : null;
}

export async function saveSession(session: Session | null) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
  else sessionStorage.removeItem(KEY);
}
