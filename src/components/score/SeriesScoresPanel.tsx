'use client';

import { ToastMessage } from '@/components/common/AppToast';
import PanelHeading from '@/components/common/PanelHeading';
import LoadErrorState from '@/components/common/LoadErrorState';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Autocomplete, Box, Card, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, Radio, RadioGroup, Stack, TextField, Typography } from '@mui/material';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import Button from '@/components/common/Button';
import { alpha, useTheme, type Theme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import UserAvatar from '@/components/common/UserAvatar';
import ApexChart from '@/components/charts/ApexChart';
import { useChartPalette } from '@/components/charts/DashboardApexCharts';
import { SCORE_METHOD_LABEL } from '@/components/assignment/SeriesPicker';
import DataTable, { emptyLastSort, orderColumn } from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import KpiCard from '@/components/common/KpiCard';
import type { GridColDef } from '@mui/x-data-grid';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import { dataGridSx } from '@/theme/dataGrid';
import PageSkeleton from '@/components/common/PageSkeleton';
import type { EvaluationSeriesDto, SeriesTargetScoreDto } from '@/models';
import { listScores } from '@/services/evaluationSeriesService';
import { exportSeries, listSeries, type SeriesExportColumn } from '@/services/viewScoreService';
import { saveBlob } from '@/utils/studentImport';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { cacheSeries, cacheSeriesScores, selectViewScorePageCache } from '@/redux/slices/viewScoreSlice';
import { ACCENT } from '@/theme/accents';
import { STATUS_COLORS } from '@/config/theme/statuses';
import { softCard } from '@/theme/surfaces';
import { errorMessage } from '@/utils/errorMessage';
import EmptyState from '@/components/common/EmptyState';
import { CATEGORY_COLORS } from '@/config';

// pass/fail colours come from the shared status config, same as the overview tab
const PASS = STATUS_COLORS.result.PASSED;
const FAIL = STATUS_COLORS.result.FAILED;

/** Latest graded round against the first one (percentage points); null with fewer than two graded rounds. */
function progressOf(t: SeriesTargetScoreDto) {
  const rounds = gradedRounds(t);
  if (rounds.length < 2) return null;
  const first = rounds[0];
  const last = rounds[rounds.length - 1];
  return { first, last, change: Math.round((last.score_percent - first.score_percent) * 10) / 10 };
}
/** Series-level state of one target: pending (nothing graded), failed (any round failed), passed (all rounds graded and passed), partial (otherwise). */
function targetState(t: SeriesTargetScoreDto): 'pending' | 'failed' | 'passed' | 'partial' {
  if (!t.graded_rounds) return 'pending';
  if (t.rounds.some((r) => r.is_passed === false)) return 'failed';
  if (t.graded_rounds >= t.total_rounds && t.rounds.every((r) => r.is_passed !== false)) return 'passed';
  return 'partial';
}
/** Rounds that already have a score. */
const gradedRounds = (t: SeriesTargetScoreDto) => t.rounds.flatMap((r) => (r.score_percent == null ? [] : [{ ...r, score_percent: r.score_percent }]));
const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);

/** Average of the graded rounds: percent, and raw score / full score when every round has them. */
function averageOf(t: SeriesTargetScoreDto) {
  const rounds = gradedRounds(t);
  const mean = (values: (number | null)[]) => (values.some((v) => v == null) ? null : average(values as number[]));
  return { percent: average(rounds.map((r) => r.score_percent)), score: mean(rounds.map((r) => r.score)), max: mean(rounds.map((r) => r.max_score)) };
}

/**
 * Series tab of score/view-scores: pick a series (a group of round assignments,
 * e.g. 1 series = 4 rounds), then see the class average per round (the one chart)
 * and every target's score in each round plus the series total.
 */
