'use client';

import { Box, Stack, Typography } from '@mui/material';
import type { chartColors } from '@/config/theme/chartColors';
import { useChartPalette } from './DashboardApexCharts';

/** สีแท่งคะแนนตามผล: ผ่าน เขียว, ไม่ผ่าน แดง, ไม่มีผลตัดสิน ฟ้าอมเขียว */
export const resultBarColor = (score: ReturnType<typeof chartColors>['score'], passed: boolean | null) =>
  (passed === true ? score.passed : passed === false ? score.failed : score.unjudged);

/** Colour key under a score chart — only what the chart actually shows. */
export default function ScoreResultLegend({ bars, running = false }: {
  bars: { score: number | null; passed: boolean | null; threshold: number | null }[];
  /** กราฟมีเส้นคะแนนรวมสะสม */
  running?: boolean;
}) {
  const { score } = useChartPalette();
  const items = [
    ...([['ผ่านเกณฑ์', true], ['ไม่ผ่านเกณฑ์', false], ['ไม่มีผลตัดสิน', null]] as const)
      .filter(([, passed]) => bars.some((bar) => bar.score != null && bar.passed === passed))
      .map(([label, passed]) => ({ label, mark: { width: 10, height: 10, borderRadius: 0.5, bgcolor: resultBarColor(score, passed) } })),
    ...(running ? [{ label: 'คะแนนรวมถึงรอบนั้น', mark: { width: 14, height: 2.5, borderRadius: 1, bgcolor: score.running } }] : []),
    ...(bars.some((bar) => bar.threshold != null) ? [{ label: 'เกณฑ์ผ่าน', mark: { width: 18, borderTop: `2.5px dashed ${score.passMark}` } }] : []),
  ];
  return (
    <Stack direction="row" useFlexGap sx={{ px: 2, flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, justifyContent: 'center' }}>
      {items.map(({ label, mark }) => (
        <Stack key={label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={mark} />
          <Typography variant="caption" color="text.secondary">{label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
