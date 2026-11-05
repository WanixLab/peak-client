'use client';

import * as React from 'react';
import { Box } from '@mui/material';

/**
 * Tab panels that all stay mounted, so switching tabs shows each panel's data
 * at once (no refetch, no re-mounted grids or charts).
 *
 * The hidden panels are *not* `display: none`: that collapses their width to
 * 0, so a DataGrid or ApexCharts inside would re-measure and redraw (with its
 * animation) when shown again — which looks like loading. Instead every panel
 * sits in the same grid cell; the inactive ones keep the full width but take
 * no height, are invisible and `inert` (no focus, clicks or screen reader).
 */
export default function KeepMountedTabPanels<T extends string>({
  value,
  panels,
  testIdPrefix,
}: {
  value: T;
  panels: { value: T; content: React.ReactNode }[];
  /** `data-testid` of each panel: `<prefix>-<value>-panel`. */
  testIdPrefix?: string;
}) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)' }}>
      {panels.map((panel) => {
        const active = panel.value === value;
        return (
          <Box
            key={panel.value}
            role="tabpanel"
            aria-hidden={!active}
            inert={!active}
            data-testid={testIdPrefix ? `${testIdPrefix}-${panel.value}-panel` : undefined}
            sx={{
              gridArea: '1 / 1',
              minWidth: 0,
              ...(active ? {} : { visibility: 'hidden', height: 0, overflow: 'hidden', pointerEvents: 'none' }),
            }}
          >
            {panel.content}
          </Box>
        );
      })}
    </Box>
  );
}
