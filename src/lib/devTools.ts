import { appConfig } from '@/config';

/**
 * Dev/tester switches that change how `apiClient` behaves in THIS browser only
 * (stored in localStorage). Managed at /settings/dev-tools.
 *
 * - `dataMode: 'empty'`  — GET responses come back with every array emptied and numbers zeroed,
 *   so pages render their empty state.
 * - `dataMode: 'error'`  — GET requests fail with a 500 ApiError.
 * - `latency: 'delay'`   — GET requests wait `delayMs` before going out (skeletons stay longer).
 * - `latency: 'hang'`    — GET requests never resolve (skeleton forever).
 * - `pathFilter`         — only affect paths containing this text (blank = all).
 *
 * Auth, permission, consent and the dev-tools endpoints themselves are never
 * affected, otherwise the app could not load its shell.
 */
export type DevDataMode = 'normal' | 'empty' | 'error';
export type DevLatency = 'none' | 'delay' | 'hang';

export interface DevToolsSettings {
  dataMode: DevDataMode;
  latency: DevLatency;
  delayMs: number;
  pathFilter: string;
  includeMutations: boolean;
}

export const DEV_TOOLS_DEFAULTS: DevToolsSettings = {
  dataMode: 'normal',
  latency: 'none',
  delayMs: 3000,
  pathFilter: '',
  includeMutations: false,
};

const KEY = 'peak.dev-tools';
export const DEV_TOOLS_EVENT = 'peak:dev-tools-change';

/** Paths that always hit the real API untouched. */
const BYPASS_PREFIXES = ['/auth', '/group-permission/me', '/me/consents', '/audit-log/purge'];

let cache: DevToolsSettings | null = null;

export function readDevTools(): DevToolsSettings {
  if (cache) return cache;
  if (typeof window === 'undefined') return DEV_TOOLS_DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    cache = { ...DEV_TOOLS_DEFAULTS, ...(raw ? (JSON.parse(raw) as Partial<DevToolsSettings>) : {}) };
  } catch {
    cache = DEV_TOOLS_DEFAULTS;
  }
  return cache;
}

export function writeDevTools(next: DevToolsSettings): void {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked — the switch still applies until reload
  }
  window.dispatchEvent(new Event(DEV_TOOLS_EVENT));
}

export function isDevToolsActive(s: DevToolsSettings = readDevTools()): boolean {
  return s.dataMode !== 'normal' || s.latency !== 'none';
}

/** Whether the switches apply to this request. */
export function devToolsApplies(path: string, method: string, s: DevToolsSettings = readDevTools()): boolean {
  if (!isDevToolsEnv(appConfig.env)) return false;
  if (!isDevToolsActive(s)) return false;
  const p = `/${path.replace(/^\//, '')}`;
  if (BYPASS_PREFIXES.some((prefix) => p.startsWith(prefix))) return false;
  if (method !== 'GET' && !s.includeMutations) return false;
  const filter = s.pathFilter.trim();
  return !filter || p.includes(filter);
}

/** Paging fields keep their value so pagers don't divide by zero. */
const KEEP_NUMBER_KEYS = new Set(['page', 'page_size', 'pageSize', 'limit', 'per_page', 'perPage']);

/** Same shape, no data: arrays → [], numbers → 0 (except paging), other values kept. */
export function emptyPayload(value: unknown, key = ''): unknown {
  if (Array.isArray(value)) return [];
  if (typeof value === 'number') return KEEP_NUMBER_KEYS.has(key) ? value : 0;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, emptyPayload(v, k)]));
  }
  return value;
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Envs where dev tools exist at all. uat and production never get them. */
export const DEV_TOOLS_ENVS = ['local', 'dev'];

export function isDevToolsEnv(env: string): boolean {
  return DEV_TOOLS_ENVS.includes(env);
}

/** Dev tools are open on local and dev builds only, for every role. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function canUseDevTools(env: string, _roleCode?: string | null): boolean {
  return isDevToolsEnv(env);
}
