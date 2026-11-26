'use client';

import * as React from 'react';
import { alpha } from '@mui/material/styles';
import { Box, Card, Grid, Stack, Tooltip, Typography } from '@mui/material';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import { evaluationTypeConfig } from '@/config';
import { fmtScore, resultKey, TargetChip } from '@/components/score/MyResultCard';
import AppPagination from '@/components/common/AppPagination';
import FilterBar from '@/components/common/FilterBar';
import KpiCard from '@/components/common/KpiCard';
import SeriesRoundsBarChart, { type SeriesRoundBar } from '@/components/charts/SeriesRoundsBarChart';
import { SCORE_METHOD_LABEL } from '@/components/assignment/SeriesPicker';
import { cumulativeOf } from '@/components/score/SeriesRoundsCard';
import type { SeriesTargetScoreDto } from '@/models';
import type { AssignmentTargetReport, EvaluationAssignmentReport, EvaluationResultReport } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import PageSkeleton from '@/components/common/PageSkeleton';
import { softCard } from '@/theme/surfaces';

const SERIES_PER_PAGE = 5;

export interface SeriesProgressView {
  assignment: EvaluationAssignmentReport;
  target: AssignmentTargetReport;
  result?: EvaluationResultReport;
}

/** Small coloured dot + label — quieter than a chip. */
function Dot({ color, label, testId }: { color: string; label: string; testId?: string }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }} data-testid={testId}>
      <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      <Typography variant="caption" sx={{ fontWeight: 500, color: 'text.secondary' }}>{label}</Typography>
    </Stack>
  );
}

/** A round's score: raw points out of max (sum formulas) or percent (average formulas). */
type ScoreValue = { got: number; max: number | null };
function showValue(v: ScoreValue) {
  return v.max == null
    ? <>{fmtScore(v.got)}<Box component="span" sx={{ fontSize: 13, fontWeight: 500, color: 'text.secondary' }}>%</Box></>
    : <>{fmtScore(v.got)}<Box component="span" sx={{ ml: 0.5, fontSize: 13, fontWeight: 500, color: 'text.secondary' }}>/ {fmtScore(v.max)}</Box></>;
}

/** Small borderless KPI tile inside a series card. */
function MiniKpi({ label, value, extra, testId }: { label: string; value: React.ReactNode; extra?: React.ReactNode; testId: string }) {
  return (
    <Box sx={(theme) => ({ px: 1.75, py: 1.25, borderRadius: 1.5, bgcolor: alpha(theme.palette.text.primary, 0.04) })} data-testid={testId}>
      <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{label}</Typography>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline' }}>
        <Typography sx={{ fontSize: 20, fontWeight: 600, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }} data-testid={`${testId}-value`}>{value}</Typography>
        {extra && <Typography variant="caption" component="span" sx={{ fontWeight: 600, color: 'text.secondary' }}>{extra}</Typography>}
      </Stack>
    </Box>
  );
}

/** Whose results: everyone, the user, or one team (`GROUP:<entity id>`) — same as the results tab. */
type TargetMode = 'ALL' | 'STUDENT' | `GROUP:${string}`;

/**
 * The signed-in user's progress through each evaluation series they are in.
 * Same layout as the results tab: KPI row, filter bar, then one card per series
 * (and per self / team) with a tile per round and the running total.
 */
