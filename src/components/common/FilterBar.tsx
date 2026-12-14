'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Divider,
  ListItemText,
  MenuItem,
  Popover,
  Stack,
  TextField,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import DateRangeIcon from '@mui/icons-material/DateRange';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { Calendar, DateRangePicker, createStaticRanges } from 'react-date-range';
import type { RangeKeyDict } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import SearchField from './SearchField';
import { softCard } from '@/theme/surfaces';
import { PICKER_PRIMARY as PRIMARY, datePopoverPaperSx, pickerSx } from './datePickerStyles';
import { uiPx } from '@/lib/fontScale';

/** ISO `yyyy-mm-dd` ⇄ `Date` helpers so callers keep a plain-string API. */
const parseIso = (iso: string): Date | null => {
  if (!iso) return null;
  const d = parseISO(iso);
  return isValid(d) ? d : null;
};
const toIso = (d: Date | null | undefined): string => (d && isValid(d) ? format(d, 'yyyy-MM-dd') : '');

/** Preset ranges shown down the side of the range calendar. */
const rangeShortcuts = createStaticRanges([
  {
    label: 'This Week',
    range: () => ({ startDate: startOfWeek(new Date()), endDate: endOfWeek(new Date()) }),
  },
  {
    label: 'Last Week',
    range: () => {
      const p = addDays(new Date(), -7);
      return { startDate: startOfWeek(p), endDate: endOfWeek(p) };
    },
  },
  {
    label: 'Last 7 Days',
    range: () => ({ startDate: addDays(new Date(), -6), endDate: new Date() }),
  },
  {
    label: 'Current Month',
    range: () => ({ startDate: startOfMonth(new Date()), endDate: endOfMonth(new Date()) }),
  },
  {
    label: 'Next Month',
    range: () => {
      const s = addDays(endOfMonth(new Date()), 1);
      return { startDate: s, endDate: endOfMonth(s) };
    },
  },
]);

export interface FilterOption {
  value: string;
  label: string;
}

/** Fields shared by every filter kind. */
interface BaseFilter {
  /** Stable key (used for React keys). */
  key: string;
  label: string;
  /** Control width; sensible per-kind default when omitted. */
  minWidth?: number;
}

/** A single-choice dropdown — the default when `type` is omitted. */
export interface SelectFilter extends BaseFilter {
  type?: 'select';
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
}

/** A multi-choice dropdown with checkboxes; value is the list of picked values. */
export interface MultiSelectFilter extends BaseFilter {
  type: 'multiselect';
  value: string[];
  onChange: (value: string[]) => void;
  options: FilterOption[];
}

/** A single date, held as an ISO `yyyy-mm-dd` string (empty = unset). */
export interface DateFilter extends BaseFilter {
  type: 'date';
  value: string;
  onChange: (value: string) => void;
}

/** A from/to date range, each side an ISO `yyyy-mm-dd` string (empty = open). */
export interface DateRangeValue {
  from: string;
  to: string;
}
export interface DateRangeFilter extends BaseFilter {
  type: 'daterange';
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}

export type FilterSpec =
  | SelectFilter
  | MultiSelectFilter
  | DateFilter
  | DateRangeFilter;

export interface FilterBarProps {
  /** Filters, rendered after the search box (any mix of kinds). */
  filters?: FilterSpec[];
  /** Search box config. Omit to hide the search field. */
  search?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    /** Search box width on md+. Defaults to 320. */
    minWidth?: number;
  };
  /**
   * When provided, a "Reset" button appears (enabled only when `active`) and
   * calls this to clear every filter. Pair with `active` to control its state.
   */
  onReset?: () => void;
  /** Whether any filter is currently narrowing results — drives the Reset button. */
  active?: boolean;
  /** Extra controls pinned to the far right (e.g. a view toggle). */
  actions?: ReactNode;
  /** Render bare (no wrapping Card), e.g. inside an existing toolbar. */
  disableCard?: boolean;
  /** Horizontal alignment of the toolbar controls on md+ screens. */
  align?: 'left' | 'right';
  /**
   * `data-testid` prefix for Playwright. Controls get `<testId>-search-input`,
   * `<testId>-search-clear-button`, `<testId>-filter-<key>-select` (date
   * filters: `-button`) and `<testId>-reset-button`.
   */
  testId?: string;
}

/**
 * A soft, filled field look shared by the search box and every control so the
 * whole toolbar reads as one cohesive strip: no hard outline at rest, a gentle
 * tint on hover, and a crisp primary ring only on focus.
 */
