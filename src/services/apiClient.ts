import { appConfig } from '@/config';

/**
 * Thin typed wrapper around `fetch`, shared by all services.
 *
 * - Prefixes requests with a base URL.
 * - Serializes JSON bodies and parses JSON responses (204 → undefined).
 * - Throws `ApiError` (with the HTTP status) on non-2xx responses.
 * - Aborts requests that exceed `appConfig.api.timeoutMs`.
 *
 * Use `apiClient` for your own backend (`appConfig.api.baseUrl`) or
 * `createApiClient(baseUrl)` to talk to a different host — e.g. the demo
 * users service points at a public API.
 *
 * Auth is handled here too: `setAuthToken` stores the bearer token that every
 * request sends, and `setTokenRefresher` registers a callback used to retry a
 * request once after a 401 (see `lib/authSession`).
 */
export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

/** Bearer token sent with every request (null when signed out). */
let authToken: string | null = null;

/** Called once after a 401; resolves to a fresh access token, or null. */
let tokenRefresher: (() => Promise<string | null>) | null = null;

/** In-flight refresh, so parallel 401s trigger a single refresh call. */
let refreshInFlight: Promise<string | null> | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function setTokenRefresher(refresher: (() => Promise<string | null>) | null): void {
  tokenRefresher = refresher;
}

function refreshAuthToken(): Promise<string | null> {
  if (!tokenRefresher) return Promise.resolve(null);
  refreshInFlight ??= tokenRefresher().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  /** Plain object serialized to a JSON body. */
  body?: unknown;
  /** Appended as a query string (undefined/null values are skipped). */
  query?: Query;
  /** Skip the bearer header and the refresh-and-retry on 401 (auth endpoints). */
  skipAuth?: boolean;
}

function buildUrl(baseUrl: string, path: string, query?: Query): string {
  const url = `${baseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null) params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export interface ApiClientOptions {
  /**
   * Whether cookies ride along. `'include'` for our own backend (the session
   * cookies must reach it, and show up in the request's `Cookie` header);
   * third-party APIs that answer `Access-Control-Allow-Origin: *` must stay on
   * the default, since the browser rejects credentialed cross-origin requests
   * to a wildcard origin.
   */
  credentials?: RequestCredentials;
}

export function createApiClient(baseUrl: string, clientOptions: ApiClientOptions = {}) {
  const { credentials = 'same-origin' } = clientOptions;

  async function send(
    path: string,
    options: Omit<RequestOptions, 'skipAuth'>,
    token: string | null,
  ): Promise<Response> {
    const { body, query, headers, ...rest } = options;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), appConfig.api.timeoutMs);

    try {
      return await fetch(buildUrl(baseUrl, path, query), {
        ...rest,
        signal: controller.signal,
        credentials,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new ApiError('Request timed out', 408);
      }
      throw new ApiError('Network error', 0, err);
    } finally {
      clearTimeout(timeout);
    }
  }

  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { skipAuth, ...init } = options;
    let response = await send(path, init, skipAuth ? null : authToken);

    // Access tokens are short-lived; on a 401 try one refresh and replay.
    if (response.status === 401 && !skipAuth && tokenRefresher) {
      const token = await refreshAuthToken();
      if (token) response = await send(path, init, token);
    }

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const payload = response.status === 204 ? undefined : isJson ? await response.json() : await response.text();

    if (!response.ok) {
      const message =
        (payload && typeof payload === 'object' && 'message' in payload
          ? String((payload as { message: unknown }).message)
          : undefined) ?? `Request failed with status ${response.status}`;
      throw new ApiError(message, response.status, payload);
    }

    return payload as T;
  }

  return {
    get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'GET' }),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'POST', body }),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'PUT', body }),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      request<T>(path, { ...options, method: 'PATCH', body }),
    delete: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: 'DELETE' }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/**
 * Default client pointed at the app's own backend. `credentials: 'include'`
 * sends the session cookies with every call, so each request in DevTools →
 * Network carries the session in its `Cookie` header.
 */
export const apiClient = createApiClient(appConfig.api.baseUrl, { credentials: 'include' });
