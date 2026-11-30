'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import { Toaster, toast as sonner, type ExternalToast, type ToasterProps } from 'sonner';
import type { SvgIconComponent } from '@mui/icons-material';
import { Box, ButtonBase, IconButton, Typography } from '@mui/material';
import { alpha, darken, lighten } from '@mui/material/styles';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { ACCENT } from '@/theme/accents';
import { componentsConfig } from '@/config';

const CFG = componentsConfig.toast;

/**
 * Global toast notifications built on shadcn's Toast (Sonner), restyled to
 * match the MUI soft-alert look of the app.
 *
 * Mount `<AppToaster />` once (done in `Providers`), then call `appToast.*`
 * from anywhere — components, hooks, services:
 *
 *   appToast.error('หมดเวลาเชื่อมต่อ', { description: 'เซิร์ฟเวอร์ไม่ตอบกลับ กรุณาลองใหม่อีกครั้ง' });
 *   appToast.success('บันทึกแล้ว', { description: 'ระบบอัปเดตข้อมูลเรียบร้อย' });
 *   appToast.show({ severity: 'info', title: 'มีเวอร์ชันใหม่', position: 'bottom-right',
 *                   action: { label: 'โหลดใหม่', onClick: () => location.reload() } });
 */

export type ToastSeverity = 'error' | 'success' | 'warning' | 'info';
export type ToastPosition = NonNullable<ToasterProps['position']>;
export type ToastVariant = 'soft' | 'solid' | 'outlined';

export interface AppToastOptions {
  severity?: ToastSeverity;
  /** Main line (Thai). Defaults to a Thai heading for the severity, e.g. "เกิดข้อผิดพลาด". */
  title?: ReactNode;
  /** Optional detail under the title, e.g. the error message from the API. */
  description?: ReactNode;
  /** Defaults to `top-center`. Each toast can pick its own corner. */
  position?: ToastPosition;
  /** ms before auto-close; `Infinity` keeps it until dismissed. Default 5000. */
  duration?: number;
  /** Visual treatment. `soft` (default) mirrors MUI's standard Alert. */
  variant?: ToastVariant;
  /** Override the accent colour derived from `severity`. */
  color?: string;
  /** Override the icon; `false` hides it. */
  icon?: SvgIconComponent | false;
  /** Small text button on the right. Clicking it also closes the toast. */
  action?: { label: string; onClick: () => void };
  /** Show the × button. Default true. */
  closable?: boolean;
  /** Pass the same id to replace a toast instead of stacking a new one. */
  id?: string | number;
  /** Card width (px or CSS length), up to the toaster width. Default fills it. */
  width?: number | string;
  onDismiss?: () => void;
  /** `data-testid` for Playwright; the title gets `<testId>-title`. */
  testId?: string;
}

const SEVERITY: Record<ToastSeverity, { color: string; icon: SvgIconComponent }> = {
  error: { color: ACCENT.red, icon: ErrorOutlineIcon },
  success: { color: ACCENT.green, icon: CheckCircleOutlineIcon },
  warning: { color: ACCENT.amber, icon: WarningAmberRoundedIcon },
  info: { color: ACCENT.blue, icon: InfoOutlinedIcon },
};

/** Default Thai headings when no `title` is given (from components.config.json). */
export const TOAST_DEFAULT_TITLE = CFG.titles;

export const DEFAULT_TOAST_POSITION: ToastPosition = CFG.position;
const DEFAULT_DURATION = CFG.duration;

interface ToastCardProps extends AppToastOptions {
  toastId: string | number;
}

