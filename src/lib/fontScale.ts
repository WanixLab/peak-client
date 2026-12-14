import { appConfig, themeConfig } from '@/config';
import { isDevToolsEnv } from './devTools';

/**
 * One multiplier for every font size in the app, held in the CSS variable
 * `--app-font-scale` on <html>.
 *
 * - Default for everyone: `typography.fontScale` in `theme.config.json`.
 * - Override for THIS browser only: the slider at /settings/dev-tools (local and dev builds).
 *
 * `ThemeRegistry` rewrites each px/rem `font-size` emitted by MUI/emotion to use
 * the variable, so sizes written directly in `sx` follow it too.
 */
export const FONT_SCALE_VAR = '--app-font-scale';
export const FONT_SCALE_MIN = 0.85;
export const FONT_SCALE_MAX = 1.3;
export const FONT_SCALE_STEP = 0.05;
export const DEFAULT_FONT_SCALE = themeConfig.typography.fontScale;

// Shares the dev-tools prefix so "clear app storage" on that page keeps it.
const KEY = 'peak.dev-tools.font-scale';
const EVENT = 'peak:font-scale-change';

/**
 * A fixed px size that has to hold text (button, row, icon tile): grows with the font
 * scale, never shrinks below its design size.
 */
export const uiPx = (px: number) => `calc(${px}px * max(1, var(${FONT_SCALE_VAR}, 1)))`;

/**
 * Same idea at half the rate, for widths that compete with the content: theme spacing
 * (paddings and gaps) and the sidebar. Tables and cards keep most of their room.
 */
export const spacePx = (px: number) => `calc(${px}px * max(1, (1 + var(${FONT_SCALE_VAR}, 1)) / 2))`;

let cache: number | null = null;

export function readFontScale(): number {
  if (cache !== null) return cache;
  if (typeof window === 'undefined' || !isDevToolsEnv(appConfig.env)) return DEFAULT_FONT_SCALE;
  try {
    const stored = Number(localStorage.getItem(KEY));
    cache = stored >= FONT_SCALE_MIN && stored <= FONT_SCALE_MAX ? stored : DEFAULT_FONT_SCALE;
  } catch {
    cache = DEFAULT_FONT_SCALE;
  }
  return cache;
}

/** Applies the scale immediately and remembers it; `null` goes back to the default. */
export function writeFontScale(next: number | null): void {
  cache = next ?? DEFAULT_FONT_SCALE;
  try {
    if (next === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(next));
  } catch {
    // storage blocked: the scale still applies until reload
  }
  document.documentElement.style.setProperty(FONT_SCALE_VAR, String(cache));
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeFontScale(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** Inline script for the root layout: applies the stored scale before first paint. */
export const fontScaleInitScript = isDevToolsEnv(appConfig.env)
  ? `try{var s=Number(localStorage.getItem('${KEY}'));if(s>=${FONT_SCALE_MIN}&&s<=${FONT_SCALE_MAX})document.documentElement.style.setProperty('${FONT_SCALE_VAR}',s)}catch(e){}`
  : null;

/**
 * Makes plain px/rem `font-size` declarations follow the scale. Relative (em, %)
 * and computed values are left alone: they already follow their parent or container.
 */
export function scaleFontSizes(css: string): string {
  const scaled = (size: string) => `calc(${size} * var(${FONT_SCALE_VAR}, 1))`;
  return css
    .replace(
      /(^|[;{\s])font-size:\s*(\d*\.?\d+(?:px|rem))(?=\s*(?:!important\s*)?(?:[;}]|$))/g,
      (_, before: string, size: string) => `${before}font-size:${scaled(size)}`,
    )
    // MUI's `font` shorthand variables ("--mui-font-body2:400 0.875rem/1.5 …"), used by DataGrid text.
    .replace(
      /(--[\w-]*font-[\w-]+:\s*(?:[\w-]+\s+)*)(\d*\.?\d+(?:px|rem))(?=\/)/g,
      (_, before: string, size: string) => `${before}${scaled(size)}`,
    );
}
