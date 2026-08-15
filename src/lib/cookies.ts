/**
 * Minimal `document.cookie` helper.
 *
 * All functions are safe to call on the server (they no-op without `document`).
 * Cookies are scoped to `path=/` with `SameSite=Lax`, and get the `Secure`
 * flag automatically when the page is served over HTTPS.
 */

export interface CookieOptions {
  /**
   * Lifetime in seconds. Omit for a *session cookie* — the browser drops it
   * when the tab/window closes, which is what we want unless "remember me"
   * is ticked.
   */
  maxAgeSec?: number;
}

function isSecureContext(): boolean {
  return typeof location !== 'undefined' && location.protocol === 'https:';
}

export function setCookie(name: string, value: string, options: CookieOptions = {}): void {
  if (typeof document === 'undefined') return;
  const parts = [
    `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
    'path=/',
    'SameSite=Lax',
  ];
  if (options.maxAgeSec !== undefined) parts.push(`Max-Age=${Math.floor(options.maxAgeSec)}`);
  if (isSecureContext()) parts.push('Secure');
  document.cookie = parts.join('; ');
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const target = encodeURIComponent(name);
  for (const part of document.cookie.split('; ')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq) === target) return decodeURIComponent(part.slice(eq + 1));
  }
  return null;
}

export function removeCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${encodeURIComponent(name)}=; path=/; Max-Age=0; SameSite=Lax`;
}