const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: 1.25,
    backgroundColor: 'var(--mui-palette-action-hover)',
    transition: 'background-color .15s ease, box-shadow .15s ease',
    '& fieldset': { borderColor: 'transparent' },
    '&:hover': { backgroundColor: 'var(--mui-palette-action-selected)' },
    '&:hover fieldset': { borderColor: 'transparent' },
    '&.Mui-focused': { backgroundColor: 'transparent' },
    '&.Mui-focused fieldset': { borderColor: 'primary.main', borderWidth: 2 },
  },
  '& .MuiInputLabel-root.Mui-focused': { color: 'primary.main' },
} as const;

/** Height shared by every control in the strip. */
const FIELD_HEIGHT = uiPx(48);

/** Selects keep their label inside the field, above the value, so the two never collide. */
const labelledFieldSx = {
  ...fieldSx,
  '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], height: FIELD_HEIGHT },
  '& .MuiInputLabel-shrink': { transform: 'translate(14px, 5px) scale(0.75)', lineHeight: 1.3 },
  '& .MuiSelect-select.MuiSelect-select': { pt: uiPx(19), pb: uiPx(4), minHeight: 0, lineHeight: 1.45 },
  '& .MuiOutlinedInput-notchedOutline': { top: 0 },
  '& .MuiOutlinedInput-notchedOutline legend': { display: 'none' },
} as const;

/** A `Button` styled to sit in the strip exactly like the filled fields above. */
const fieldButtonSx: SxProps<Theme> = {
  height: FIELD_HEIGHT,
  borderRadius: 1.25,
  px: 1.5,
  justifyContent: 'flex-start',
  textTransform: 'none',
  fontWeight: 500,
  color: 'text.primary',
  backgroundColor: 'var(--mui-palette-action-hover)',
  border: '1px solid transparent',
  '&:hover': { backgroundColor: 'var(--mui-palette-action-selected)' },
};

/** The elevated, rounded menu shell shared by every dropdown. */
const menuPaperBase = {
  mt: 0.75,
  borderRadius: 1.5,
  minWidth: 200,
  maxHeight: 360,
  border: '1px solid',
  borderColor: 'divider',
  boxShadow: '0 8px 24px -12px rgba(15, 23, 42, 0.18)',
  backgroundImage: 'none',
  '& .MuiList-root': { py: 0.5 },
  '& .MuiMenuItem-root': {
    mx: 0.5,
    my: 0.125,
    px: 1.25,
    gap: 1,
    borderRadius: 1,
    fontSize: 14,
    fontWeight: 400,
    minHeight: uiPx(36),
    color: 'text.primary',
    transition: 'background-color .12s ease, color .12s ease',
    '&:hover': { backgroundColor: 'var(--mui-palette-action-hover)' },
  },
} as const;

/** Single-select menu: the chosen row gets a soft primary tint and a check mark. */
const menuProps = {
  slotProps: {
    paper: {
      sx: {
        ...menuPaperBase,
        '& .MuiMenuItem-root .filter-check': { ml: 'auto', fontSize: 18, visibility: 'hidden' },
        '& .MuiMenuItem-root.Mui-selected': {
          backgroundColor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.08)',
          color: 'primary.main',
          fontWeight: 600,
          '& .filter-check': { visibility: 'visible' },
          '&:hover, &.Mui-focusVisible': { backgroundColor: 'rgba(var(--mui-palette-primary-mainChannel) / 0.14)' },
        },
      },
    },
  },
} as const;

/** Multi-select menu: checkboxes carry the state, so rows stay neutral. */
const menuPropsMulti = {
  slotProps: {
    paper: {
      sx: {
        ...menuPaperBase,
        '& .MuiMenuItem-root': { ...menuPaperBase['& .MuiMenuItem-root'], pl: 0.5 },
        '& .MuiMenuItem-root.Mui-selected': {
          backgroundColor: 'var(--mui-palette-action-hover)',
          '&:hover': { backgroundColor: 'var(--mui-palette-action-selected)' },
        },
      },
    },
  },
} as const;

function SelectFilterField({ f, testId }: { f: SelectFilter; testId?: string }) {
  const tid = testId ? `${testId}-filter-${f.key}-select` : undefined;
  return (
    <TextField
      select
      size="small"
      label={f.label}
      value={f.value}
      onChange={(e) => f.onChange(e.target.value)}
      sx={{ ...labelledFieldSx, minWidth: uiPx(f.minWidth ?? 160), width: { xs: '100%', sm: 'calc(50% - 0.75 * var(--mui-spacing))', md: 'auto' } }}
      slotProps={{ select: { MenuProps: menuProps, renderValue: (v) => f.options.find((o) => o.value === v)?.label ?? String(v ?? ''), SelectDisplayProps: tid ? ({ 'data-testid': tid } as React.HTMLAttributes<HTMLDivElement>) : undefined } }}
    >
      {f.options.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.label}</Box>
          <CheckIcon className="filter-check" />
        </MenuItem>
      ))}
    </TextField>
  );
}

