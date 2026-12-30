import * as session from '@/auth/session';

import { ApiError, send, sendForText, type RequestOptions } from './client';

let refreshing: Promise<string> | null = null;

/** Get a new access token. Requests that expire together share one refresh. */
export function refreshAccessToken(): Promise<string> {
  refreshing ??= refresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function refresh() {
  const before = session.get();
  if (!before) throw new ApiError('Sign in again.', 401, null);
  try {
    const { access_token } = await send<{ access_token: string }>('/auth/refresh', {
      method: 'POST',
      token: before.refresh_token,
    });
    // The user may have signed out, or in as someone else, while this was running.
    if (session.get() !== before) throw new ApiError('Sign in again.', 401, null);
    await session.set({ ...before, access_token });
    return access_token;
  } catch (error) {
    const rejected = error instanceof ApiError && [401, 422].includes(error.status);
    if (rejected && session.get() === before) await session.set(null);
    throw error;
  }
}

type AuthorizedOptions = Omit<RequestOptions, 'token'>;

/** Send a request as the signed-in user, and renew an expired token once. */
async function withToken<T>(request: (token?: string) => Promise<T>) {
  const token = session.get()?.access_token;
  try {
    return await request(token);
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !token) throw error;
    return request(await refreshAccessToken());
  }
}

export const api = <T>(path: string, options: AuthorizedOptions = {}) =>
  withToken((token) => send<T>(path, { ...options, token }));

export const apiText = (path: string, options: AuthorizedOptions = {}) =>
  withToken((token) => sendForText(path, { ...options, token }));
