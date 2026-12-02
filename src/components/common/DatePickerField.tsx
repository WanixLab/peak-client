'use client';

import * as React from 'react';
import { Box, Button, Collapse, Divider, InputAdornment, MenuItem, OutlinedInput, Popover, Select, Stack, Typography } from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarTodayOutlined';
import { Calendar } from 'react-date-range';
import 'react-date-range/dist/styles.css';
import 'react-date-range/dist/theme/default.css';
import type { SxProps, Theme } from '@mui/material/styles';
import { PICKER_PRIMARY, datePopoverPaperSx, pickerSx } from './datePickerStyles';

const MONTH_NAMES = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date(2000, month, 1)));
const pad2 = (value: number) => String(value).padStart(2, '0');
/** `yyyy-MM-dd` of a day, used in the day test id. */
const dayKey = (day: Date) => `${day.getFullYear()}-${pad2(day.getMonth() + 1)}-${pad2(day.getDate())}`;

/**
 * Same month / year navigator as react-date-range (same classes), plus test ids:
 * `<testId>-prev-month-button`, `<testId>-month-select`, `<testId>-year-select`, `<testId>-next-month-button`.
 */
function calendarNavigator(testId: string, minDate?: Date | null, maxDate?: Date | null) {
  const now = new Date();
  const lowerYear = (minDate ?? new Date(now.getFullYear() - 100, 0, 1)).getFullYear();
  const upperYear = (maxDate ?? new Date(now.getFullYear() + 20, 0, 1)).getFullYear();
  const years = Array.from({ length: upperYear - lowerYear + 1 }, (_, index) => upperYear - index);
  // eslint-disable-next-line react/display-name
  return (focusedDate: Date, changeShownDate: (value: number | string, mode: 'monthOffset' | 'setMonth' | 'setYear') => void) => (
    <div className="rdrMonthAndYearWrapper" onMouseUp={(event) => event.stopPropagation()}>
      <button type="button" className="rdrNextPrevButton rdrPprevButton" onClick={() => changeShownDate(-1, 'monthOffset')} data-testid={`${testId}-prev-month-button`}><i /></button>
      <span className="rdrMonthAndYearPickers">
        <span className="rdrMonthPicker">
          <select value={focusedDate.getMonth()} onChange={(event) => changeShownDate(event.target.value, 'setMonth')} data-testid={`${testId}-month-select`}>
            {MONTH_NAMES.map((name, month) => <option key={month} value={month}>{name}</option>)}
          </select>
        </span>
        <span />
        <span className="rdrYearPicker">
          <select value={focusedDate.getFullYear()} onChange={(event) => changeShownDate(event.target.value, 'setYear')} data-testid={`${testId}-year-select`}>
            {years.map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </span>
      </span>
      <button type="button" className="rdrNextPrevButton rdrNextButton" onClick={() => changeShownDate(1, 'monthOffset')} data-testid={`${testId}-next-month-button`}><i /></button>
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, i) => i);

const dateFmt = new Intl.DateTimeFormat('th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric' });

