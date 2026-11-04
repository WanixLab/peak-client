import type { SxProps, Theme } from '@mui/material/styles';

/** Brand primary — used to tint the react-date-range selection. */
export const PICKER_PRIMARY = '#6D28D9';

/**
 * Re-skins react-date-range to the app theme: transparent surfaces that inherit
 * the popover's paper, text/borders bound to the MUI CSS variables (so it flips
 * with light/dark), and the noisy built-in date display / numeric inputs hidden.
 */
export const pickerSx: SxProps<Theme> = {
  '& .rdrCalendarWrapper, & .rdrDateRangePickerWrapper, & .rdrDateDisplayWrapper, & .rdrMonthAndYearWrapper, & .rdrMonths, & .rdrMonth, & .rdrWeekDays, & .rdrDays, & .rdrDefinedRangesWrapper':
    { background: 'transparent', color: 'var(--mui-palette-text-primary)' },
  '& .rdrCalendarWrapper': { fontFamily: 'inherit' },
  '& .rdrInputRanges': { display: 'none' },
  '& .rdrMonthName, & .rdrWeekDay': { color: 'var(--mui-palette-text-secondary)' },
  '& .rdrMonthPicker select, & .rdrYearPicker select': {
    color: 'var(--mui-palette-text-primary)',
  },
  '& .rdrMonthAndYearPickers select:hover': {
    background: 'var(--mui-palette-action-hover)',
  },
  '& .rdrDayNumber span': { color: 'var(--mui-palette-text-primary)' },
  '& .rdrDayPassive .rdrDayNumber span, & .rdrDayDisabled .rdrDayNumber span': {
    color: 'var(--mui-palette-text-disabled)',
  },
  '& .rdrDayDisabled': { background: 'transparent' },
  '& .rdrDayToday .rdrDayNumber span:after': { background: PICKER_PRIMARY },
  '& .rdrNextPrevButton': {
    background: 'var(--mui-palette-action-hover)',
    '&:hover': { background: 'var(--mui-palette-action-selected)' },
  },
  '& .rdrPprevButton i': { borderColor: 'transparent var(--mui-palette-text-secondary) transparent transparent' },
  '& .rdrNextButton i': { borderColor: 'transparent transparent transparent var(--mui-palette-text-secondary)' },
  '& .rdrDefinedRangesWrapper': { borderColor: 'var(--mui-palette-divider)' },
  '& .rdrStaticRange': {
    background: 'transparent',
    borderColor: 'var(--mui-palette-divider)',
    '&:hover .rdrStaticRangeLabel, &:focus .rdrStaticRangeLabel': {
      background: 'var(--mui-palette-action-hover)',
    },
  },
  '& .rdrStaticRangeLabel': { color: 'var(--mui-palette-text-primary)' },
};

/** Rounded, themed shell shared by every date popover. */
export const datePopoverPaperSx: SxProps<Theme> = {
  mt: 1,
  borderRadius: 1.25,
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 12px 32px -8px rgba(15, 23, 42, 0.24)',
  backgroundImage: 'none',
  overflow: 'hidden',
};
