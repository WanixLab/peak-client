'use client';

import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded';
import { uiPx } from '@/lib/fontScale';

export type ViewMode = 'card' | 'list';

/** Segmented icon toggle (one box) between card and list layouts, sized for FilterBar `actions`. */
export default function ViewModeToggle({
  value,
  onChange,
  testId,
}: {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
  /** `data-testid` prefix for Playwright: buttons get `<testId>-card-button` / `<testId>-list-button`. */
  testId?: string;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={value}
      onChange={(_, next: ViewMode | null) => next && onChange(next)}
      aria-label="รูปแบบการแสดงผล"
      sx={{
        p: 0.5,
        gap: 0.5,
        height: uiPx(40),
        borderRadius: 1.25,
        bgcolor: 'var(--mui-palette-action-hover)',
        // Target `grouped` too: its first/last-child rules would otherwise square the corners on hover.
        '& .MuiToggleButton-root, & .MuiToggleButtonGroup-grouped, & .MuiToggleButtonGroup-grouped:not(:first-of-type), & .MuiToggleButtonGroup-grouped:not(:last-of-type)':
          {
            border: 0,
            m: 0,
            borderRadius: 1,
          },
        '& .MuiToggleButton-root': {
          width: uiPx(36),
          p: 0,
          color: 'text.secondary',
          transition: 'color .15s ease, background-color .15s ease, box-shadow .15s ease',
          '&:hover': { bgcolor: 'transparent', color: 'text.primary' },
          '&.Mui-selected, &.Mui-selected:hover': {
            color: 'primary.main',
            bgcolor: 'background.paper',
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.12)',
          },
        },
      }}
    >
      <Tooltip title="แสดงแบบการ์ด">
        <ToggleButton value="card" aria-label="แสดงแบบการ์ด" data-testid={testId ? `${testId}-card-button` : undefined}>
          <GridViewRoundedIcon sx={{ fontSize: 18 }} />
        </ToggleButton>
      </Tooltip>
      <Tooltip title="แสดงแบบรายการ">
        <ToggleButton value="list" aria-label="แสดงแบบรายการ" data-testid={testId ? `${testId}-list-button` : undefined}>
          <ViewListRoundedIcon sx={{ fontSize: 18 }} />
        </ToggleButton>
      </Tooltip>
    </ToggleButtonGroup>
  );
}
