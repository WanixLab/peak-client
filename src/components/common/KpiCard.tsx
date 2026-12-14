'use client';

import * as React from 'react';
import type { ReactNode } from 'react';
import type { SvgIconComponent } from '@mui/icons-material';
import { Box, Card, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { componentsConfig } from '@/config';
import { SHADOW } from '@/theme/surfaces';
import { uiPx } from '@/lib/fontScale';

const KPI = componentsConfig.kpiCard;

/** Labels and captions wrap to a second line before they are cut. */
const twoLines = {
  minWidth: 0,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
} as const;

export type KpiVariant = 'large' | 'compact';
export type KpiIconStyle = 'soft' | 'solid';

export interface KpiDelta {
  /** Signed change vs the previous period, e.g. 12 or -1.4. */
  value: number;
  /** Text after the delta, e.g. "From last month". */
  period?: string;
  /** Force a direction; otherwise inferred from the sign. */
  direction?: 'up' | 'down';
}

export interface KpiCardProps {
  label: string;
  value: ReactNode;
  icon: SvgIconComponent;
  /** Accent colour — use a value from `@/theme/accents`. Defaults to theme primary. */
  color?: string;
  /** `large` (hero figure) or `compact` (dense row). */
  variant?: KpiVariant;
  /** Change vs the previous period. */
  delta?: KpiDelta;
  /** Muted subtitle under the value (large variant), e.g. "Higher than yesterday". */
  caption?: string;
  /** Icon badge fill. Defaults to a soft tint. */
  iconStyle?: KpiIconStyle;
  /** Trailing slot pinned top-right (e.g. a menu button). */
  action?: ReactNode;
  onClick?: () => void;
  /** `data-testid` for Playwright: the card gets `<testId>`, the value `<testId>-value`, the caption `<testId>-caption`. */
  testId?: string;
}

/**
 * ค่าที่ไม่มีข้อมูลแสดงเป็น "-" (null, undefined, ข้อความว่าง, NaN, Infinity
 * หรือข้อความที่มี NaN/undefined ปนมา เช่น "NaN%") ส่วนจำนวนนับที่ไม่มีให้ส่ง 0 มาเอง
 */
export function kpiDisplayValue(value: ReactNode): ReactNode {
  if (value == null || value === false || value === '') return '-';
  if (typeof value === 'number') return Number.isFinite(value) ? value : '-';
  if (typeof value === 'string' && /NaN|undefined|null|Infinity/.test(value)) return '-';
  return value;
}

/** Coloured delta with a trend arrow and optional period text. */
function DeltaLine({ delta, size = 'md' }: { delta: KpiDelta; size?: 'sm' | 'md' }) {
  const theme = useTheme();
  const up = delta.direction ? delta.direction === 'up' : delta.value >= 0;
  // Colour follows the sign: negative is always red, positive/zero green.
  const color = delta.value < 0 ? theme.palette.error.main : theme.palette.success.main;
  const Arrow = up ? TrendingUpIcon : TrendingDownIcon;
  const sign = delta.value > 0 ? '+' : '';

  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color, flexShrink: 0 }}>
        <Arrow sx={{ fontSize: size === 'sm' ? 15 : 17 }} />
        <Typography variant={size === 'sm' ? 'caption' : 'body2'} sx={{ fontWeight: 700, lineHeight: 1 }}>
          {sign}
          {delta.value}%
        </Typography>
      </Stack>
      {delta.period && (
        <Typography variant="caption" color="text.secondary" noWrap>
          {delta.period}
        </Typography>
      )}
    </Stack>
  );
}


/**
 * The shared KPI card for the whole app, in two layouts:
 *
 * - `large` — an icon+label header, a hero value with an inline change delta
 *   and a muted caption (mirrors the marketing-style summary tiles).
 * - `compact` — a dense row with a leading tinted icon tile and a stacked
 *   label/value, for tight grids.
 *
 * Both are data-driven (pass `delta` for period-over-period change, `action`
 * for a trailing control) and read consistently in light and dark mode. Colour
 * comes from the per-card `color` accent.
 */
