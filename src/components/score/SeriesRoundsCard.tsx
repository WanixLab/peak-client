'use client';

import PanelHeading from '@/components/common/PanelHeading';
import LoadErrorState from '@/components/common/LoadErrorState';
import * as React from 'react';
import { Box, Card, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import ApexChart from '@/components/charts/ApexChart';
import { SCORE_METHOD_LABEL } from '@/components/assignment/SeriesPicker';
import type { EvaluationSeriesDto, SeriesScoreMethod, SeriesTargetScoreDto } from '@/models';
import { listByCourse, listScores } from '@/services/evaluationSeriesService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { errorMessage } from '@/utils/errorMessage';
import EmptyState from '@/components/common/EmptyState';


/** A series as the card needs it — `EvaluationSeriesDto` fits, and so does one built from the score report. */
export interface SeriesOption {
  id: string;
  name: string;
  score_method: SeriesScoreMethod;
  total_rounds: number | null;
}

/** Series + per-target round scores already in hand (e.g. built from `/view-score/my`) — no request is made. */
export interface LocalSeriesData {
  series: SeriesOption[];
  scores: Record<string, SeriesTargetScoreDto[]>;
}

/** Running total after each graded round, combined the way the series is scored. */
export function cumulativeOf(target: SeriesTargetScoreDto, method: SeriesScoreMethod): (number | null)[] {
  const graded: SeriesTargetScoreDto['rounds'] = [];
  return target.rounds.map((r) => {
    if (r.score_percent == null) return null;
    graded.push(r);
    if (method === 'SUM' || method === 'WEIGHTED_SUM') {
      const w = (x: (typeof graded)[number]) => (method === 'WEIGHTED_SUM' ? x.weight ?? 1 : 1);
      const max = graded.reduce((s, x) => s + (x.max_score ?? 0) * w(x), 0);
      return max ? Math.round((graded.reduce((s, x) => s + (x.score ?? 0) * w(x), 0) / max) * 1000) / 10 : null;
    }
    const weights = graded.map((x) => (method === 'WEIGHTED' ? x.weight ?? 1 : 1));
    const total = weights.reduce((s, w) => s + w, 0);
    return Math.round((graded.reduce((s, x, i) => s + (x.score_percent ?? 0) * weights[i], 0) / total) * 10) / 10;
  });
}

/**
 * Scores of a multi-round evaluation series (`/evaluation-series`): one column
 * per round and the running total after each round. Rounds without a result
 * are left empty, never counted as zero. Courses without a series say so.
 *
 * Data comes from `/evaluation-series` for `courseId`, or from `local` when the
 * page already has it (students cannot call the series scores endpoint).
 */
export default function SeriesRoundsCard({ courseId = null, local, emptyText }: { courseId?: string | null; local?: LocalSeriesData; emptyText?: string }) {
  const theme = useTheme();
  const { mode, systemMode } = useColorScheme();
  const dark = (mode === 'system' ? systemMode : mode) === 'dark';
  const [series, setSeries] = React.useState<EvaluationSeriesDto[]>([]);
  const [seriesId, setSeriesId] = React.useState('');
  const [scores, setScores] = React.useState<SeriesTargetScoreDto[]>([]);
  const [targetId, setTargetId] = React.useState('');
  // series whose scores have arrived — loading until it matches the selected one
  const [loadedFor, setLoadedFor] = React.useState('');
  const [error, setError] = React.useState('');

  // series of the selected course
  React.useEffect(() => {
    if (local || !courseId) return;
    let active = true;
    listByCourse(courseId)
      .then((items) => { if (active) { setSeries(items); setSeriesId(items[0]?.id ?? ''); setError(''); } })
      .catch((err: unknown) => { if (active) { setSeries([]); setSeriesId(''); setError(errorMessage(err, 'โหลดครั้งไม่สำเร็จ')); } });
    return () => { active = false; };
  }, [courseId, local]);

  // per-round scores of the selected series
  React.useEffect(() => {
    if (local || !seriesId) return;
    let active = true;
    listScores(seriesId)
      .then((items) => { if (active) { setScores(items); setTargetId(items[0]?.target_id ?? ''); setError(''); } })
      .catch((err: unknown) => { if (active) { setScores([]); setError(errorMessage(err, 'โหลดคะแนนรายครั้งไม่สำเร็จ')); } })
      .finally(() => { if (active) setLoadedFor(seriesId); });
    return () => { active = false; };
  }, [local, seriesId]);

  const loading = !local && Boolean(seriesId) && loadedFor !== seriesId;
  const shownSeries: SeriesOption[] = local ? local.series : courseId ? series : [];
  const current = shownSeries.find((s) => s.id === seriesId) ?? shownSeries[0];
  const shownScores = !current ? [] : local ? local.scores[current.id] ?? [] : scores;
  const target = shownScores.find((s) => s.target_id === targetId) ?? shownScores[0];
  const method = target?.score_method ?? current?.score_method ?? 'AVERAGE';
  const running = target ? cumulativeOf(target, method) : [];
  const accent = dark ? '#8B5CF6' : ACCENT.violet;
  const cum = dark ? '#DDD6FE' : '#4C1D95';
  const text = dark ? '#94A3B8' : '#64748B';

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { type: 'line', background: 'transparent', fontFamily: theme.typography.fontFamily ?? 'inherit', toolbar: { show: false }, zoom: { enabled: false } },
    colors: [dark ? '#6D4FC9' : '#A78BFA', cum],
    stroke: { width: [0, 3], curve: 'straight' },
    plotOptions: { bar: { columnWidth: '42%', borderRadius: 6, borderRadiusApplication: 'end' } },
    markers: { size: [0, 6], strokeWidth: 2.5, strokeColors: dark ? '#111827' : '#FFFFFF', hover: { size: 7 } },
    dataLabels: { enabled: true, enabledOnSeries: [1], offsetY: -8, formatter: (v) => (v == null ? '' : `${Number(v).toFixed(1)}%`), background: { enabled: false }, style: { colors: [cum], fontSize: '12px', fontWeight: 700 } },
    legend: { position: 'top', horizontalAlign: 'center', labels: { colors: text }, markers: { size: 6 } },
    grid: { borderColor: dark ? '#273449' : '#E2E8F0', strokeDashArray: 5 },
    xaxis: { title: { text: 'รอบการประเมิน', style: { color: text, fontSize: '11px', fontWeight: 500 } }, categories: target?.rounds.map((r) => `รอบ ${r.round_no}`) ?? [], labels: { style: { colors: text, fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { min: 0, max: 100, tickAmount: 4, title: { text: 'คะแนน (%)', style: { color: text, fontSize: '11px', fontWeight: 500 } }, labels: { formatter: (v) => `${Math.round(v)}`, style: { colors: text, fontSize: '10px' } } },
    tooltip: { shared: true, intersect: false, theme: dark ? 'dark' : 'light', y: { formatter: (v) => (v == null ? 'ยังไม่ประเมิน' : `${Number(v).toFixed(1)}%`) } },
    noData: { text: 'ยังไม่มีคะแนน' },
    theme: { mode: dark ? 'dark' : 'light' },
  }), [cum, dark, target, text, theme.typography.fontFamily]);

  const chartSeries = target ? [
    { name: 'คะแนนแต่ละครั้ง', type: 'column', data: target.rounds.map((r) => r.score_percent) },
    { name: 'คะแนนสะสม', type: 'line', data: running },
  ] : [];

  return (
    <Card sx={(t) => ({ ...softCard(t), p: { xs: 2, sm: 2.5 } })}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}>
        <PanelHeading eyebrow="ความคืบหน้า" title="คะแนนรายครั้ง" caption={`แท่ง = คะแนนแต่ละรอบ, เส้น = คะแนนสะสมถึงรอบนั้น${current ? `, ${SCORE_METHOD_LABEL[method] ?? method}` : ''}`} />
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
          {shownSeries.length > 1 && <TextField select size="small" label="ชุดการประเมิน" value={current?.id ?? ''} onChange={(e) => setSeriesId(e.target.value)} sx={{ minWidth: 200 }}>{shownSeries.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}</TextField>}
          {shownScores.length > 0 && <TextField select size="small" label="ผู้ถูกประเมิน" value={target?.target_id ?? ''} onChange={(e) => setTargetId(e.target.value)} sx={{ minWidth: 200 }}>{shownScores.map((s) => <MenuItem key={s.target_id} value={s.target_id}>{s.target_name ?? s.target_code ?? s.target_id}</MenuItem>)}</TextField>}
        </Stack>
      </Stack>

      {error ? (
        <Box sx={{ minHeight: 200, display: 'flex', mt: 1 }}><LoadErrorState fill size="sm" message={error} testId="series-rounds-load-error" /></Box>
      ) : !local && !courseId ? (
        <Box sx={{ height: 200, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">เลือกวิชาในตัวกรองด้านล่างเพื่อดูคะแนนรายครั้ง</Typography></Box>
      ) : !error && !current ? (
        <Box sx={{ height: 200, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">{emptyText ?? 'วิชานี้ไม่มีครั้ง, แต่ละงานตัดสินแยกกัน'}</Typography></Box>
      ) : target ? (
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5} sx={{ mt: 1, alignItems: { md: 'center' } }}>
          <Box sx={{ flex: 1, minWidth: 0 }}><ApexChart type="line" options={options} series={chartSeries} height={300} width="100%" /></Box>
          <Box sx={{ width: { md: 220 }, flexShrink: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>คะแนนรวม</Typography>
            <Typography sx={{ fontSize: 40, fontWeight: 700, lineHeight: 1.1, color: accent, fontVariantNumeric: 'tabular-nums' }}>{target.total_percent == null ? '-' : target.total_percent.toFixed(1)}<Typography component="span" sx={{ fontSize: 18, color: 'text.secondary' }}>%</Typography></Typography>
            <Typography variant="body2" color="text.secondary">ประเมินแล้ว {target.graded_rounds} จาก {target.total_rounds} รอบ</Typography>
            <Stack spacing={0.5} sx={{ mt: 1.5 }}>
              {target.rounds.map((r) => (
                <Stack key={r.round_no} direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography variant="body2" color={r.score_percent == null ? 'text.disabled' : 'text.primary'}>รอบ {r.round_no}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: r.is_passed == null ? 'text.disabled' : r.is_passed ? '#15803D' : '#B91C1C' }}>{r.score_percent == null ? 'ยังไม่ประเมิน' : `${r.score_percent.toFixed(1)}%`}</Typography>
                </Stack>
              ))}
            </Stack>
          </Box>
        </Stack>
      ) : (
        loading ? <Skeleton variant="rounded" height={200} /> : <Box sx={{ minHeight: 200, display: 'flex' }}><EmptyState fill size="sm" icon={TimelineOutlinedIcon} title="ยังไม่มีคะแนนในครั้งนี้" /></Box>
      )}
    </Card>
  );
}