function MultiSelectFilterField({ f, testId }: { f: MultiSelectFilter; testId?: string }) {
  const tid = testId ? `${testId}-filter-${f.key}-select` : undefined;
  const labelFor = (v: string) => f.options.find((o) => o.value === v)?.label ?? v;
  return (
    <TextField
      select
      size="small"
      label={f.label}
      value={f.value}
      onChange={(e) => {
        const v = e.target.value as unknown as string[];
        f.onChange(typeof v === 'string' ? (v as string).split(',') : v);
      }}
      sx={{ ...labelledFieldSx, minWidth: uiPx(f.minWidth ?? 180), width: { xs: '100%', sm: 'calc(50% - 0.75 * var(--mui-spacing))', md: 'auto' } }}
      slotProps={{
        select: {
          multiple: true,
          displayEmpty: true,
          SelectDisplayProps: tid ? ({ 'data-testid': tid } as React.HTMLAttributes<HTMLDivElement>) : undefined,
          MenuProps: menuPropsMulti,
          renderValue: (selected) => {
            const arr = (selected as string[]) ?? [];
            if (arr.length === 0)
              return <Box component="span" sx={{ color: 'text.secondary' }}>All</Box>;
            if (arr.length === 1) return labelFor(arr[0]);
            return `${arr.length} selected`;
          },
        },
        inputLabel: { shrink: true },
      }}
    >
      {f.options.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          <Checkbox size="small" checked={f.value.includes(o.value)} sx={{ mr: 1, p: 0.5 }} />
          <ListItemText primary={o.label} slotProps={{ primary: { sx: { fontSize: 14 } } }} />
        </MenuItem>
      ))}
    </TextField>
  );
}

function DateFilterField({ f, testId }: { f: DateFilter; testId?: string }) {
  const tid = testId ? `${testId}-filter-${f.key}-button` : undefined;
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const selected = parseIso(f.value);
  const summary = f.value || f.label;

  return (
    <>
      <Button
        data-testid={tid}
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={<CalendarTodayIcon fontSize="small" />}
        sx={{
          ...fieldButtonSx,
          minWidth: f.minWidth ?? 170,
          width: { xs: '100%', sm: 'calc(50% - 0.75 * var(--mui-spacing))', md: 'auto' },
          color: f.value ? 'text.primary' : 'text.secondary',
        }}
      >
        {summary}
      </Button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: datePopoverPaperSx } }}
      >
        <Box sx={pickerSx}>
          <Calendar
            date={selected ?? new Date()}
            onChange={(d: Date) => {
              f.onChange(toIso(d));
              setAnchor(null);
            }}
            color={PRIMARY}
          />
        </Box>
        <Divider />
        <Stack direction="row" sx={{ justifyContent: 'flex-end', p: 1.5 }}>
          <Button
            size="small"
            color="inherit"
            onClick={() => {
              f.onChange('');
              setAnchor(null);
            }}
            disabled={!f.value}
            sx={{ color: 'text.secondary' }}
          >
            Clear
          </Button>
        </Stack>
      </Popover>
    </>
  );
}

function DateRangeFilterField({ f, testId }: { f: DateRangeFilter; testId?: string }) {
  const tid = testId ? `${testId}-filter-${f.key}-button` : undefined;
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const { from, to } = f.value;
  const hasValue = Boolean(from || to);
  const summary = hasValue ? `${from || '…'} → ${to || '…'}` : f.label;
  const start = parseIso(from);
  const end = parseIso(to);
  const ranges = [
    { startDate: start ?? new Date(), endDate: end ?? start ?? new Date(), key: 'selection' },
  ];

  return (
    <>
      <Button
        data-testid={tid}
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={<DateRangeIcon fontSize="small" />}
        sx={{
          ...fieldButtonSx,
          minWidth: f.minWidth ?? 200,
          width: { xs: '100%', sm: 'calc(50% - 0.75 * var(--mui-spacing))', md: 'auto' },
          color: hasValue ? 'text.primary' : 'text.secondary',
        }}
      >
        {summary}
      </Button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: datePopoverPaperSx } }}
      >
        <Box sx={pickerSx}>
          <DateRangePicker
            ranges={ranges}
            onChange={(item: RangeKeyDict) => {
              const sel = item.selection;
              f.onChange({ from: toIso(sel.startDate), to: toIso(sel.endDate) });
            }}
            months={1}
            direction="horizontal"
            showDateDisplay={false}
            staticRanges={rangeShortcuts}
            inputRanges={[]}
            rangeColors={[PRIMARY]}
            color={PRIMARY}
          />
        </Box>
        <Divider />
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', p: 1.5 }}>
          <Button
            size="small"
            color="inherit"
            onClick={() => f.onChange({ from: '', to: '' })}
            disabled={!hasValue}
            sx={{ color: 'text.secondary' }}
          >
            Clear
          </Button>
          <Button size="small" variant="contained" onClick={() => setAnchor(null)}>
            Done
          </Button>
        </Stack>
      </Popover>
    </>
  );
}