export default function KpiCard({
  label,
  value: rawValue,
  icon: Icon,
  color,
  variant = 'large',
  delta,
  caption,
  iconStyle = 'soft',
  action,
  onClick,
  testId,
}: KpiCardProps) {
  const theme = useTheme();
  const value = kpiDisplayValue(rawValue);
  const accent = color ?? theme.palette.primary.main;
  const interactive = Boolean(onClick);

  const badgeSx =
    iconStyle === 'solid'
      ? { bgcolor: accent, color: theme.palette.getContrastText(accent) }
      : { bgcolor: alpha(accent, 0.12), color: accent };

  const cardSx = {
    height: '100%',
    position: 'relative' as const,
    borderRadius: KPI.radius,
    border: 'none',
    transition: `box-shadow ${componentsConfig.transition}, transform ${componentsConfig.transition}`,
    boxShadow: SHADOW.base,
    ...theme.applyStyles('dark', { boxShadow: SHADOW.baseDark }),
    ...(interactive && {
      cursor: 'pointer',
      '&:hover': {
        transform: `translateY(-${SHADOW.hoverLift}px)`,
        boxShadow: SHADOW.hover,
        ...theme.applyStyles('dark', { boxShadow: SHADOW.hoverDark }),
      },
      '&:focus-visible': { outline: `2px solid ${accent}`, outlineOffset: 2 },
    }),
  };

  const keyHandler = interactive
    ? (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }
    : undefined;

  // --- Compact layout ---
  if (variant === 'compact') {
    return (
      <Card
        onClick={onClick}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={keyHandler}
        data-testid={testId}
        sx={{ ...cardSx, p: 1.75 }}
      >
        {action && <Box sx={{ position: 'absolute', top: 6, right: 6 }}>{action}</Box>}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: uiPx(KPI.iconBadge.compact),
              height: uiPx(KPI.iconBadge.compact),
              borderRadius: 1.75,
              flexShrink: 0,
              display: 'grid',
              placeItems: 'center',
              ...badgeSx,
            }}
          >
            <Icon sx={{ fontSize: 22 }} />
          </Box>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ ...twoLines, fontWeight: 500, lineHeight: 1.35 }}>
              {label}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
              <Typography data-testid={testId ? `${testId}-value` : undefined} sx={{ fontSize: KPI.valueFontSize.compact, fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.01em', fontVariantNumeric: 'tabular-nums' }}>
                {value}
              </Typography>
              {delta && <DeltaLine delta={delta} size="sm" />}
            </Stack>
          </Box>
        </Stack>
      </Card>
    );
  }

  // --- Large layout ---
  return (
    <Card
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={keyHandler}
      data-testid={testId}
      sx={{ ...cardSx, p: 2.5 }}
    >
      {action && <Box sx={{ position: 'absolute', top: 8, right: 8 }}>{action}</Box>}

      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', pr: action ? 4 : 0 }}>
        <Box
          sx={{
            width: uiPx(KPI.iconBadge.large),
            height: uiPx(KPI.iconBadge.large),
            borderRadius: 1.5,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            ...badgeSx,
          }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ ...twoLines, fontWeight: 500, lineHeight: 1.35 }}>
          {label}
        </Typography>
      </Stack>

      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'baseline', flexWrap: 'wrap', mt: 1.5 }}>
        <Typography data-testid={testId ? `${testId}-value` : undefined} sx={{ fontSize: KPI.valueFontSize.large, fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Typography>
        {delta && <DeltaLine delta={delta} />}
      </Stack>

      {caption && (
        <Typography variant="body2" color="text.secondary" sx={{ ...twoLines, mt: 0.75, lineHeight: 1.5 }} data-testid={testId ? `${testId}-caption` : undefined}>
          {caption}
        </Typography>
      )}
    </Card>
  );
}
