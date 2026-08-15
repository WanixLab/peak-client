import { appConfig } from '@/config';
import type { User } from '@/redux/slices/authSlice';
import { getCookie, removeCookie, setCookie } from './cookies';

/**
 * Persists the auth session in **cookies**.
 *
 * Cookies (rather than localStorage) so the session travels with every request
 * to the API and is inspectable in DevTools → Network → Headers → `Cookie`,
 * next to the `Authorization: Bearer …` header the API client adds.
 *
 * Without "remember me" these are *session cookies*: they live in the browser
 * session only and disappear when the browser is closed. With "remember me"
 * they get a `Max-Age` matching the session lifetime the backend reports
 * (`expiresIn`).
 *
 * Note: these are readable by JS (not `HttpOnly`) because the client needs the
 * token to build the `Authorization` header. Moving to `HttpOnly` cookies set
 * by the server is the stronger option if XSS hardening becomes a requirement.
 *
 * All functions are safe to call on the server (they no-op without `document`).
 */

export interface StoredSession {
  user: User;
  /** Access token (short-lived). */
  token: string;
  /** Refresh token used to mint a new access token when it expires. */
  refreshToken?: string;
}

/** How long the cookies live; omitted (session cookie) unless "remember me". */
export interface PersistOptions {
  rememberMe?: boolean;
  /** Session lifetime in seconds, as reported by the backend. */
  expiresIn?: number;
}

const keys = appConfig.auth;

function cookieOptions({ rememberMe, expiresIn }: PersistOptions = {}) {
  return rememberMe ? { maxAgeSec: expiresIn ?? keys.rememberMeFallbackSec } : {};
}

export function saveSession(session: StoredSession, options: PersistOptions = {}): void {
  const opts = cookieOptions(options);
  setCookie(keys.tokenStorageKey, session.token, opts);
  setCookie(keys.userStorageKey, JSON.stringify(session.user), opts);
  if (session.refreshToken) {
    setCookie(keys.refreshTokenStorageKey, session.refreshToken, opts);
  }
  // Remember the choice so a later refresh keeps the same cookie lifetime.
  setCookie(keys.rememberStorageKey, options.rememberMe ? '1' : '0', opts);
}

/** Update just the tokens, keeping the stored user (used after a refresh). */
export function saveTokens(tokens: { token: string; refreshToken?: string }): void {
  const opts = cookieOptions({ rememberMe: getCookie(keys.rememberStorageKey) === '1' });
  setCookie(keys.tokenStorageKey, tokens.token, opts);
  if (tokens.refreshToken) setCookie(keys.refreshTokenStorageKey, tokens.refreshToken, opts);
}

export function loadSession(): StoredSession | null {
  const token = getCookie(keys.tokenStorageKey);
  const rawUser = getCookie(keys.userStorageKey);
  if (!token || !rawUser) return null;
  try {
    return {
      token,
      refreshToken: getCookie(keys.refreshTokenStorageKey) ?? undefined,
      user: JSON.parse(rawUser) as User,
    };
  } catch {
    return null;
  }
}

export function clearSession(): void {
  removeCookie(keys.tokenStorageKey);
  removeCookie(keys.refreshTokenStorageKey);
  removeCookie(keys.userStorageKey);
  removeCookie(keys.rememberStorageKey);
}