export default function SeriesScoresPanel({ exportOpen, onExportClose, initialSeriesId = '' }: { exportOpen: boolean; onExportClose: () => void; /** ชุดที่เลือกไว้ตอนกลับมาจากหน้าเปรียบเทียบ */ initialSeriesId?: string }) {
  const router = useRouter();
  const theme = useTheme();
  const chart = useChartPalette();
  // series list and per-series scores live in redux — coming back to the page shows them at once
  const dispatch = useAppDispatch();
  const { series: cachedSeries, seriesScores: scores } = useAppSelector(selectViewScorePageCache);
  const series = cachedSeries ?? [];
  const [seriesError, setSeriesError] = React.useState('');
  // bumped by the retry buttons to re-run the loads below
  const [seriesAttempt, setSeriesAttempt] = React.useState(0);
  const [scoresAttempt, setScoresAttempt] = React.useState(0);
  const [selectedId, setSelectedId] = React.useState(initialSeriesId);
  const fetchedScores = React.useRef(new Set<string>());
  const [scoresError, setScoresError] = React.useState('');
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [courseId, setCourseId] = React.useState('');
  const [targetType, setTargetType] = React.useState('all');
  const [resultState, setResultState] = React.useState('all');

  // real data: the series list (GET /view-score/series)
  React.useEffect(() => {
    let active = true;
    listSeries()
      .then((items) => { if (active) { dispatch(cacheSeries(items)); setSeriesError(''); } })
      .catch((err: unknown) => { if (active) setSeriesError(errorMessage(err, 'โหลดชุดการประเมินไม่สำเร็จ')); });
    return () => { active = false; };
  }, [dispatch, seriesAttempt]);

  const list = series;
  // one picker, its options grouped by course (a course may have several series)
  const byCourse = Array.from(list.reduce((map, s) => map.set(s.course.id, [...(map.get(s.course.id) ?? []), s]), new Map<string, EvaluationSeriesDto[]>()).values())
    .sort((a, b) => (a[0].course.code ?? '').localeCompare(b[0].course.code ?? ''));
  // a series always belongs to one course: pick the course, then one of its series
  const wantedCourseId = courseId || list.find((s) => s.id === selectedId)?.course.id;
  const activeCourseId = byCourse.find((g) => g[0].course.id === wantedCourseId)?.[0].course.id ?? byCourse[0]?.[0].course.id ?? '';
  const seriesOptions = byCourse.find((g) => g[0].course.id === activeCourseId) ?? [];
  const current = seriesOptions.find((s) => s.id === selectedId) ?? seriesOptions[0];

  // real data: per-round scores of the selected series (GET /evaluation-series/:id/scores) —
  // fetched once per visit of the page; a cached copy shows meanwhile
  const currentId = current?.id;
  React.useEffect(() => {
    if (!currentId || fetchedScores.current.has(currentId)) return;
    fetchedScores.current.add(currentId);
    listScores(currentId)
      .then((items) => { dispatch(cacheSeriesScores({ id: currentId, items })); setScoresError(''); })
      .catch((err: unknown) => { fetchedScores.current.delete(currentId); setScoresError(errorMessage(err, 'โหลดคะแนนรายครั้งไม่สำเร็จ')); });
  }, [currentId, dispatch, scoresAttempt]);

  const targets = current ? scores[current.id] : undefined;
  // targets of any series, for the export dialog (cache, or GET /evaluation-series/:id/scores)
  const loadTargets = React.useCallback(async (id: string): Promise<SeriesTargetScoreDto[]> => {
    if (scores[id]) return scores[id];
    const items = await listScores(id);
    fetchedScores.current.add(id);
    dispatch(cacheSeriesScores({ id, items }));
    return items;
  }, [dispatch, scores]);
  // filters (client side — the whole series is loaded at once)
  const q = search.trim().toLocaleLowerCase('th');
  const allTargets = targets ?? [];
  const filteredTargets = allTargets.filter((t) =>
    (!q || `${t.target_name ?? ''} ${t.target_code ?? ''}`.toLocaleLowerCase('th').includes(q))
    && (targetType === 'all' || t.target_type === targetType)
    && (resultState === 'all' || targetState(t) === resultState));
  const sortedTargets = [...filteredTargets].sort((a, b) => emptyLastSort('asc')(a.target_name, b.target_name));
  const roundCount = Math.max(current?.total_rounds ?? 0, ...allTargets.map((t) => t.rounds.length));
  const roundAverages = Array.from({ length: roundCount }, (_, i) => average(filteredTargets.flatMap((t) => (t.rounds[i]?.score_percent == null ? [] : [t.rounds[i].score_percent as number]))));
  const roundPass = Array.from({ length: roundCount }, (_, i) => filteredTargets.filter((t) => t.rounds[i]?.is_passed === true).length);
  const roundFail = Array.from({ length: roundCount }, (_, i) => filteredTargets.filter((t) => t.rounds[i]?.is_passed === false).length);
  const filtersActive = Boolean(search || targetType !== 'all' || resultState !== 'all');

  // KPIs of the filtered targets
  const scored = filteredTargets.filter((t) => t.total_percent != null);
  const avgTotal = average(scored.map((t) => t.total_percent as number));
  const passedCount = filteredTargets.filter((t) => targetState(t) === 'passed').length;
  const failedCount = filteredTargets.filter((t) => targetState(t) === 'failed').length;
  const passRate = passedCount + failedCount ? Math.round((passedCount / (passedCount + failedCount)) * 100) : null;

  const chartOptions = React.useMemo<ApexOptions>(() => ({
    chart: { type: 'bar', background: 'transparent', fontFamily: theme.typography.fontFamily ?? 'inherit', toolbar: { show: false }, zoom: { enabled: false } },
    colors: [chart.score.value],
    plotOptions: { bar: { columnWidth: '46%', borderRadius: 5, borderRadiusApplication: 'end', dataLabels: { position: 'top' } } },
    dataLabels: { enabled: true, offsetY: -20, formatter: (v) => (v == null ? '' : `${Number(v).toFixed(1)}%`), style: { colors: [chart.textPrimary], fontSize: '12px', fontWeight: 600 } },
    grid: { borderColor: chart.grid, strokeDashArray: 5, padding: { top: 12 } },
    xaxis: { title: { text: 'รอบการประเมิน', style: { color: chart.textSecondary, fontSize: '11px', fontWeight: 500 } }, categories: roundAverages.map((_, i) => `รอบ ${i + 1}`), labels: { style: { colors: chart.textSecondary, fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { title: { text: 'คะแนนเฉลี่ย (%)', style: { color: chart.textSecondary, fontSize: '11px', fontWeight: 500 } }, min: 0, max: 100, tickAmount: 4, labels: { formatter: (v) => `${Math.round(v)}`, style: { colors: chart.textSecondary, fontSize: '10px' } } },
    tooltip: { theme: chart.mode, y: { formatter: (v) => (v == null ? 'ยังไม่ประเมิน' : `เฉลี่ย ${Number(v).toFixed(1)}%`) } },
    noData: { text: 'ยังไม่มีคะแนน' },
    theme: { mode: chart.mode },
  }), [chart, roundAverages, theme.typography.fontFamily]);

  const passOptions = React.useMemo<ApexOptions>(() => ({
    chart: { type: 'bar', stacked: true, background: 'transparent', fontFamily: theme.typography.fontFamily ?? 'inherit', toolbar: { show: false }, zoom: { enabled: false } },
    colors: [chart.status.done, chart.status.critical],
    plotOptions: { bar: { columnWidth: '50%', borderRadius: 4, borderRadiusApplication: 'end', borderRadiusWhenStacked: 'last' } },
    dataLabels: { enabled: false },
    legend: { position: 'bottom', fontSize: '12px', labels: { colors: chart.textSecondary }, markers: { size: 5 } },
    grid: { borderColor: chart.grid, strokeDashArray: 5 },
    xaxis: { title: { text: 'รอบการประเมิน', style: { color: chart.textSecondary, fontSize: '11px', fontWeight: 500 } }, categories: Array.from({ length: roundCount }, (_, i) => `รอบ ${i + 1}`), labels: { style: { colors: chart.textSecondary, fontSize: '12px' } }, axisBorder: { show: false }, axisTicks: { show: false } },
    yaxis: { title: { text: 'จำนวนผู้รับการประเมิน', style: { color: chart.textSecondary, fontSize: '11px', fontWeight: 500 } }, forceNiceScale: true, labels: { formatter: (v) => `${Math.round(v)}`, style: { colors: chart.textSecondary, fontSize: '10px' } } },
    tooltip: { theme: chart.mode, y: { formatter: (v) => `${v} ราย` } },
    noData: { text: 'ยังไม่มีคะแนน' },
    theme: { mode: chart.mode },
  }), [chart, roundCount, theme.typography.fontFamily]);

  const columns = React.useMemo<GridColDef<SeriesTargetScoreDto>[]>(() => [
    orderColumn<SeriesTargetScoreDto>(),
    {
      field: 'target_name', headerName: 'ผู้ถูกประเมิน', flex: 1, minWidth: 240, getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.target_name,
      renderCell: ({ row }) => {
        const tone = row.target_type === 'group' ? CATEGORY_COLORS.group : ACCENT.blue;
        return (
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }} data-testid="series-scores-row">
            <UserAvatar name={row.target_name} color={tone} size={34}>{row.target_type === 'group' ? <GroupsOutlinedIcon sx={{ fontSize: 19 }} /> : undefined}</UserAvatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 500 }} data-testid="series-scores-row-name">{row.target_name ?? '-'}</Typography>
              <Typography variant="caption" color="text.secondary">{row.target_type === 'group' ? 'กลุ่ม' : `รายบุคคล ${row.target_code ?? ''}`}</Typography>
            </Box>
          </Stack>
        );
      },
    },
    ...Array.from({ length: roundCount }, (_, i): GridColDef<SeriesTargetScoreDto> => ({
      field: `round_${i}`, headerName: `รอบ ${i + 1}`, width: 116, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.rounds[i]?.score_percent,
      renderCell: ({ row }) => <Box data-testid={`series-scores-row-round-${i + 1}`}><RoundScore round={row.rounds[i]} /></Box>,
    })),
    {
      field: 'average', headerName: 'คะแนนเฉลี่ย', width: 125, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => averageOf(row).percent,
      renderCell: ({ row }) => {
        const { percent, score, max } = averageOf(row);
        return (
          <Stack spacing={0.5} sx={{ alignItems: 'center' }} data-testid="series-scores-row-average">
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', color: percent == null ? 'text.disabled' : 'text.primary' }}>{percent == null ? '-' : `${percent.toFixed(1)}%`}</Typography>
            <RawScore score={score} max={max} />
          </Stack>
        );
      },
    },
    {
      // latest graded round against the first one, in percentage points
      field: 'progress_change', headerName: 'พัฒนาการ', width: 130, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => progressOf(row)?.change,
      renderCell: ({ row }) => {
        const progress = progressOf(row);
        if (!progress) return <Typography variant="body2" color="text.disabled">-</Typography>;
        const { first, last, change } = progress;
        return (
          <Stack spacing={0.5} sx={{ alignItems: 'center' }} data-testid="series-scores-row-change">
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600, color: change > 0 ? PASS : change < 0 ? FAIL : 'text.primary' }}>{change > 0 ? '+' : ''}{change.toFixed(1)}%</Typography>
            <Typography variant="caption" color="text.secondary" noWrap>รอบ {first.round_no} → {last.round_no}</Typography>
          </Stack>
        );
      },
    },
    {
      field: 'total_percent', headerName: 'คะแนนรวม', width: 120, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.total_percent,
      renderCell: ({ row }) => (
        <Stack spacing={0.5} sx={{ alignItems: 'center' }} data-testid="series-scores-row-total">
          <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.primary' }}>{row.total_percent == null ? '-' : `${row.total_percent.toFixed(1)}%`}</Typography>
          <RawScore score={row.total_score} max={row.total_max_score} />
        </Stack>
      ),
    },
    {
      field: 'graded_rounds', headerName: 'ความคืบหน้า', width: 140, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.graded_rounds,
      renderCell: ({ row }) => (
        <Stack spacing={0.5} sx={{ alignItems: 'center' }}>
          <Stack direction="row" spacing={0.4}>{Array.from({ length: row.total_rounds }, (_, j) => <Box key={j} sx={{ width: 14, height: 5, borderRadius: 99, bgcolor: row.rounds[j]?.score_percent != null ? ACCENT.violet : alpha(ACCENT.violet, 0.18) }} />)}</Stack>
          <Typography variant="caption" color="text.secondary" data-testid="series-scores-row-progress">{row.graded_rounds}/{row.total_rounds} รอบ</Typography>
        </Stack>
      ),
    },
  ], [roundCount]);

  // first load of this tab (series list, then the first series' scores): skeleton, like a page load
  const firstLoad = (cachedSeries === null && !seriesError)
    || (Boolean(current) && !targets && !scoresError && Object.keys(scores).length === 0);
  const seriesFailed = Boolean(seriesError) && !list.length;
  const retrySeries = () => { setSeriesError(''); setSeriesAttempt((n) => n + 1); };
  const cardSx = (t: Theme) => ({ ...softCard(t), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%' });
  return (
    <Stack spacing={3}>
      {firstLoad ? <PageSkeleton filter={{ fields: 4 }} variant="analytics" header={false} label="กำลังโหลดชุดการประเมิน" /> : (<>
      {seriesError && <ToastMessage message={seriesError} />}
      {scoresError && <ToastMessage message={scoresError} />}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-scores-kpi-targets" label="ผู้ถูกประเมินทั้งหมด" value={targets ? filteredTargets.length : '-'} icon={PeopleAltOutlinedIcon} color={ACCENT.violet} caption={`${scored.length} รายมีคะแนนแล้ว`} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-scores-kpi-average" label="คะแนนรวมเฉลี่ย" value={avgTotal == null ? '-' : `${avgTotal.toFixed(1)}%`} icon={QueryStatsOutlinedIcon} color={ACCENT.violet} caption={current ? `คิดแบบ${SCORE_METHOD_LABEL[current.score_method] ?? current.score_method}` : 'ยังไม่ได้เลือกชุด'} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-scores-kpi-pass-rate" label="อัตราผ่าน" value={passRate == null ? '-' : `${passRate}%`} icon={TaskAltOutlinedIcon} color={PASS} caption={`ผ่าน ${passedCount} ราย ไม่ผ่าน ${failedCount} ราย`} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-scores-kpi-rounds" label="ประเมินแล้ว" value={current ? `${current.round_count}/${current.total_rounds ?? '-'} รอบ` : '-'} icon={HourglassBottomOutlinedIcon} color={ACCENT.amber} caption={current?.name ?? 'ยังไม่มีชุดการประเมิน'} /></Grid>
      </Grid>

      <Card sx={(t) => ({ ...softCard(t), borderRadius: 2, p: 2.5, '& [data-filter-bar] > .MuiBox-root, & [data-filter-bar] .MuiFormControl-root': { flex: { md: '1 1 0' }, minWidth: { md: 0 } }, '& [data-filter-bar] .MuiFormControl-root:first-of-type': { flexGrow: { md: 1.6 } }, '& [data-filter-bar] > .MuiBox-root > .MuiButton-root:last-child': { mr: { md: -1.5 } } })}>
        <FilterBar
          disableCard
          testId="series-scores"
          search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อหรือรหัสผู้ถูกประเมิน…' }}
          filters={[
            { key: 'course', label: 'วิชา', value: activeCourseId, onChange: (v) => { setCourseId(v); setSelectedId(''); }, minWidth: 180, options: [...byCourse.map((g) => ({ value: g[0].course.id, label: `${g[0].course.code ?? ''} — ${g[0].course.name}` }))] },
            { key: 'series', label: 'ชุดการประเมิน', value: current?.id ?? '', onChange: setSelectedId, minWidth: 200, options: seriesOptions.map((s) => ({ value: s.id, label: s.name })) },
            { key: 'target', label: 'ผู้ถูกประเมิน', value: targetType, onChange: setTargetType, minWidth: 145, options: [{ value: 'all', label: 'ทุกประเภท' }, { value: 'student', label: 'รายบุคคล' }, { value: 'group', label: 'กลุ่ม' }] },
            { key: 'result', label: 'ผลลัพธ์', value: resultState, onChange: setResultState, minWidth: 135, options: [{ value: 'all', label: 'ทุกผลลัพธ์' }, { value: 'passed', label: 'ผ่านเกณฑ์' }, { value: 'failed', label: 'ไม่ผ่านเกณฑ์' }, { value: 'partial', label: 'ประเมินยังไม่ครบ' }, { value: 'pending', label: 'รอผล' }] },
          ]}
          active={filtersActive}
          onReset={() => { setSearch(''); setTargetType('all'); setResultState('all'); }}
        />
      </Card>

      {(
        <>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <Card sx={cardSx}>
                <PanelHeading eyebrow="แนวโน้ม" title="คะแนนเฉลี่ยแต่ละรอบ" caption="เฉลี่ยจากผู้ถูกประเมินที่มีคะแนนในรอบนั้น" />
                {current
                  ? <ApexChart type="bar" options={chartOptions} series={[{ name: 'คะแนนเฉลี่ย', data: roundAverages.map((v) => (v == null ? null : Math.round(v * 10) / 10)) }]} height={300} width="100%" />
                  : <Box sx={{ minHeight: 300, display: 'flex', mt: 1 }}>{seriesFailed ? <LoadErrorState fill size="sm" onRetry={retrySeries} testId="series-scores-load-error" /> : <EmptyState fill size="sm" testId="series-scores-empty" icon={TimelineOutlinedIcon} title="ยังไม่มีชุดการประเมิน" description="งานที่ไม่อยู่ในชุดดูได้ที่แท็บภาพรวมงานประเมิน" />}</Box>}
              </Card>
            </Grid>
            <Grid size={{ xs: 12, lg: 4 }}>
              <Card sx={cardSx}>
                <PanelHeading eyebrow="ผลการประเมิน" title="ผ่าน/ไม่ผ่านแต่ละรอบ" caption="จำนวนผู้ถูกประเมินตามผลในแต่ละรอบ" />
                {current
                  ? <ApexChart type="bar" options={passOptions} series={[{ name: 'ผ่านเกณฑ์', data: roundPass }, { name: 'ไม่ผ่านเกณฑ์', data: roundFail }]} height={300} width="100%" />
                  : <Box sx={{ minHeight: 300, display: 'flex', mt: 1 }}>{seriesFailed ? <LoadErrorState fill size="sm" onRetry={retrySeries} /> : <EmptyState fill size="sm" icon={TaskAltOutlinedIcon} title="ยังไม่มีผลการประเมิน" />}</Box>}
              </Card>
            </Grid>
          </Grid>

          <Card sx={(t) => ({ ...softCard(t), borderRadius: 2, p: { xs: 2, sm: 3 } })}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mb: 2, justifyContent: 'space-between', alignItems: { md: 'flex-end' } }}>
              <Box>
                <PanelHeading eyebrow="รายผู้ถูกประเมิน" title="คะแนนแต่ละรอบ" caption={current ? `กดที่แถวเพื่อเปรียบเทียบแต่ละรอบ กดหัวคอลัมน์เพื่อเรียงลำดับ คะแนนรวมคิดแบบ${SCORE_METHOD_LABEL[current.score_method] ?? current.score_method}` : undefined} />
              </Box>
              <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
                <LegendDot color={PASS} label="ผ่านเกณฑ์" />
                <LegendDot color={FAIL} label="ไม่ผ่านเกณฑ์" />
                <Typography variant="caption" color="text.secondary">— ยังไม่ประเมิน</Typography>
              </Stack>
            </Stack>
            <DataTable<SeriesTargetScoreDto>
              key={current?.id ?? 'none'}
              testId="series-scores-table"
              rows={current ? sortedTargets : []}
              columns={columns}
              initialState={{ sorting: { sortModel: [{ field: 'target_name', sort: 'asc' }] } }}
              getRowId={(row) => `${row.target_type}-${row.target_id}`}
              onRowClick={({ row }) => { if (current) router.push(`/score/view-scores/view/series/${encodeURIComponent(current.id)}/${encodeURIComponent(row.target_id)}`); }}
              loading={Boolean(current) && !targets && !scoresError}
              loadError={seriesFailed ? seriesError : targets || !current ? undefined : scoresError} onRetry={seriesFailed ? retrySeries : () => { setScoresError(''); setScoresAttempt((n) => n + 1); }}
              rowHeight={76}
              pageSizeOptions={[10, 25, 50]}
              noRowsLabel={scoresError ? 'โหลดคะแนนไม่สำเร็จ' : filtersActive ? 'ไม่พบผู้ถูกประเมินที่ตรงกับเงื่อนไขการค้นหา' : current ? 'ยังไม่มีผู้ถูกประเมินในชุดนี้' : 'ยังไม่มีชุดการประเมิน'}
              sx={(t) => ({
                ...dataGridSx(t),
                minHeight: 475,
                '& .MuiDataGrid-columnHeaderTitle': { color: t.palette.primary.main, fontWeight: 600 },
                '& .MuiDataGrid-columnHeader': { backgroundColor: alpha(t.palette.primary.main, 0.08), px: 2 },
                '& .MuiDataGrid-cell': { borderBottom: 'none', display: 'flex', alignItems: 'center', lineHeight: 'normal', px: 2 },
                '& .MuiDataGrid-row:not(:last-of-type)': { borderBottom: '1px solid', borderColor: 'divider' },
                '& .MuiDataGrid-cell--textCenter': { justifyContent: 'center' },
                '& .MuiDataGrid-footerContainer': { borderTop: '1px solid', borderColor: 'divider', px: 1 },
              })}
            />
          </Card>
        </>
      )}

      </>)}

      <SeriesExportDialog
        open={exportOpen}
        onClose={onExportClose}
        groups={byCourse}
        initialSeriesId={current?.id ?? ''}
        loadTargets={loadTargets}
        exporting={exporting}
        error={exportError}
        onExport={async (series, targetIds, columns) => {
          setExporting(true);
          setExportError('');
          try {
            const blob = await exportSeries(series.id, { target_ids: targetIds, columns });
            saveBlob(blob, `series-${series.code}-${new Date().toISOString().slice(0, 10)}.xlsx`);
            onExportClose();
          } catch (err) {
            setExportError(errorMessage(err, 'ส่งออกไฟล์ไม่สำเร็จ'));
          } finally {
            setExporting(false);
          }
        }}
      />
    </Stack>
  );
}

