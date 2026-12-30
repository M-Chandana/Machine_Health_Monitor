import * as session from '@/auth/session';

import { ApiError, send, type RequestOptions } from './client';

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

/** Send a request as the signed-in user, and renew an expired token once. */
export async function api<T>(path: string, options: Omit<RequestOptions, 'token'> = {}) {
  const token = session.get()?.access_token;
  try {
    return await send<T>(path, { ...options, token });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || !token) throw error;
    return send<T>(path, { ...options, token: await refreshAccessToken() });
  }
}