export function ToastCard({
  toastId,
  severity = 'info',
  title,
  description,
  variant = CFG.variant,
  color,
  icon,
  action,
  closable = CFG.closable,
  width,
  testId,
}: ToastCardProps) {
  const accent = color ?? SEVERITY[severity].color;
  const Icon = icon === false ? null : (icon ?? SEVERITY[severity].icon);
  const close = () => sonner.dismiss(toastId);

  return (
    <Box
      role={severity === 'error' || severity === 'warning' ? 'alert' : 'status'}
      data-testid={testId}
      data-severity={severity}
      sx={(theme) => {
        // `palette.mode` stays "light" with CSS colour schemes, so dark tweaks go through applyStyles
        const tint = (a: number) => `linear-gradient(${alpha(accent, a)}, ${alpha(accent, a)})`;
        const solid = variant === 'solid';
        return {
          width: width ?? '100%',
          maxWidth: '100%',
          mx: 'auto',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 2,
          py: 1.25,
          borderRadius: CFG.radius,
          fontFamily: theme.typography.fontFamily,
          color: solid ? '#fff' : darken(accent, 0.55),
          // tint over an opaque surface so content behind the toast doesn't bleed through
          backgroundColor: solid ? accent : (theme.vars ?? theme).palette.background.paper,
          backgroundImage: variant === 'soft' ? tint(0.1) : 'none',
          border: `1px solid ${variant === 'outlined' ? alpha(accent, 0.5) : 'transparent'}`,
          boxShadow: `0 10px 30px ${alpha('#0f172a', 0.12)}`,
          '& .toast-icon': { color: solid ? '#fff' : accent },
          ...theme.applyStyles('dark', {
            color: solid ? '#fff' : lighten(accent, 0.6),
            backgroundImage: variant === 'soft' ? tint(0.2) : 'none',
            boxShadow: `0 10px 30px ${alpha('#000', 0.5)}`,
            '& .toast-icon': { color: solid ? '#fff' : lighten(accent, 0.25) },
          }),
        };
      }}
    >
      {Icon && <Icon className="toast-icon" sx={{ fontSize: 22, flexShrink: 0 }} />}

      <Box sx={{ flex: 1, minWidth: 0, py: 0.25 }}>
        <Typography variant="body2" sx={{ fontWeight: description ? 700 : 500, color: 'inherit' }} data-testid={testId && `${testId}-title`}>
          {title ?? TOAST_DEFAULT_TITLE[severity]}
        </Typography>
        {description && (
          <Typography variant="body2" sx={{ color: 'inherit', opacity: 0.85, mt: 0.25 }} data-testid={testId && `${testId}-description`}>
            {description}
          </Typography>
        )}
      </Box>

      {action && (
        <ButtonBase
          onClick={() => {
            action.onClick();
            close();
          }}
          sx={{
            flexShrink: 0,
            px: 1.25,
            py: 0.5,
            borderRadius: 1,
            fontSize: 13,
            fontWeight: 700,
            color: 'inherit',
            '&:hover': { bgcolor: alpha(variant === 'solid' ? '#fff' : accent, 0.14) },
          }}
        >
          {action.label}
        </ButtonBase>
      )}

      {closable && (
        <IconButton size="small" aria-label={CFG.closeLabel} onClick={close} sx={{ color: 'inherit', opacity: 0.7, mr: -0.75, '&:hover': { opacity: 1 } }}>
          <CloseIcon sx={{ fontSize: 18 }} />
        </IconButton>
      )}
    </Box>
  );
}

function show(options: AppToastOptions) {
  const { position = DEFAULT_TOAST_POSITION, duration = DEFAULT_DURATION, id, onDismiss } = options;
  const external: ExternalToast = { id, position, duration, onDismiss: onDismiss && (() => onDismiss()), onAutoClose: onDismiss && (() => onDismiss()) };
  return sonner.custom((toastId) => <ToastCard {...options} toastId={toastId} />, external);
}

type ShortcutOptions = Omit<AppToastOptions, 'title' | 'severity'>;
/** `appToast.error('โหลดข้อมูลไม่สำเร็จ', { description: err.message })` */
const shortcut = (severity: ToastSeverity) => (title?: ReactNode, options?: ShortcutOptions) => show({ ...options, title, severity });

export const appToast = {
  show,
  error: shortcut('error'),
  success: shortcut('success'),
  warning: shortcut('warning'),
  info: shortcut('info'),
  dismiss: (id?: string | number) => sonner.dismiss(id),
};

/** Mount once near the root. Props pass straight through to Sonner's `<Toaster>`. */
export function AppToaster(props: ToasterProps) {
  return (
    <Toaster
      position={DEFAULT_TOAST_POSITION}
      gap={CFG.gap}
      offset={{ top: CFG.offsetTop }}
      mobileOffset={{ top: 12, left: 12, right: 12 }}
      visibleToasts={CFG.visibleToasts}
      toastOptions={{ unstyled: true, style: { width: '100%' } }}
      style={{ zIndex: 2000, '--width': `min(calc(100vw - 32px), ${CFG.maxWidth}px)` } as React.CSSProperties}
      {...props}
    />
  );
}

/**
 * Show `message` as a toast whenever it changes to a non-empty value — handy
 * for replacing inline `{error && <Alert/>}` with a toast. With `title` set,
 * `message` becomes the description under it.
 */
export function useToastOnChange(message: ReactNode | null | undefined, options?: AppToastOptions) {
  const optsRef = React.useRef(options);
  React.useEffect(() => {
    optsRef.current = options;
  });
  React.useEffect(() => {
    if (!message) return;
    const opts = optsRef.current;
    show({ severity: 'error', ...opts, title: opts?.title ?? message, description: opts?.title ? message : opts?.description });
  }, [message]);
}

export interface ToastMessageProps extends Omit<AppToastOptions, 'action'> {
  /** Error/notice text. Shown as the title, or as the description when `title` is set. */
  message: ReactNode;
  /** Adds a "ลองใหม่" button and keeps the toast up longer. */
  onRetry?: () => void;
}

/**
 * Declarative drop-in for inline alerts: `{error && <ToastMessage message={error} />}`.
 * Fires each time it mounts or `message` changes; renders nothing.
 */
export function ToastMessage({ message, onRetry, ...options }: ToastMessageProps) {
  useToastOnChange(message, {
    ...options,
    ...(onRetry && {
      action: { label: CFG.retryLabel, onClick: onRetry },
      duration: options.duration ?? CFG.retryDuration,
    }),
  });
  return null;
}
