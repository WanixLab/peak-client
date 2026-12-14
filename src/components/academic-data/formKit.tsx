'use client';

import type { SvgIconComponent } from '@mui/icons-material';
import * as React from 'react';
import { usePathname } from 'next/navigation';
import PageHeader from '@/components/common/PageHeader';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import DatePickerField from '@/components/common/DatePickerField';
import { confirmLeave } from '@/utils/confirmLeave';
import { Card } from '@mui/material';
import {
  Avatar,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  FormLabel,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, type Breakpoint } from '@mui/material/styles';
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import FormActionBar from '@/components/common/FormActionBar';
import SectionHeader from '@/components/common/SectionHeader';
import { uiPx } from '@/lib/fontScale';

// --- Shared field styles -----------------------------------------------------

/** Label sits above the input; the required `*` is painted red. */
export const labelSx = {
  mb: 0.75,
  color: 'text.primary',
  '&.Mui-focused': { color: 'text.primary' },
  '& .MuiFormLabel-asterisk': { color: 'error.main' },
} as const;

/** Reserve helper-text space so the layout doesn't jump when errors appear. */
export const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

/** Muted "(ไม่บังคับ)" suffix rendered next to an optional field's label. */
function OptionalTag() {
  return (
    <Box component="span" sx={{ ml: 0.75, color: 'text.disabled', fontWeight: 400 }}>
      (ไม่บังคับ)
    </Box>
  );
}

// --- Playwright test ids -----------------------------------------------------

/**
 * `data-testid` prefix of the form being rendered (e.g. `course-form`).
 * `FormDialogShell` provides it from its `testId`; fields below read it and
 * name themselves `<prefix>-<field-name>-input` / `-select`, so a form gets
 * stable ids without wiring each field by hand.
 */
const FormTestIdContext = React.createContext<string | undefined>(undefined);

/** Provide a form test-id prefix to fields outside `FormDialogShell`. */
export const FormTestIdProvider = FormTestIdContext.Provider;

/** `course_code` / `departmentId` / `members.0.userId` → `course-code` / `department-id` / `members-0-user-id`. */
export const toTestIdPart = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[._\s]+/g, '-')
    .toLowerCase();

/**
 * Build a test id under the current form prefix: `useFormTestId()('save-button')`
 * → `course-form-save-button`. Returns `undefined` when no prefix is set.
 */
export function useFormTestId() {
  const prefix = React.useContext(FormTestIdContext);
  return React.useCallback(
    (suffix: string) => (prefix ? `${prefix}-${suffix}` : undefined),
    [prefix],
  );
}

/**
 * Put a `data-testid` on an Autocomplete's `<input>` (so Playwright can
 * `fill` it): `<TextField {...withInputTestId(params, id)} />`.
 */
export function withInputTestId<P extends { slotProps: { htmlInput: object } }>(params: P, testId?: string): P {
  if (!testId) return params;
  return { ...params, slotProps: { ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'data-testid': testId } } };
}

// --- Discard confirmation ----------------------------------------------------

/**
 * Ask before abandoning a dialog. Returns `true` when the user chose to leave
 * (so the caller should close). A stronger warning shows when there are edits.
 */
export async function confirmDiscard(isDirty: boolean): Promise<boolean> {
  return alert.confirm(
    isDirty ? 'ออกจากหน้าต่างนี้โดยไม่บันทึก?' : 'ออกจากหน้าต่างนี้?',
    isDirty ? 'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป' : 'ต้องการปิดหน้าต่างนี้ใช่หรือไม่',
    {
      icon: 'warning',
      confirmText: isDirty ? 'ออกโดยไม่บันทึก' : 'ออกจากหน้าต่างนี้',
      cancelText: 'อยู่หน้านี้ต่อ',
      dismissible: false,
    },
  );
}

// --- react-hook-form fields --------------------------------------------------

interface FieldBaseProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: React.ReactNode;
  helperText?: React.ReactNode;
  /** Error message from `formState.errors[name]?.message`, if any. */
  errorMessage?: string;
  required?: boolean;
  sx?: React.ComponentProps<typeof FormControl>['sx'];
  /** Override the generated test-id base (`<form prefix>-<name>`). */
  testId?: string;
}

/** Controlled text input wired to react-hook-form (FormControl + Controller). */
export function RHFText<T extends FieldValues>({
  control,
  name,
  label,
  helperText,
  errorMessage,
  required,
  optional,
  placeholder,
  autoFocus,
  multiline,
  minRows,
  type,
  sx,
  testId,
}: FieldBaseProps<T> & {
  optional?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  multiline?: boolean;
  minRows?: number;
  type?: string;
}) {
  const tid = useFormTestId()(toTestIdPart(name));
  const base = testId ?? tid;
  return (
    <FormControl fullWidth required={required} error={Boolean(errorMessage)} sx={sx}>
      <FormLabel sx={labelSx}>
        {label}
        {optional && <OptionalTag />}
      </FormLabel>
      <Controller
        control={control}
        name={name}
        render={({ field: { ref, value, ...field } }) => type === 'date' ? (
          <DatePickerField
            value={value ? new Date(`${value}T00:00:00`) : null}
            error={Boolean(errorMessage)}
            testId={base}
            onChange={(d) => field.onChange(d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '')}
          />
        ) : (
          <OutlinedInput
            {...field}
            inputRef={ref}
            value={value ?? ''}
            placeholder={placeholder}
            autoFocus={autoFocus}
            multiline={multiline}
            minRows={minRows}
            type={type}
            inputProps={base ? { 'data-testid': `${base}-input` } : undefined}
          />
        )}
      />
      <FormHelperText sx={helperSx} data-testid={base ? `${base}-helper` : undefined}>{errorMessage ?? helperText}</FormHelperText>
    </FormControl>
  );
}

