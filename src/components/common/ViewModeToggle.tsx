'use client';

import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import ViewListRoundedIcon from '@mui/icons-material/ViewListRounded';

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
      sx={(theme) => ({
        p: 0.5,
        gap: 0.5,
        borderRadius: 1.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        // Target `grouped` too: its first/last-child rules would otherwise square the corners on hover.
        '& .MuiToggleButton-root, & .MuiToggleButtonGroup-grouped, & .MuiToggleButtonGroup-grouped:not(:first-of-type), & .MuiToggleButtonGroup-grouped:not(:last-of-type)':
          {
            border: 0,
            m: 0,
            borderRadius: 1.25,
          },
        '& .MuiToggleButton-root': {
          px: 1,
          py: 0.5,
          color: 'text.secondary',
          '&:hover': { bgcolor: 'action.hover' },
          '&.Mui-selected, &.Mui-selected:hover': {
            color: 'primary.main',
            bgcolor: alpha(theme.palette.primary.main, 0.12),
          },
        },
      })}
    >
      <Tooltip title="แสดงแบบการ์ด">
        <ToggleButton value="card" aria-label="แสดงแบบการ์ด" data-testid={testId ? `${testId}-card-button` : undefined}>
          <GridViewRoundedIcon fontSize="small" />
        </ToggleButton>
      </Tooltip>
      <Tooltip title="แสดงแบบรายการ">
        <ToggleButton value="list" aria-label="แสดงแบบรายการ" data-testid={testId ? `${testId}-list-button` : undefined}>
          <ViewListRoundedIcon fontSize="small" />
        </ToggleButton>
      </Tooltip>
    </ToggleButtonGroup>
  );
}