export default function SeriesProgressCard({ views, loading = false }: { views: SeriesProgressView[]; loading?: boolean }) {
  const [search, setSearch] = React.useState('');
  const [courseId, setCourseId] = React.useState('');
  const [mode, setMode] = React.useState<TargetMode>('ALL');
  const [progressFilter, setProgressFilter] = React.useState('all');
  const [pageState, setPageState] = React.useState({ key: '', page: 1 });

  const groups = new Map<string, SeriesProgressView[]>();
  for (const view of views) {
    const series = view.assignment.series;
    if (!series) continue;
    const key = `${series.id}|${view.target.entity_id}`;
    groups.set(key, [...(groups.get(key) ?? []), view]);
  }
  if (!groups.size && loading) return <PageSkeleton variant="report" header={false} label="กำลังโหลดความคืบหน้ารายครั้ง" />;
  if (!groups.size) {
    return (
      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, px: 2, textAlign: 'center' })}>
        <TimelineOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled' }} />
        <Typography sx={{ mt: 1, fontWeight: 600 }}>{loading ? 'กำลังโหลดความคืบหน้ารายครั้ง…' : 'ยังไม่มีงานประเมินแบบครั้ง'}</Typography>
        {!loading && <Typography variant="body2" color="text.secondary">เมื่อคุณหรือทีมของคุณอยู่ในชุดการประเมิน คะแนนแต่ละรอบและคะแนนสะสมจะแสดงที่นี่</Typography>}
      </Card>
    );
  }

  const rows = Array.from(groups.values()).map((list) => {
    const series = list[0].assignment.series!;
    const roundCount = Math.max(series.total_rounds ?? 0, ...list.map((v) => v.assignment.series!.round_no));
    const rounds = Array.from({ length: roundCount }, (_, i) => {
      const view = list.find((v) => v.assignment.series!.round_no === i + 1);
      const result = view?.result;
      return {
        round_no: i + 1,
        assignment_id: view?.assignment.id ?? `${series.id}-${i + 1}`,
        assignment_title: view?.assignment.title ?? `รอบที่ ${i + 1}`,
        weight: view?.assignment.series?.weight ?? null,
        score: result?.final_score ?? null,
        max_score: result?.max_score ?? null,
        score_percent: result?.score_percent ?? null,
        is_passed: result?.is_passed ?? null,
      };
    });
    const target: SeriesTargetScoreDto = {
      target_type: list[0].target.target_type === 'GROUP' ? 'group' : 'student', target_id: list[0].target.entity_id, target_code: list[0].target.code || null, target_name: list[0].target.name,
      score_method: series.score_method, total_rounds: roundCount, graded_rounds: rounds.filter((r) => r.score_percent != null).length, total_score: null, total_max_score: null, total_percent: null, rounds,
    };
    const runningAll = cumulativeOf(target, series.score_method);
    const running = runningAll.filter((v): v is number => v != null);
    const graded = rounds.filter((r) => r.score_percent != null);
    const latest = graded[graded.length - 1];
    const prev = graded[graded.length - 2];
    // sum formulas show raw points (got / max); average formulas show percent — as the series is set up
    const isSum = series.score_method === 'SUM' || series.score_method === 'WEIGHTED_SUM';
    // a round's own score is always shown as raw points out of its max (percent only when the API sends no raw score)
    const rawOf = (r: (typeof rounds)[number]): ScoreValue => (r.score != null && r.max_score ? { got: r.score, max: r.max_score } : { got: r.score_percent!, max: null });
    let runGot = 0;
    let runMax = 0;
    let runW = 0;
    const weighted = series.score_method === 'WEIGHTED_SUM' || series.score_method === 'WEIGHTED';
    const roundViews: SeriesRoundBar[] = rounds.map((r, i) => {
      const view = list.find((v) => v.assignment.series!.round_no === r.round_no);
      const done = r.score_percent != null;
      const w = weighted ? r.weight ?? 1 : 1;
      if (done) { runGot += (r.score ?? 0) * w; runMax += (r.max_score ?? 0) * w; runW += w; }
      const div = isSum ? 1 : runW || 1;
      return {
        label: `รอบ ${r.round_no}`, title: r.assignment_title, href: view ? `/score/my-scores/view/${encodeURIComponent(resultKey(view))}` : undefined, score: r.score_percent, running: done ? runningAll[i] ?? null : null, passed: r.is_passed, threshold: view?.assignment.pass_threshold ?? null,
        raw: { got: done ? r.score : null, max: r.max_score, running: done ? runGot / div : null, runningMax: done ? runMax / div : null },
      };
    });
    const best = graded.length ? graded.reduce((a, b) => (b.score_percent! > a.score_percent! ? b : a)) : null;
    return {
      key: `${series.id}|${list[0].target.entity_id}`,
      series, course: list[0].assignment.course, target: list[0].target, view: list[0], type: list[0].assignment.evaluation_type, rounds: roundViews,
      latest: latest ? { round_no: latest.round_no, value: rawOf(latest), delta: prev ? latest.score_percent! - prev.score_percent! : null } : null,
      best: best ? rawOf(best) : null,
      graded: target.graded_rounds,
      judged: rounds.filter((r) => r.is_passed != null).length,
      passed: rounds.filter((r) => r.is_passed === true).length,
      total: running.length ? running[running.length - 1] : null,
      isSum,
      // raw total for every formula: sum formulas add points up, average formulas average them
      totalRaw: graded.length && graded.every((r) => r.score != null && r.max_score) ? (() => {
        const w = (r: (typeof graded)[number]) => (series.score_method === 'WEIGHTED_SUM' || series.score_method === 'WEIGHTED' ? r.weight ?? 1 : 1);
        const got = graded.reduce((sum, r) => sum + (r.score ?? 0) * w(r), 0);
        const max = graded.reduce((sum, r) => sum + (r.max_score ?? 0) * w(r), 0);
        const div = isSum ? 1 : graded.reduce((sum, r) => sum + w(r), 0);
        return { got: got / div, max: max / div };
      })() : null,
    };
  });

  // courses with the latest activity first; one course at a time, like the results tab
  const latestOf = new Map<string, string>();
  for (const view of views) {
    const prev = latestOf.get(view.assignment.course.id) ?? '';
    if (view.assignment.series && view.assignment.due_at > prev) latestOf.set(view.assignment.course.id, view.assignment.due_at);
  }
  const courses = Array.from(new Map(rows.map((row) => [row.course.id, row.course])).values())
    .sort((a, b) => (latestOf.get(b.id) ?? '').localeCompare(latestOf.get(a.id) ?? ''));
  const course = courses.find((item) => item.id === courseId) ?? courses[0];
  const courseRows = rows.filter((row) => row.course.id === course?.id);
  const teams = Array.from(new Map(courseRows.filter((row) => row.target.target_type === 'GROUP')
    .map((row) => [`GROUP:${row.target.entity_id}` as TargetMode, row.target.name ?? 'ทีม'])).entries());
  const selected: TargetMode = mode === 'ALL' || mode === 'STUDENT' || teams.some(([key]) => key === mode) ? mode : 'ALL';
  const countOf = (m: TargetMode) => courseRows.filter((row) => m === 'ALL' || (m === 'STUDENT' ? row.target.target_type === 'STUDENT' : `GROUP:${row.target.entity_id}` === m)).length;
  const query = search.trim().toLocaleLowerCase('th');
  const shown = courseRows
    .filter((row) => selected === 'ALL' || (selected === 'STUDENT' ? row.target.target_type === 'STUDENT' : `GROUP:${row.target.entity_id}` === selected))
    .filter((row) => progressFilter === 'all' || (progressFilter === 'done' ? row.graded === row.rounds.length : row.graded < row.rounds.length))
    .filter((row) => !query || `${row.series.name} ${row.course.course_code} ${row.course.name} ${row.target.name}`.toLocaleLowerCase('th').includes(query))
    .sort((a, b) => a.course.course_code.localeCompare(b.course.course_code) || a.series.name.localeCompare(b.series.name, 'th'));
  const filterKey = `${query}|${course?.id}|${selected}|${progressFilter}`;
  const page = pageState.key === filterKey ? pageState.page : 1;
  const paged = shown.slice((page - 1) * SERIES_PER_PAGE, page * SERIES_PER_PAGE);
  const filtersActive = Boolean(search || selected !== 'ALL' || progressFilter !== 'all');

  const totalRounds = shown.reduce((s, r) => s + r.rounds.length, 0);
  const gradedRounds = shown.reduce((s, r) => s + r.graded, 0);
  const judgedRounds = shown.reduce((s, r) => s + r.judged, 0);
  const passedRounds = shown.reduce((s, r) => s + r.passed, 0);
  const totals = shown.map((r) => r.total).filter((v): v is number => v != null);
  const avgTotal = totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : null;
  const doneSeries = shown.filter((r) => r.graded === r.rounds.length).length;

  return (
    <Stack spacing={3}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-series-kpi-series" label="ชุดการประเมิน" value={shown.length} caption={`ประเมินครบแล้ว ${doneSeries} ชุด`} icon={LayersOutlinedIcon} color={ACCENT.violet} /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-series-kpi-rounds" label="รอบที่ประเมินแล้ว" value={`${gradedRounds}/${totalRounds}`} caption={totalRounds ? `คิดเป็น ${Math.round((gradedRounds / totalRounds) * 100)}% ของทุกรอบ` : 'ยังไม่มีรอบ'} icon={FactCheckOutlinedIcon} color={ACCENT.blue} /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-series-kpi-passed" label="ผ่านเกณฑ์" value={judgedRounds ? `${passedRounds}/${judgedRounds}` : '—'} caption="เฉพาะรอบที่มีเกณฑ์ตัดสิน" icon={EmojiEventsOutlinedIcon} color={ACCENT.green} /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-series-kpi-average" label="คะแนนสะสมเฉลี่ย" value={avgTotal == null ? '—' : `${avgTotal.toFixed(1)}%`} caption="เฉลี่ยจากทุกชุดที่แสดง" icon={InsightsOutlinedIcon} color={ACCENT.amber} /></Grid>
      </Grid>

      <FilterBar
        align="right"
        testId="my-scores-series"
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อชุด รหัสวิชา หรือชื่อทีม…', minWidth: 260 }}
        filters={[
          ...(courses.length > 1 ? [{ key: 'course', label: 'วิชา', value: course?.id ?? '', onChange: setCourseId, minWidth: 220, options: courses.map((item) => ({ value: item.id, label: `${item.course_code} ${item.name}` })) }] : []),
          { key: 'target', label: 'ผู้รับการประเมิน', value: selected, onChange: (value: string) => setMode(value as TargetMode), minWidth: 190, options: [{ value: 'ALL', label: `ทั้งหมด (${countOf('ALL')})` }, { value: 'STUDENT', label: `ตัวฉัน (${countOf('STUDENT')})` }, ...teams.map(([key, name]) => ({ value: key, label: `ทีม ${name} (${countOf(key)})` }))] },
          { key: 'progress', label: 'ความคืบหน้า', value: progressFilter, onChange: setProgressFilter, minWidth: 160, options: [{ value: 'all', label: 'ทั้งหมด' }, { value: 'ongoing', label: 'กำลังดำเนินการ' }, { value: 'done', label: 'ประเมินครบแล้ว' }] },
        ]}
        active={filtersActive}
        onReset={() => { setSearch(''); setMode('ALL'); setProgressFilter('all'); }}
      />

      <Stack spacing={2}>
        {paged.map((row) => {
          const complete = row.graded === row.rounds.length;
          const typeMeta = evaluationTypeConfig(row.type);
          return (
            <Card key={row.key} data-testid="my-scores-series-card" variant="outlined" sx={(theme) => ({ borderRadius: 2, borderColor: 'divider', overflow: 'hidden', ...theme.applyStyles('dark', { bgcolor: 'background.paper' }) })}>
              {/* header: name, course, who | cumulative score */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1.5, sm: 3 }} sx={{ px: { xs: 2, sm: 3 }, pt: 2.5, alignItems: { xs: 'stretch', sm: 'flex-start' }, justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, mb: 0.75 }}>
                    <Dot color={typeMeta.color} label={typeMeta.label} />
                    <Dot testId="my-scores-series-card-progress" color={complete ? ACCENT.green : ACCENT.amber} label={complete ? 'ประเมินครบแล้ว' : `กำลังดำเนินการ ${row.graded}/${row.rounds.length} รอบ`} />
                  </Stack>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.4 }} data-testid="my-scores-series-card-name">{row.series.name}</Typography>
                  <Stack direction="row" useFlexGap sx={{ mt: 0.25, flexWrap: 'wrap', columnGap: 1.5, alignItems: 'center' }}>
                    <Typography variant="caption" color="text.secondary" noWrap>
                      <Box component="span" sx={{ fontFamily: 'monospace', color: 'text.disabled' }}>{row.course.course_code}</Box>{' '}{row.course.name}
                    </Typography>
                    <TargetChip view={row.view} />
                  </Stack>
                </Box>
                <Box sx={(theme) => ({ textAlign: { xs: 'left', sm: 'right' }, flexShrink: 0, [theme.breakpoints.down('sm')]: { px: 1.75, py: 1.25, borderRadius: 1.5, bgcolor: alpha(theme.palette.text.primary, 0.04) } })}>
                  <Typography variant="caption" color="text.secondary">คะแนนรวมของชุด</Typography>
                  <Typography data-testid="my-scores-series-card-total" sx={{ fontSize: 30, fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.5, fontVariantNumeric: 'tabular-nums' }}>
                    {row.totalRaw ? <>{fmtScore(Number(row.totalRaw.got.toFixed(2)))}<Box component="span" sx={{ ml: 0.5, fontSize: 15, fontWeight: 500, color: 'text.secondary' }}>/ {fmtScore(Number(row.totalRaw.max.toFixed(2)))}</Box></> : row.total == null ? '—' : <>{fmtScore(row.total)}<Box component="span" sx={{ ml: 0.25, fontSize: 15, fontWeight: 500, color: 'text.secondary' }}>%</Box></>}
                  </Typography>
                  {row.totalRaw && row.total != null && <Typography variant="caption" color="text.disabled" sx={{ display: 'block' }}>คิดเป็น {fmtScore(row.total)}%</Typography>}
                  <Tooltip title="คิดจากรอบที่ประเมินแล้วเท่านั้น รอบที่ยังไม่ประเมินไม่นับเป็นศูนย์"><Typography variant="caption" color="text.disabled" sx={{ cursor: 'help' }}>{SCORE_METHOD_LABEL[row.series.score_method] ?? row.series.score_method}, ถึงรอบ {row.latest?.round_no ?? '—'}</Typography></Tooltip>
                </Box>
              </Stack>

              {/* mini KPI tiles */}
              <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1.25 }}>
                <MiniKpi testId="my-scores-series-card-latest" label="รอบล่าสุด" value={row.latest ? showValue(row.latest.value) : '—'} extra={row.latest?.delta != null && row.latest.delta !== 0 ? (
                  <Box component="span" sx={{ color: row.latest.delta > 0 ? ACCENT.green : ACCENT.red }}>{row.latest.delta > 0 ? '▲' : '▼'} {Math.abs(row.latest.delta).toFixed(1)}%</Box>
                ) : undefined} />
                <MiniKpi testId="my-scores-series-card-best" label="สูงสุด" value={row.best == null ? '—' : showValue(row.best)} />
                <MiniKpi testId="my-scores-series-card-passed" label="ผ่านเกณฑ์" value={row.judged ? `${row.passed}/${row.judged}` : '—'} extra={row.judged ? 'รอบ' : 'ไม่มีเกณฑ์'} />
                <MiniKpi testId="my-scores-series-card-graded" label="ประเมินแล้ว" value={`${row.graded}/${row.rounds.length}`} extra="รอบ" />
              </Box>

              {/* chart: bars in the type colour, running total as a grey line */}
              <Box sx={{ px: { xs: 0.5, sm: 2.5 }, pt: 1.5 }}>
                <SeriesRoundsBarChart rounds={row.rounds} color={typeMeta.color} height={220} raw={row.rounds.some((r) => r.raw?.max)} />
              </Box>
              <Stack direction="row" useFlexGap sx={{ px: { xs: 2, sm: 3 }, pb: 2, flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, justifyContent: 'center', alignItems: 'center' }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: typeMeta.color }} />
                  <Typography variant="caption" color="text.secondary">คะแนนรอบ</Typography>
                </Stack>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <Box sx={{ width: 14, height: 2.5, borderRadius: 1, bgcolor: ACCENT.violet }} />
                  <Typography variant="caption" color="text.secondary">คะแนนรวมถึงรอบนั้น</Typography>
                </Stack>
                {row.rounds.some((r) => r.threshold != null) && (
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 18, borderTop: `2.5px dashed ${ACCENT.green}` }} />
                    <Typography variant="caption" color="text.secondary">เกณฑ์ผ่าน</Typography>
                  </Stack>
                )}
              </Stack>
            </Card>
          );
        })}
        {!shown.length && (
          <Card data-testid="my-scores-series-empty" sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, textAlign: 'center' })}>
            <TimelineOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled' }} />
            <Typography sx={{ mt: 1, fontWeight: 600 }}>ไม่พบชุดการประเมิน</Typography>
            <Typography variant="body2" color="text.secondary">ลองเปลี่ยนคำค้นหาหรือตัวกรอง</Typography>
          </Card>
        )}
        {shown.length > 0 && <AppPagination testId="my-scores-series-pagination" page={page} pageSize={SERIES_PER_PAGE} total={shown.length} onPageChange={(next) => setPageState({ key: filterKey, page: next })} />}
      </Stack>
    </Stack>
  );
}
