'use client';

import { Box, Stack, Tooltip, Typography } from '@mui/material';
import type { ScoreDistributionDatum } from './ScoreReportApexCharts';

/**
 * Sequential violet ramp, light → dark = low → high score band.
 * `ink` is the label colour that stays readable on each step.
 */
const BAND_STEPS = [
  { fill: '#DDD6FE', ink: '#1E1B4B' },
  { fill: '#C4B5FD', ink: '#1E1B4B' },
  { fill: '#A78BFA', ink: '#1E1B4B' },
  { fill: '#7C3AED', ink: '#FFFFFF' },
  { fill: '#5B21B6', ink: '#FFFFFF' },
];

/** A block narrower than this prints no label — its share stays in the tooltip. */
const MIN_LABEL_SHARE = 0.08;

const percent = (share: number) => `${Math.round(share * 100)}%`;

/**
 * "Where do most scores fall?" — a headline answer, one tall segmented bar
 * (share printed inside each band) and a legend naming the bands in order.
 */
export default function ScoreBandShareBar({ data }: { data: ScoreDistributionDatum[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const bands = data.map((item, index) => ({ ...item, share: total ? item.count / total : 0, ...BAND_STEPS[Math.min(index, BAND_STEPS.length - 1)] }));
  const top = bands.reduce((best, band) => (band.count > best.count ? band : best), bands[0]);

  if (!total || !top) return null;

  return (
    <Stack spacing={2.5} sx={{ pt: 2 }}>
      <Box>
        <Typography variant="body2" color="text.secondary">ส่วนใหญ่อยู่ช่วง</Typography>
        <Typography variant="h4" sx={{ fontWeight: 600, lineHeight: 1.2 }}>{top.label} คะแนน</Typography>
        <Typography variant="body2" color="text.secondary">{top.count} จาก {total} รายการ ({percent(top.share)})</Typography>
      </Box>

      <Box
        role="img"
        aria-label={`การกระจายคะแนน: ${bands.map((band) => `${band.label} ${band.count} รายการ (${percent(band.share)})`).join(', ')}`}
        sx={{ display: 'flex', gap: '2px', height: 28 }}
      >
        {bands.filter((band) => band.count > 0).map((band) => (
          <Tooltip key={band.label} arrow title={`${band.label} คะแนน · ${band.count} รายการ (${percent(band.share)})`}>
            <Box
              tabIndex={0}
              sx={{
                flexGrow: band.count,
                flexBasis: 0,
                minWidth: 4,
                borderRadius: '4px',
                bgcolor: band.fill,
                color: band.ink,
                display: 'flex',
                alignItems: 'center',
                px: 1,
                overflow: 'hidden',
                cursor: 'default',
                outlineOffset: 2,
              }}
            >
              {band.share >= MIN_LABEL_SHARE && <Typography variant="caption" sx={{ fontWeight: 600, color: 'inherit', whiteSpace: 'nowrap' }}>{percent(band.share)}</Typography>}
            </Box>
          </Tooltip>
        ))}
      </Box>

      <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.75 }}>
        {bands.map((band) => (
          <Stack key={band.label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: band.fill }} />
            <Typography variant="caption" color="text.secondary">{band.label}</Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}