/** แสดงผลเป็น พ.ศ. เสมอ (ค่าที่เก็บยังเป็น Date ปกติ) */
function display(value: Date, withTime: boolean): string {
  const d = dateFmt.format(value);
  return withTime ? `${d} เวลา ${pad(value.getHours())}:${pad(value.getMinutes())} น.` : d;
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export interface DatePickerFieldProps {
  value: Date | null;
  onChange: (value: Date | null) => void;
  /** แสดงช่องเลือกเวลา (ชั่วโมง:นาที) ใต้ปฏิทิน */
  withTime?: boolean;
  /** ช่วงนาทีที่เลือกได้ (ค่าเริ่มต้น 5) */
  minutesStep?: number;
  minDate?: Date | null;
  maxDate?: Date | null;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  /**
   * กางปฏิทินใต้ช่องแทน popover — ใช้ในหน้าต่างยืนยัน (Radix dialog)
   * ที่ล็อกการคลิกนอกหน้าต่าง
   */
  inline?: boolean;
  /**
   * `data-testid` prefix for Playwright — the field gets `<testId>-input`,
   * the calendar `<testId>-calendar` (month / year `<testId>-month-select` / `<testId>-year-select`, days `<testId>-day-yyyy-MM-dd`), the time selects `<testId>-hour-select` / `<testId>-minute-select`, the panel buttons `<testId>-clear-button` / `<testId>-done-button`.
   */
  testId?: string;
}

/**
 * ช่องเลือกวัน / วันเวลา มาตรฐานของระบบ ใช้ปฏิทิน react-date-range
 * แบบเดียวกับตัวกรองช่วงวันที่ใน FilterBar (ไม่ใช้ MUI date picker)
 */
export default function DatePickerField({
  value,
  onChange,
  withTime = false,
  minutesStep = 5,
  minDate,
  maxDate,
  placeholder,
  disabled,
  error,
  size = 'medium',
  fullWidth = true,
  inline = false,
  testId,
}: DatePickerFieldProps) {
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const [draft, setDraft] = React.useState<Date | null>(value);
  const minutes = React.useMemo(
    () => Array.from({ length: Math.ceil(60 / minutesStep) }, (_, i) => i * minutesStep),
    [minutesStep],
  );

  const open = (el: HTMLElement) => {
    if (disabled) return;
    if (inline && anchor) {
      setAnchor(null);
      return;
    }
    setDraft(value);
    setAnchor(el);
  };
  const close = () => setAnchor(null);
  const commit = (next: Date | null) => {
    onChange(next);
    close();
  };

  const pickDay = (day: Date) => {
    if (!withTime) {
      commit(startOfDay(day));
      return;
    }
    const base = draft ?? minDate ?? new Date();
    const next = new Date(day);
    next.setHours(draft ? base.getHours() : 9, draft ? base.getMinutes() : 0, 0, 0);
    setDraft(next);
  };
  const setTime = (h: number, m: number) => {
    const next = new Date(draft ?? new Date());
    next.setHours(h, m, 0, 0);
    setDraft(next);
  };
  const minuteValue = draft ? draft.getMinutes() - (draft.getMinutes() % minutesStep) : 0;

  const panel = (
    <>
        <Box sx={pickerSx} data-testid={testId ? `${testId}-calendar` : undefined}>
          <Calendar
            date={draft ?? value ?? minDate ?? new Date()}
            onChange={pickDay}
            minDate={minDate ? startOfDay(minDate) : undefined}
            maxDate={maxDate ?? undefined}
            color={PICKER_PRIMARY}
            {...(testId ? {
              navigatorRenderer: calendarNavigator(testId, minDate ? startOfDay(minDate) : undefined, maxDate),
              dayContentRenderer: (day: Date) => <span data-testid={`${testId}-day-${dayKey(day)}`}>{day.getDate()}</span>,
            } : {})}
          />
        </Box>
        {withTime && (
          <>
            <Divider />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2, py: 1.5 }}>
              <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>เวลา</Typography>
              <Select
                size="small"
                value={draft ? draft.getHours() : ''}
                displayEmpty
                disabled={!draft}
                onChange={(e) => setTime(Number(e.target.value), minuteValue)}
                SelectDisplayProps={testId && !inline ? ({ 'data-testid': `${testId}-hour-select` } as React.HTMLAttributes<HTMLDivElement>) : undefined}
                inputProps={testId && inline ? { 'data-testid': `${testId}-hour-select` } : undefined}
                renderValue={(v) => (draft ? pad(Number(v)) : '--')}
                native={inline}
                MenuProps={{ sx: { zIndex: 2100 }, disableEnforceFocus: true, slotProps: { paper: { sx: { maxHeight: 280 } } } }}
                sx={{ minWidth: 76 }}
              >
                {HOURS.map((h) => (inline ? <option key={h} value={h}>{pad(h)}</option> : <MenuItem key={h} value={h}>{pad(h)}</MenuItem>))}
              </Select>
              <Typography variant="body2">:</Typography>
              <Select
                size="small"
                value={draft ? minuteValue : ''}
                displayEmpty
                disabled={!draft}
                onChange={(e) => setTime(draft ? draft.getHours() : 0, Number(e.target.value))}
                SelectDisplayProps={testId && !inline ? ({ 'data-testid': `${testId}-minute-select` } as React.HTMLAttributes<HTMLDivElement>) : undefined}
                inputProps={testId && inline ? { 'data-testid': `${testId}-minute-select` } : undefined}
                renderValue={(v) => (draft ? pad(Number(v)) : '--')}
                native={inline}
                MenuProps={{ sx: { zIndex: 2100 }, disableEnforceFocus: true, slotProps: { paper: { sx: { maxHeight: 280 } } } }}
                sx={{ minWidth: 76 }}
              >
                {minutes.map((m) => (inline ? <option key={m} value={m}>{pad(m)}</option> : <MenuItem key={m} value={m}>{pad(m)}</MenuItem>))}
              </Select>
              <Typography variant="body2" color="text.secondary">น.</Typography>
            </Stack>
          </>
        )}
        <Divider />
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', p: 1.5 }}>
          <Button size="small" color="inherit" data-testid={testId ? `${testId}-clear-button` : undefined} onClick={() => commit(null)} disabled={!value && !draft} sx={{ color: 'text.secondary' }}>
            Clear
          </Button>
          {withTime && (
            <Button size="small" variant="contained" data-testid={testId ? `${testId}-done-button` : undefined} disabled={!draft} onClick={() => commit(draft)}>
              Done
            </Button>
          )}
        </Stack>
    </>
  );

  return (
    <>
      <OutlinedInput
        readOnly
        size={size}
        fullWidth={fullWidth}
        disabled={disabled}
        error={error}
        value={value ? display(value, withTime) : ''}
        inputProps={testId ? { 'data-testid': `${testId}-input` } : undefined}
        placeholder={placeholder ?? (withTime ? 'เลือกวันและเวลา' : 'เลือกวันที่')}
        onClick={(e) => open(e.currentTarget)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
            e.preventDefault();
            open(e.currentTarget);
          }
        }}
        endAdornment={
          <InputAdornment position="end">
            <CalendarTodayIcon fontSize="small" sx={{ color: disabled ? 'text.disabled' : 'text.secondary' }} />
          </InputAdornment>
        }
        sx={{ cursor: disabled ? 'default' : 'pointer', '& input': { cursor: disabled ? 'default' : 'pointer' } }}
      />
      {inline ? (
        <Collapse in={Boolean(anchor)} unmountOnExit>
          <Box sx={[datePopoverPaperSx, { mt: 1, display: 'inline-block', maxWidth: '100%' }] as SxProps<Theme>}>
            {panel}
          </Box>
        </Collapse>
      ) : (
        <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={close}
        sx={{ zIndex: 2000 }}
        disableEnforceFocus
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: datePopoverPaperSx } }}
      >
          {panel}
        </Popover>
      )}
    </>
  );
}
