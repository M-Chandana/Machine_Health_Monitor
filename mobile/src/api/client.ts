import { API_URL, isDemo } from './config';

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

export type RequestOptions = {
  method?: string;
  /** Sent as JSON, unless it is a form with files. */
  body?: unknown;
  token?: string;
  timeoutMs?: number;
};

export async function send<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const text = await sendForText(path, options);
  return (text ? JSON.parse(text) : null) as T;
}

type Answer = { status: number; text: string };

async function fetchAnswer(path: string, options: RequestOptions): Promise<Answer> {
  const isForm = options.body instanceof FormData;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS);
  try {
    const response = await fetch(API_URL + path, {
      method: options.method ?? 'GET',
      headers: {
        ...(options.body !== undefined && !isForm && { 'Content-Type': 'application/json' }),
        ...(options.token && { Authorization: `Bearer ${options.token}` }),
      },
      body: isForm
        ? (options.body as FormData)
        : options.body === undefined
          ? undefined
          : JSON.stringify(options.body),
      signal: controller.signal,
    });
    return { status: response.status, text: await response.text() };
  } catch {
    throw new OfflineError();
  } finally {
    clearTimeout(timer);
  }
}

/** Send a request and return the answer as it came, for example a CSV file. */
export async function sendForText(path: string, options: RequestOptions = {}): Promise<string> {
  const { status, text } = isDemo
    ? (await import('@/demo')).answer(path, options)
    : await fetchAnswer(path, options);

  if (status >= 200 && status < 300) return text;
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    // An error page from a proxy is not JSON. The status below still describes it.
  }
  const message = (body as { error?: string } | null)?.error;
  throw new ApiError(message ?? 'Something went wrong. Try again.', status, body);
}
