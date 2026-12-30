import type { RequestOptions } from '@/api/client';

import { DemoError, DemoServer, TICK_MS } from './server';

export const demo = new DemoServer();

setInterval(() => demo.tick(), TICK_MS);

/** Answer like the real server would, so the rest of the app needs no special cases. */
export function answer(path: string, options: RequestOptions) {
  try {
    const result = demo.handle(path, options);
    return { status: 200, text: typeof result === 'string' ? result : JSON.stringify(result) };
  } catch (error) {
    if (!(error instanceof DemoError)) throw error;
    const text = JSON.stringify({ error: error.message, alert: error.alert });
    return { status: error.status, text };
  }
}
