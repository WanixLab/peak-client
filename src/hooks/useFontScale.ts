import * as React from 'react';
import { DEFAULT_FONT_SCALE, readFontScale, subscribeFontScale } from '@/lib/fontScale';

/** Current app-wide font multiplier. Only needed where CSS can't apply it (charts, controls). */
export function useFontScale(): number {
  return React.useSyncExternalStore(subscribeFontScale, readFontScale, () => DEFAULT_FONT_SCALE);
}

/** Same growth as `uiPx`, as a number, for APIs that only take numbers (DataGrid sizes). */
export function useUiScale(): number {
  return Math.max(1, useFontScale());
}

interface SizedColumn {
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  flex?: number;
}

/**
 * DataGrid columns with their fixed px widths grown for the font scale. Cells have some slack, so
 * widths grow at 60% of it; flex columns keep their minimum because they can give way. That keeps
 * sideways scrolling to a minimum on laptops.
 */
export function scaleColumns<C extends SizedColumn>(columns: readonly C[], scale: number): readonly C[] {
  if (scale === 1) return columns;
  const factor = 1 + (scale - 1) * 0.6;
  const grow = (value?: number) => (value === undefined ? undefined : Math.round(value * factor));
  return columns.map((column) => (column.flex ? column : {
    ...column,
    ...(column.width !== undefined && { width: grow(column.width) }),
    ...(column.minWidth !== undefined && { minWidth: grow(column.minWidth) }),
    ...(column.maxWidth !== undefined && { maxWidth: grow(column.maxWidth) }),
  }));
}
