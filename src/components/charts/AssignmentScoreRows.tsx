'use client';

import * as React from 'react';
import { Box, Pagination, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import RemoveCircleOutlineRoundedIcon from '@mui/icons-material/RemoveCircleOutlineRounded';
import { ACCENT, ACCENT_PASTEL } from '@/theme/accents';

export interface AssignmentScoreRow {
  id: string;
  title: string;
  /** Course code shown under the title. */
  course: string;
  /** Full course name + date for the tooltip. */
  detail: string;
  score: number;
  /** Pass mark (%); null = this assignment has no pass mark. */
  threshold: number | null;
  /** Verdict from the result; null = not decided yet. */
  passed: boolean | null;
}

/** Approximate height of one row — keeps the list the same height on a short last page. */
const ROW_HEIGHT = 60;
const GRID = '132px';

/** Pass-mark tick — teal reads clearly against the violet bars and is not a status colour. */
const MARK = '#0D9488';
const MARK_DARK = '#2DD4BF';

type State = 'passed' | 'failed' | 'pending' | 'none';

/** Status = icon + label + colour (never colour alone); light / dark text colours. */
const STATE_META: Record<State, { label: string; Icon: typeof CheckCircleRoundedIcon; color: string; dark: string; bar: string }> = {
  passed: { label: 'ผ่าน', Icon: CheckCircleRoundedIcon, color: '#15803D', dark: ACCENT_PASTEL.green, bar: ACCENT.violet },
  failed: { label: 'ไม่ผ่าน', Icon: CancelRoundedIcon, color: '#B91C1C', dark: ACCENT_PASTEL.red, bar: '#C4B5FD' },
  pending: { label: 'รอผลสรุป', Icon: ScheduleRoundedIcon, color: '#B45309', dark: ACCENT_PASTEL.amber, bar: '#A78BFA' },
  none: { label: 'ไม่มีเกณฑ์', Icon: RemoveCircleOutlineRoundedIcon, color: ACCENT.slate, dark: '#94A3B8', bar: ACCENT.violet },
};

const stateOf = (row: AssignmentScoreRow): State =>
  row.threshold == null && row.passed == null ? 'none' : row.passed == null ? 'pending' : row.passed ? 'passed' : 'failed';

const tone = (meta: { color: string; dark: string }) => (theme: Theme) => ({ color: meta.color, ...theme.applyStyles('dark', { color: meta.dark }) });

/**
 * Score of each assignment as rows — title, a 0–100 track filled to the score
 * with a teal tick at the pass mark, and the score + verdict in their own column
 * (green = passed, red = failed, amber = waiting for the final result).
 * `pageSize` rows per page (5 by default).
 */
/** `testId` → the page-number control gets `<testId>-pagination`. */
export default function AssignmentScoreRows({ rows, pageSize = 5, testId }: { rows: AssignmentScoreRow[]; pageSize?: number; testId?: string }) {
  const [page, setPage] = React.useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = rows.slice((current - 1) * pageSize, current * pageSize);
  const hasMarks = rows.some((row) => row.threshold != null);

  return (
    <Box sx={{ mt: 1.5 }}>
      <Stack direction="row" spacing={2} sx={{ mb: 1, flexWrap: 'wrap', justifyContent: 'center', rowGap: 0.5 }}>
        <Legend swatch={<Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: ACCENT.violet }} />} label="คะแนน" />
        {hasMarks && <Legend swatch={<MarkTick height={12} />} label="เกณฑ์ผ่านของงาน" />}
      </Stack>

      <Box sx={{ minHeight: rows.length > pageSize ? pageSize * ROW_HEIGHT : undefined }}>
      {visible.map((row) => {
        const state = stateOf(row);
        const meta = STATE_META[state];
        return (
          <Tooltip key={row.id} placement="top-start" title={`${row.title} ${row.detail}`}>
            <Box
              tabIndex={0}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: `minmax(0, 1fr) ${GRID}`, sm: `minmax(140px, 200px) minmax(0, 1fr) ${GRID}` },
                columnGap: 2,
                rowGap: 0.75,
                alignItems: 'center',
                px: 1,
                py: 1,
                mx: -1,
                borderRadius: 2,
                outline: 'none',
                transition: 'background-color .15s',
                '&:hover, &:focus-visible': { bgcolor: (theme) => alpha(theme.palette.text.primary, 0.035) },
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{row.title}</Typography>
                <Typography variant="caption" color="text.secondary">{row.course}</Typography>
              </Box>

              <Box sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' }, gridRow: { xs: 2, sm: 'auto' }, position: 'relative', height: 12, borderRadius: 99, bgcolor: alpha(ACCENT.violet, 0.08) }}>
                <Box sx={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${Math.min(100, Math.max(0, row.score))}%`, borderRadius: 99, bgcolor: meta.bar }} />
                {row.threshold != null && (
                  <Box aria-hidden sx={{ position: 'absolute', top: -5, left: `${Math.min(100, Math.max(0, row.threshold))}%`, transform: 'translateX(-50%)' }}>
                    <MarkTick height={22} />
                  </Box>
                )}
              </Box>

              <Box sx={{ textAlign: 'right', gridRow: { xs: 1, sm: 'auto' }, gridColumn: { xs: 2, sm: 'auto' } }}>
                <Typography sx={[{ fontWeight: 700, fontSize: 16, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }, state === 'passed' || state === 'failed' ? tone(meta) : { color: 'text.primary' }]}>
                  {row.score.toFixed(1)}
                </Typography>
                <Stack direction="row" spacing={0.4} sx={[{ justifyContent: 'flex-end', alignItems: 'center' }, tone(meta)]}>
                  <meta.Icon sx={{ fontSize: 14 }} />
                  <Typography variant="caption" noWrap sx={{ color: 'inherit', fontWeight: 600 }}>{meta.label}</Typography>
                  {row.threshold != null && <Typography variant="caption" color="text.secondary" noWrap>เกณฑ์ {row.threshold}</Typography>}
                </Stack>
              </Box>
            </Box>
          </Tooltip>
        );
      })}
      </Box>

      <Box sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: `minmax(140px, 200px) minmax(0, 1fr) ${GRID}`, columnGap: 2, mt: 0.5 }}>
        <span />
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          {[0, 25, 50, 75, 100].map((tick) => <Typography key={tick} variant="caption" color="text.disabled">{tick}</Typography>)}
        </Stack>
        <span />
      </Box>

      {rows.length > pageSize && (
        <Stack direction="row" sx={{ mt: 1.5, pt: 1.5, borderTop: '1px solid', borderColor: 'divider', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="caption" color="text.secondary">
            แสดง {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, rows.length)} จาก {rows.length} งาน
          </Typography>
          <Pagination size="small" shape="rounded" color="primary" count={pageCount} page={current} onChange={(_, value) => setPage(value)} data-testid={testId ? `${testId}-pagination` : undefined} />
        </Stack>
      )}
    </Box>
  );
}

/** Rounded teal tick with a surface ring so it stays crisp over the bar. */
function MarkTick({ height }: { height: number }) {
  return (
    <Box
      sx={(theme) => ({
        width: 4,
        height,
        borderRadius: 99,
        bgcolor: MARK,
        boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
        ...theme.applyStyles('dark', { bgcolor: MARK_DARK }),
      })}
    />
  );
}

function Legend({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      {swatch}
      <Typography variant="caption" color="text.secondary">{label}</Typography>
    </Stack>
  );
}
