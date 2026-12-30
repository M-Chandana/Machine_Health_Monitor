import { API_URL } from './config';

const TIMEOUT_MS = 8000;

/** The server answered, but with an error. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(message);
  }
}

/** The server could not be reached. */
export class OfflineError extends Error {
  constructor() {
    super('Cannot reach the server.');
  }
}

export type RequestOptions = { method?: string; body?: unknown; token?: string };

export async function send<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  let text: string;
  try {
    response = await fetch(API_URL + path, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(options.token && { Authorization: `Bearer ${options.token}` }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    text = await response.text();
  } catch {
    throw new OfflineError();
  } finally {
    clearTimeout(timer);
  }

  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // An error page from a proxy is not JSON. The status below still describes it.
  }
  if (!response.ok) {
    const message = (body as { error?: string } | null)?.error;
    throw new ApiError(message ?? 'Something went wrong. Try again.', response.status, body);
  }
  return body as T;
}