export interface SelectOption {
  value: string;
  label: React.ReactNode;
  disabled?: boolean;
}

/** Controlled select wired to react-hook-form (FormControl + Controller). */
export function RHFSelect<T extends FieldValues>({
  control,
  name,
  label,
  options,
  helperText,
  errorMessage,
  required,
  onValueChange,
  sx,
  testId,
}: FieldBaseProps<T> & {
  options: SelectOption[];
  /** Extra side-effect when the value changes (e.g. reset a dependent field). */
  onValueChange?: (value: string) => void;
}) {
  const tid = useFormTestId()(toTestIdPart(name));
  const base = testId ?? tid;
  return (
    <FormControl fullWidth required={required} error={Boolean(errorMessage)} sx={sx}>
      <FormLabel sx={labelSx}>{label}</FormLabel>
      <Controller
        control={control}
        name={name}
        render={({ field: { ref, ...field } }) => (
          <Select
            {...field}
            inputRef={ref}
            input={<OutlinedInput />}
            SelectDisplayProps={base ? ({ 'data-testid': `${base}-select` } as React.HTMLAttributes<HTMLDivElement>) : undefined}
            onChange={(event) => {
              field.onChange(event);
              onValueChange?.(event.target.value as string);
            }}
          >
            {options.map((option) => (
              <MenuItem key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        )}
      />
      <FormHelperText sx={helperSx} data-testid={base ? `${base}-helper` : undefined}>{errorMessage ?? helperText}</FormHelperText>
    </FormControl>
  );
}

// --- Dialog shell ------------------------------------------------------------

/**
 * Rounded form-dialog frame with the standard avatar header and footer. Handles
 * the discard confirmation on backdrop/escape close and hands a confirm-wrapped
 * `close` to the footer so cancel buttons share the same guard.
 */
export function FormDialogShell({
  open,
  isDirty,
  onClose,
  icon: Icon,
  iconColor = ACCENT.violet,
  title,
  subtitle,
  maxWidth = 'sm',
  children,
  actions,
  testId,
  sectionTitle,
  sectionDescription,
}: {
  open: boolean;
  isDirty: boolean;
  onClose: () => void;
  icon: SvgIconComponent;
  iconColor?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  maxWidth?: Breakpoint;
  children: React.ReactNode;
  actions: (close: () => void) => React.ReactNode;
  /** หัวข้อโซนของฟอร์มในโหมดหน้า เช่น "ข้อมูลรายวิชา" */
  sectionTitle?: string;
  /** คำอธิบายใต้หัวข้อโซน */
  sectionDescription?: string;
  /**
   * Test-id prefix of this form (e.g. `course-form`). Fields inside name
   * themselves from it; the shell adds `<prefix>-back-button` (page mode)
   * and `<prefix>-dialog` (dialog mode).
   */
  testId?: string;
}) {
  const pathname = usePathname();
  const isPage = /\/(add|edit)(\/|$)/.test(pathname);
  const close = async () => {
    if (await (isPage ? confirmLeave(isDirty) : confirmDiscard(isDirty))) onClose();
  };
  if (isPage) return (
    <FormTestIdProvider value={testId}>
      <Stack spacing={3} data-testid={testId}>
        <PageHeader testId={testId} eyebrow="ข้อมูลวิชาการ" icon={Icon} gradientTo={ACCENT.violet} title={String(title)} description={typeof subtitle === 'string' ? subtitle : undefined} actions={<HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" onClick={close} testId={testId ? `${testId}-back-button` : undefined} /></HeaderActionGroup>} />
        <Card sx={{ p: { xs: 2, sm: 3 } }}>
          <Box sx={{ mb: 2.5 }}>
            <SectionHeader icon={Icon} color={iconColor} title={sectionTitle ?? 'รายละเอียด'} description={sectionDescription ?? 'กรอกข้อมูลให้ครบถ้วน ช่องที่มี * ต้องกรอก'} />
          </Box>
          {children}
        </Card>
        <FormActionBar>{actions(close)}</FormActionBar>
      </Stack>
    </FormTestIdProvider>
  );

  return (
    <FormTestIdProvider value={testId}>
    <Dialog
      open={open}
      onClose={close}
      data-testid={testId ? `${testId}-dialog` : undefined}
      fullWidth
      maxWidth={maxWidth}
      sx={{ '& .MuiDialog-paper': { borderRadius: 1.5 } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Avatar
            variant="rounded"
            sx={{
              width: uiPx(40),
              height: uiPx(40),
              borderRadius: 2.25,
              bgcolor: alpha(iconColor, 0.12),
              color: iconColor,
            }}
          >
            <Icon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        {children}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.25 }}>{actions(close)}</DialogActions>
    </Dialog>
    </FormTestIdProvider>
  );
}
