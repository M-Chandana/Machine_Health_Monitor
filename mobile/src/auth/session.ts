import type { Session } from '@/api/types';

import { loadSession, saveSession } from './tokenStore';

type Listener = (session: Session | null) => void;

let current: Session | null = null;
const listeners = new Set<Listener>();

export const get = () => current;

export async function set(next: Session | null) {
  current = next;
  listeners.forEach((listener) => listener(next));
  await saveSession(next);
}

export async function restore() {
  current = await loadSession();
  listeners.forEach((listener) => listener(current));
}

export function onChange(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
