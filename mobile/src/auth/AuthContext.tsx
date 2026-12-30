import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { send } from '@/api/client';
import type { Session, User } from '@/api/types';
import { clearSaved, restoreSaved } from '@/offline/cache';
import { disablePush, forgetPush } from '@/push';
import { queryClient } from '@/queries';

import * as session from './session';

type Auth = {
  user: User | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = session.onChange((current) => {
      setUser(current?.user ?? null);
      // Covers logout and a rejected refresh token. The next user must not see old data.
      if (!current) {
        void clearSaved(queryClient);
        forgetPush().catch((error) => console.warn('Could not stop notifications', error));
      }
    });
    // A damaged cache must not stop anyone from signing in.
    restoreSaved(queryClient)
      .catch((error) => console.warn('Could not restore saved data', error))
      .then(session.restore)
      .catch((error) => console.warn('Could not restore the session', error))
      .finally(() => setIsLoading(false));
    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    const body = { email, password };
    await session.set(await send<Session>('/auth/login', { method: 'POST', body }));
  };

  const signOut = async () => {
    // Without a connection the server keeps the token, but the phone stops listening.
    await disablePush().catch(() => undefined);
    await session.set(null);
  };

  return <AuthContext value={{ user, isLoading, signIn, signOut }}>{children}</AuthContext>;
}