/** Dispatches a single filter spec to the field that renders its kind. */
function FilterField({ f, testId }: { f: FilterSpec; testId?: string }) {
  switch (f.type) {
    case 'multiselect':
      return <MultiSelectFilterField f={f} testId={testId} />;
    case 'date':
      return <DateFilterField f={f} testId={testId} />;
    case 'daterange':
      return <DateRangeFilterField f={f} testId={testId} />;
    default:
      return <SelectFilterField f={f} testId={testId} />;
  }
}

/**
 * The shared filter/search toolbar for list screens. Pass a declarative list of
 * `filters` (single-select, multi-select, date or date-range) plus an optional
 * `search` config and it lays them out in the app's standard card toolbar — the
 * search box pinned left, the filters flowing after it and wrapping as needed,
 * and an optional Reset button. Everything stays controlled by the caller, so
 * the component holds no state of its own and drops into any page in a few lines
 * instead of the usual hand-rolled `TextField` row.
 */
export default function FilterBar({
  filters = [],
  search,
  onReset,
  active = false,
  actions,
  disableCard = false,
  align = 'left',
  testId,
}: FilterBarProps) {
  const inner = (
    <Box
      data-filter-bar
      sx={{
        display: 'flex',
        minWidth: 0,
        flexDirection: align === 'right' ? { xs: 'column', lg: 'row' } : { xs: 'column', sm: 'row' },
        flexWrap: { sm: 'wrap' },
        alignItems: align === 'right' ? { lg: 'center' } : { sm: 'center' },
        justifyContent: { md: align === 'right' ? 'flex-end' : 'flex-start' },
        gap: 1.5,
      }}
    >
      <Box sx={align === 'right' ? {
        display: 'flex',
        flex: 1,
        minWidth: 0,
        flexDirection: { xs: 'column', sm: 'row' },
        flexWrap: 'wrap',
        alignItems: { sm: 'center' },
        justifyContent: 'flex-end',
        gap: 1.5,
      } : { display: 'contents' }}>
        {search && (
          <SearchField
            value={search.value}
            onChange={search.onChange}
            placeholder={search.placeholder}
            testId={testId ? `${testId}-search` : undefined}
            sx={{ ...fieldSx, '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], height: FIELD_HEIGHT }, width: { xs: '100%', md: search.minWidth ?? 320 }, flexShrink: 0 }}
          />
        )}

        {filters.map((f) => (
          <FilterField key={f.key} f={f} testId={testId} />
        ))}

        {(onReset || actions) && (
          <Stack direction="row" spacing={1} sx={{ ml: { sm: 'auto' }, alignItems: 'center', justifyContent: 'flex-end', flexShrink: 0 }}>
          {onReset && (
            <Button
              size="small"
              color="inherit"
              startIcon={<RestartAltIcon sx={{ fontSize: '18px !important' }} />}
              data-testid={testId ? `${testId}-reset-button` : undefined}
              onClick={onReset}
              disabled={!active}
              sx={{
                alignSelf: 'center',
                flexShrink: 0,
                height: uiPx(40),
                borderRadius: 1.25,
                px: 1.5,
                fontWeight: 500,
                color: 'text.secondary',
                '&:hover': { color: 'text.primary', backgroundColor: 'var(--mui-palette-action-hover)' },
                '&.Mui-disabled': { color: 'text.disabled' },
              }}
            >
              ล้างตัวกรอง
            </Button>
          )}
            {actions}
          </Stack>
        )}
      </Box>
    </Box>
  );

  if (disableCard) return inner;

  return (
    <Card sx={softCard}>
      <CardContent>{inner}</CardContent>
    </Card>
  );
}