const SERIES_COLUMNS: { value: SeriesExportColumn; label: string; hint: string }[] = [
  { value: 'target', label: 'ข้อมูลผู้ถูกประเมิน', hint: 'ประเภท, รหัส' },
  { value: 'rounds', label: 'คะแนนแต่ละรอบ', hint: 'รอบ 1, 2, 3 … (สีเขียว/แดงตามผลผ่าน)' },
  { value: 'total', label: 'คะแนนรวม', hint: 'ตามวิธีคิดของชุดการประเมิน' },
  { value: 'progress', label: 'ความคืบหน้า', hint: 'ประเมินแล้วกี่รอบ' },
];

/** Choose the series, who and what goes into its Excel file — all inside the dialog. */
function SeriesExportDialog({ open, onClose, groups, initialSeriesId, loadTargets, exporting, error, disabledReason, onExport }: {
  open: boolean; onClose: () => void; groups: EvaluationSeriesDto[][]; initialSeriesId: string;
  loadTargets: (id: string) => Promise<SeriesTargetScoreDto[]>; exporting: boolean; error: string; disabledReason?: string;
  onExport: (series: EvaluationSeriesDto, targetIds: string[] | undefined, columns: SeriesExportColumn[]) => void;
}) {
  const [seriesId, setSeriesId] = React.useState('');
  const [targets, setTargets] = React.useState<{ id: string; list: SeriesTargetScoreDto[] } | null>(null);
  const [pickAll, setPickAll] = React.useState(true);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [search, setSearch] = React.useState('');
  const [columns, setColumns] = React.useState<SeriesExportColumn[]>(SERIES_COLUMNS.map((c) => c.value));

  const all = groups.flat();
  const chosenId = seriesId || initialSeriesId;
  const series = all.find((s) => s.id === chosenId);
  // the chosen series' targets, fetched when the dialog shows another series
  React.useEffect(() => {
    if (!open || !chosenId || targets?.id === chosenId) return;
    let active = true;
    loadTargets(chosenId).then((list) => { if (active) setTargets({ id: chosenId, list }); }).catch(() => { if (active) setTargets({ id: chosenId, list: [] }); });
    return () => { active = false; };
  }, [chosenId, loadTargets, open, targets?.id]);

  const list = targets?.id === chosenId ? targets.list : null;
  const q = search.trim().toLocaleLowerCase('th');
  const visible = (list ?? []).filter((t) => !q || `${t.target_name ?? ''} ${t.target_code ?? ''}`.toLocaleLowerCase('th').includes(q));
  const count = pickAll ? list?.length ?? 0 : picked.length;
  const box = { mb: 2, p: 1.75, borderRadius: 2, bgcolor: alpha(ACCENT.violet, 0.04), border: '1px solid', borderColor: alpha(ACCENT.violet, 0.12) };

  return (
    <Dialog open={open} onClose={exporting ? undefined : onClose} data-testid="series-export-dialog" maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
      <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>ส่งออกคะแนนรายครั้งเป็น Excel</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>เลือกได้ทั้งหมดในหน้าต่างนี้, ชื่อผู้ถูกประเมินใส่ให้เสมอ</Typography>

        <Box sx={box}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>1. ชุดการประเมิน</Typography>
          <SeriesPicker groups={groups} value={chosenId} onChange={(id) => { setSeriesId(id); setPicked([]); setPickAll(true); setSearch(''); }} testId="series-export-series-input" />
        </Box>

        <Box sx={box}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>2. ผู้ถูกประเมิน</Typography>
          <RadioGroup value={pickAll ? 'all' : 'pick'} onChange={(event) => setPickAll(event.target.value === 'all')}>
            <FormControlLabel value="all" data-testid="series-export-targets-all-radio" control={<Radio size="small" />} label={`ทุกคนในชุด${list ? ` (${list.length})` : ''}`} />
            <FormControlLabel value="pick" data-testid="series-export-targets-pick-radio" control={<Radio size="small" />} label="เลือกเอง" />
          </RadioGroup>
          {!pickAll && (
            <Box sx={{ mt: 1 }}>
              <TextField fullWidth size="small" placeholder="ค้นหาชื่อหรือรหัส…" value={search} onChange={(event) => setSearch(event.target.value)} slotProps={{ htmlInput: { 'data-testid': 'series-export-targets-search-input' } }} />
              <Stack direction="row" spacing={1} sx={{ my: 0.75 }}>
                <Button size="sm" variant="ghost" data-testid="series-export-targets-select-visible-button" onClick={() => setPicked(Array.from(new Set([...picked, ...visible.map((t) => t.target_id)])))}>เลือกทั้งหมดที่แสดง</Button>
                <Button size="sm" variant="ghost" data-testid="series-export-targets-clear-button" onClick={() => setPicked([])}>ล้าง</Button>
              </Stack>
              <Box sx={{ maxHeight: 200, overflowY: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1.5, px: 1 }}>
                {!list ? <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>กำลังโหลด…</Typography>
                  : visible.map((t) => (
                    <FormControlLabel key={t.target_id} sx={{ display: 'flex' }} data-testid="series-export-target-option" control={<Checkbox size="small" checked={picked.includes(t.target_id)} onChange={() => setPicked((current) => (current.includes(t.target_id) ? current.filter((id) => id !== t.target_id) : [...current, t.target_id]))} slotProps={{ input: { 'data-testid': 'series-export-target-checkbox' } as React.InputHTMLAttributes<HTMLInputElement> }} />}
                      label={<Typography variant="body2">{t.target_name ?? '-'}{t.target_code ? <Typography component="span" variant="caption" color="text.secondary">, {t.target_code}</Typography> : null}</Typography>} />
                  ))}
              </Box>
            </Box>
          )}
        </Box>

        <Box sx={{ ...box, mb: 0 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>3. ข้อมูลในแต่ละแถว</Typography>
          {SERIES_COLUMNS.map((column) => (
            <FormControlLabel key={column.value} sx={{ display: 'flex' }} control={<Checkbox size="small" checked={columns.includes(column.value)} onChange={() => setColumns((current) => (current.includes(column.value) ? current.filter((c) => c !== column.value) : [...current, column.value]))} slotProps={{ input: { 'data-testid': `series-export-column-${column.value}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }} />}
              label={<Box sx={{ py: 0.25 }}><Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.3 }}>{column.label}</Typography><Typography variant="caption" color="text.secondary">{column.hint}</Typography></Box>} />
          ))}
        </Box>
        {error && <ToastMessage message={error} position="top-center" />}
        {disabledReason && <Alert severity="info" sx={{ mt: 2 }}>{disabledReason}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>{count} รายการ</Typography>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} disabled={exporting} data-testid="series-export-cancel-button">ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} startIcon={FileDownloadOutlinedIcon} loading={exporting} disabled={Boolean(disabledReason) || !series || count === 0} data-testid="series-export-confirm-button" onClick={() => series && onExport(series, pickAll ? undefined : picked, columns)}>ส่งออก</Button>
      </DialogActions>
    </Dialog>
  );
}

/** One round's score as a soft pill: green = passed, red = not passed, dash = not graded yet. */
const fmtRaw = (value: number) => value.toLocaleString('th-TH', { maximumFractionDigits: 2 });

/** คะแนนดิบ/คะแนนเต็ม, ไม่มีคะแนนเต็ม (เกณฑ์แบบรวมไม่จำกัด) แสดงเฉพาะคะแนน */
export function RawScore({ score, max }: { score: number | null; max: number | null }) {
  if (score == null) return null;
  return (
    <Typography variant="caption" color="text.secondary" noWrap sx={{ fontVariantNumeric: 'tabular-nums' }}>
      {fmtRaw(score)}{max != null && `/${fmtRaw(max)}`}
    </Typography>
  );
}

/** คะแนนหนึ่งช่องในตาราง: เปอร์เซ็นต์บนพื้นสีตามผล และคะแนนดิบ/คะแนนเต็มด้านล่าง */
export function ScorePill({ percent, score, max, passed }: { percent: number | null; score: number | null; max: number | null; passed: boolean | null }) {
  if (percent == null) return score == null ? <Typography variant="body2" color="text.disabled">-</Typography> : <RawScore score={score} max={max} />;
  const color = passed === false ? FAIL : passed ? PASS : ACCENT.slate;
  return (
    <Stack spacing={0.5} sx={{ alignItems: 'center' }}>
      <Box component="span" sx={{ display: 'inline-block', minWidth: 52, px: 1, py: 0.35, borderRadius: 1.5, bgcolor: alpha(color, 0.1), color, fontWeight: 600, fontSize: 13.5, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
        {percent.toFixed(1)}%
      </Box>
      <RawScore score={score} max={max} />
    </Stack>
  );
}

function RoundScore({ round }: { round?: SeriesTargetScoreDto['rounds'][number] }) {
  return <ScorePill percent={round?.score_percent ?? null} score={round?.score ?? null} max={round?.max_score ?? null} passed={round?.is_passed ?? null} />;
}

export function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: alpha(color, 0.85) }} />
      <Typography variant="caption" color="text.secondary">{label}</Typography>
    </Stack>
  );
}

/** Searchable series picker — options grouped by course; type a series name, course code or course name. */
function SeriesPicker({ groups, value, onChange, sx, testId }: { groups: EvaluationSeriesDto[][]; value: string; onChange: (id: string) => void; sx?: object; testId?: string }) {
  const options = groups.flat();
  const selected = options.find((s) => s.id === value) ?? null;
  return (
    <Autocomplete
      size="small"
      options={options}
      value={selected}
      onChange={(_, next) => next && onChange(next.id)}
      groupBy={(option) => `${option.course.code ?? ''} ${option.course.name}`}
      getOptionLabel={(option) => option.name}
      isOptionEqualToValue={(a, b) => a.id === b.id}
      filterOptions={(list, { inputValue }) => {
        const q = inputValue.trim().toLocaleLowerCase('th');
        return !q ? list : list.filter((s) => `${s.name} ${s.code} ${s.course.code ?? ''} ${s.course.name}`.toLocaleLowerCase('th').includes(q));
      }}
      renderOption={(props, option) => {
        const { key, ...rest } = props;
        return (
          <li key={key} {...rest} data-testid="select-option">
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{option.name}</Typography>
              <Typography variant="caption" color="text.secondary">ประเมินแล้ว {option.round_count}/{option.total_rounds ?? '-'} รอบ</Typography>
            </Box>
          </li>
        );
      }}
      noOptionsText="ไม่พบชุดการประเมิน"
      disableClearable={Boolean(selected)}
      renderInput={(params) => <TextField {...params} slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'data-testid': testId } }} label="ชุดการประเมิน" placeholder="พิมพ์ชื่อชุด รหัสวิชา หรือชื่อวิชา…" />}
      sx={{ minWidth: 280, ...sx }}
    />
  );
}
