'use client';

import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import { isSubmitted, resultStateFor } from '@/models/scoreReport.model';
import { Box, Card, Grid, Stack, Tab, Tabs, Typography } from '@mui/material';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import KpiCard from '@/components/common/KpiCard';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import FilterBar from '@/components/common/FilterBar';
import ScoreTrendChart from '@/components/charts/ScoreTrendChart';
import CategoryBarChart from '@/components/charts/CategoryBarChart';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import SeriesProgressCard from '@/components/score/SeriesProgressCard';
import KeepMountedTabPanels from '@/components/common/KeepMountedTabPanels';
import AppPagination from '@/components/common/AppPagination';
import ViewModeToggle, { type ViewMode } from '@/components/common/ViewModeToggle';
import MyResultTable from '@/components/score/MyResultTable';
import { ResultCard, fmtScore, mean, deadlineText, resultKey, type TargetResultView } from '@/components/score/MyResultCard';
import { useScoreReport } from '@/components/score/useScoreReport';
import { fromReportAssignment } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { evaluationTypeConfig } from '@/config';
import { softCard } from '@/theme/surfaces';
import {
  EVALUATION_TYPE_META,
  targetInAssignment,
} from '@/models/scoreReport.model';
import EmptyState from '@/components/common/EmptyState';

/** Results per page: 3 × 3 cards, or 10 list rows. */
const CARDS_PER_PAGE = 9;
const ROWS_PER_PAGE = 10;

/**
 * The list's filters, tab and page — kept while the user opens a result's page and
 * comes back, so they land where they were (client navigation only; a reload starts fresh).
 */
/** Whose results: everyone ('ALL'), the user ('STUDENT') or one team (`GROUP:<entity id>`). */
type TargetMode = 'ALL' | 'STUDENT' | `GROUP:${string}`;
const shortDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' });

const listMemory = {
  targetMode: 'ALL' as TargetMode,
  search: '',
  courseId: '',
  evaluationType: 'all',
  status: 'all',
  tab: 'results' as 'results' | 'series',
  sortBy: 'latest' as 'latest' | 'high' | 'low',
  pageState: { key: '', page: 0 },
  viewMode: 'card' as ViewMode,
};

export default function MyScoresPage() {
  // GET /view-score/my — the signed-in user's own results and their groups'
  const { assignments: reportAssignments, loading: reportLoading, error: loadError } = useScoreReport('mine');
  const report = React.useMemo(() => ({ assignments: reportAssignments.map(fromReportAssignment) }), [reportAssignments]);
  const loading = reportLoading;
  const [targetMode, setTargetMode] = React.useState<TargetMode>(listMemory.targetMode);
  const [search, setSearch] = React.useState(listMemory.search);
  const [courseId, setCourseId] = React.useState(listMemory.courseId);
  const [evaluationType, setEvaluationType] = React.useState(listMemory.evaluationType);
  const [status, setStatus] = React.useState(listMemory.status);
  // list pagination (same page sizes as the tables on the other pages); back to page 1 whenever the filters change
  const [tab, setTab] = React.useState<'results' | 'series'>(listMemory.tab);
  const [sortBy, setSortBy] = React.useState<'latest' | 'high' | 'low'>(listMemory.sortBy);
  const [pageState, setPageState] = React.useState(listMemory.pageState);
  const [viewMode, setViewMode] = React.useState<ViewMode>(listMemory.viewMode);
  const [now] = React.useState(() => Date.now());
  React.useEffect(() => {
    Object.assign(listMemory, { targetMode, search, courseId, evaluationType, status, tab, sortBy, pageState, viewMode });
  }, [targetMode, search, courseId, evaluationType, status, tab, sortBy, pageState, viewMode]);

  // top-level filter: one course at a time (latest activity first) → then individual, team or both
  const courses = Array.from(report.assignments.reduce((map, assignment) => {
    const latest = map.get(assignment.course.id)?.latest ?? '';
    map.set(assignment.course.id, { course: assignment.course, latest: assignment.due_at > latest ? assignment.due_at : latest });
    return map;
  }, new Map<string, { course: (typeof report.assignments)[number]['course']; latest: string }>()).values())
    .sort((a, b) => b.latest.localeCompare(a.latest))
    .map((entry) => entry.course);
  const course = courses.find((item) => item.id === courseId) ?? courses[0];
  const courseViews: TargetResultView[] = report.assignments
    .filter((assignment) => assignment.course.id === course?.id)
    .flatMap((assignment) => assignment.targets
      .filter((item) => targetInAssignment(assignment, item.entity_id))
      .map((item) => ({ assignment, target: item, result: assignment.results.find((result) => result.assignment_target_id === item.id) })));
  const teams = Array.from(courseViews.reduce((map, view) => {
    if (view.target.target_type !== 'GROUP') return map;
    const key = `GROUP:${view.target.entity_id}` as TargetMode;
    map.set(key, { name: view.target.name ?? 'ทีม', count: (map.get(key)?.count ?? 0) + 1 });
    return map;
  }, new Map<TargetMode, { name: string; count: number }>()).entries());
  const selfCount = courseViews.filter((view) => view.target.target_type === 'STUDENT').length;
  // a team from another course falls back to everyone
  const mode: TargetMode = targetMode === 'ALL' || targetMode === 'STUDENT' || teams.some(([key]) => key === targetMode) ? targetMode : 'ALL';
  const views = mode === 'ALL' ? courseViews : mode === 'STUDENT'
    ? courseViews.filter((view) => view.target.target_type === 'STUDENT')
    : courseViews.filter((view) => view.target.target_type === 'GROUP' && `GROUP:${view.target.entity_id}` === mode);
  // every result that belongs to a series (all courses, self and team) — the rounds tab
  const seriesViews: TargetResultView[] = report.assignments
    .filter((assignment) => assignment.series)
    .flatMap((assignment) => assignment.targets
      .filter((item) => targetInAssignment(assignment, item.entity_id))
      .map((item) => ({ assignment, target: item, result: assignment.results.find((result) => result.assignment_target_id === item.id) })));
  const filteredViews = (() => {
    const query = search.trim().toLocaleLowerCase('th');
    return views.filter((view) => {
      const matches = view.assignment.matches.filter((match) => match.assignment_target_id === view.target.id);
      const resultState = resultStateFor(view.result, matches.filter((match) => isSubmitted(match.task.latest_response)).length, matches.length).toLowerCase();
      const haystack = `${view.assignment.title} ${view.assignment.course.course_code} ${view.assignment.course.name}`.toLocaleLowerCase('th');
      return (!query || haystack.includes(query)) && (evaluationType === 'all' || view.assignment.evaluation_type === evaluationType) && (status === 'all' || resultState === status);
    });
  })();

  const summary = (() => {
    const results = filteredViews.flatMap((view) => view.result ? [view.result] : []);
    const scores = results.flatMap((result) => result.score_percent == null ? [] : [result.score_percent]);
    const allMatches = filteredViews.flatMap((view) => view.assignment.matches.filter((match) => match.assignment_target_id === view.target.id));
    const submitted = allMatches.filter((match) => isSubmitted(match.task.latest_response)).length;
    return { average: mean(scores), judged: results.filter((result) => result.is_passed != null).length, scored: scores.length, published: filteredViews.filter((view) => view.assignment.matches.some((match) => match.assignment_target_id === view.target.id && isSubmitted(match.task.latest_response))).length, passed: results.filter((result) => result.is_passed).length, completion: allMatches.length ? Math.round((submitted / allMatches.length) * 100) : null };
  })();

  const trend = filteredViews.flatMap((view) => view.result?.score_percent == null ? [] : [{ id: `${view.assignment.id}__${view.target.id}`, href: `/score/my-scores/view/${encodeURIComponent(resultKey(view))}`, team: view.target.target_type === 'GROUP', teamName: view.target.name ?? '', type: view.assignment.evaluation_type, round: view.assignment.series?.round_no ?? null, title: view.assignment.title, course: view.assignment.course.course_code, score: view.result.score_percent, got: view.result.final_score != null && view.result.max_score ? view.result.final_score : view.result.score_percent, max: view.result.final_score != null && view.result.max_score ? view.result.max_score : 100, threshold: view.assignment.pass_threshold ?? null, passed: view.result.is_passed, date: view.result.calculated_at ?? view.assignment.due_at }]).sort((a, b) => a.date.localeCompare(b.date));
  // average score per evaluation type (course + mode only), one colour per type
  const byType = Array.from(filteredViews.reduce((map, view) => {
    const result = view.result;
    if (result?.score_percent == null) return map;
    const raw = result.final_score != null && result.max_score ? { got: result.final_score, max: result.max_score } : { got: result.score_percent, max: 100 };
    const key = view.assignment.evaluation_type;
    map.set(key, [...(map.get(key) ?? []), { ...raw, percent: result.score_percent }]);
    return map;
  }, new Map<string, { got: number; max: number; percent: number }[]>()).entries())
    // raw points: average points got and average full marks of that type
    .map(([type, values]) => ({ label: evaluationTypeConfig(type).label, value: Number(mean(values.map((v) => v.got)).toFixed(1)), max: Number(mean(values.map((v) => v.max)).toFixed(1)), percent: Number(mean(values.map((v) => v.percent)).toFixed(1)), color: evaluationTypeConfig(type).color }))
    .sort((a, b) => b.percent - a.percent);
  // change of the latest score against the one before it (same mode when one is chosen)
  const scoreDelta = trend.length >= 2 ? trend[trend.length - 1].score - trend[trend.length - 2].score : null;
  const nextDue = filteredViews
    .filter((view) => view.assignment.status.code !== 'CLOSED' && new Date(view.assignment.due_at).getTime() >= now - 86_400_000)
    .sort((a, b) => a.assignment.due_at.localeCompare(b.assignment.due_at))[0];
  const modeLabel = mode === 'ALL' ? 'ตัวฉันและทีม' : mode === 'STUDENT' ? 'ตัวฉัน' : `ทีม ${teams.find(([key]) => key === mode)?.[1].name ?? ''}`;
  const filtersActive = Boolean(search || targetMode !== 'ALL' || evaluationType !== 'all' || status !== 'all' || sortBy !== 'latest');
  const filterKey = `${search}|${course?.id}|${mode}|${evaluationType}|${status}|${sortBy}|${viewMode}`;
  const perPage = viewMode === 'card' ? CARDS_PER_PAGE : ROWS_PER_PAGE;
  const page = pageState.key === filterKey ? Math.min(pageState.page, Math.max(0, Math.ceil(filteredViews.length / perPage) - 1)) : 0;
  const sortedViews = [...filteredViews].sort((a, b) => {
    if (sortBy === 'latest') return b.assignment.due_at.localeCompare(a.assignment.due_at);
    const sa = a.result?.score_percent ?? -1;
    const sb = b.result?.score_percent ?? -1;
    return sortBy === 'high' ? sb - sa : (sa < 0 ? 999 : sa) - (sb < 0 ? 999 : sb);
  });
  const pagedViews = sortedViews.slice(page * perPage, (page + 1) * perPage);

  return (
    <Stack spacing={3}>
      <PageHeader testId="my-scores-header" eyebrow="ผลการประเมิน" title="ผลการประเมินของฉัน" description="ติดตามผลการประเมินของคุณและกลุ่มที่คุณเป็นสมาชิก พร้อมดูความคืบหน้าและรายละเอียดจากผู้ประเมิน" icon={AssessmentOutlinedIcon} gradientTo={ACCENT.violet} />

      {loadError && <ToastMessage message={loadError} testId="my-scores-error-alert" />}

      {/* results | rounds of the evaluation series the user is in (real data from GET /view-score/my) */}
      <Tabs value={tab} onChange={(_, next) => setTab(next)} sx={{ borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { fontWeight: 600, minHeight: 48 } }}>
        <Tab value="results" icon={<AssessmentOutlinedIcon fontSize="small" />} iconPosition="start" label="ผลประเมินทั้งหมด" data-testid="my-scores-results-tab" />
        <Tab value="series" icon={<TimelineOutlinedIcon fontSize="small" />} iconPosition="start" label="ความคืบหน้ารายครั้ง" data-testid="my-scores-series-tab" />
      </Tabs>

      {/* both tabs stay mounted — switching tabs shows the data at once */}
      <KeepMountedTabPanels value={tab} testIdPrefix="my-scores" panels={[
        { value: 'series', content: <SeriesProgressCard views={seriesViews} loading={loading} /> },
        // first load of this tab: skeleton (loading and no results yet), like the other pages
        { value: 'results', content: loading && reportAssignments.length === 0 ? <PageSkeleton filter={{ fields: 5, toggle: true }} variant="report" header={false} label="กำลังโหลดผลประเมิน" /> : (
      <Stack spacing={3}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-kpi-average" label="คะแนนเฉลี่ย" value={summary.scored ? `${summary.average.toFixed(1)}%` : '-'} delta={scoreDelta != null && scoreDelta !== 0 ? { value: Number(scoreDelta.toFixed(1)), period: 'จากงานก่อนหน้า' } : undefined} caption={scoreDelta == null || scoreDelta === 0 ? `${summary.scored} ผลที่มีคะแนน` : undefined} icon={InsightsOutlinedIcon} color={ACCENT.violet} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-kpi-passed" label="ผ่านเกณฑ์" value={summary.judged ? `${summary.passed}/${summary.judged}` : '-'} caption="เฉพาะผลที่มีเกณฑ์ตัดสิน" icon={EmojiEventsOutlinedIcon} color={ACCENT.green} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-kpi-response" label="การตอบกลับ" value={summary.completion == null ? '-' : `${summary.completion}%`} caption="สัดส่วนผู้ประเมินที่ส่งแล้ว" icon={FactCheckOutlinedIcon} color={ACCENT.blue} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard testId="my-scores-kpi-total" label="งานทั้งหมด" value={filteredViews.length} caption={nextDue ? `งานถัดไป ${deadlineText(nextDue.assignment)}` : 'ไม่มีงานที่รอครบกำหนด'} icon={EventOutlinedIcon} color={ACCENT.amber} /></Grid>
        </Grid>

        <FilterBar
          testId="my-scores"
          search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่องาน รหัสวิชา หรือชื่อวิชา…', minWidth: 260 }}
          filters={[
            ...(courses.length > 1 ? [{ key: 'course', label: 'วิชา', value: course?.id ?? '', onChange: setCourseId, minWidth: 220, options: courses.map((item) => ({ value: item.id, label: `${item.course_code} ${item.name}` })) }] : []),
            { key: 'target', label: 'ผู้รับการประเมิน', value: mode, onChange: (value: string) => setTargetMode(value as TargetMode), minWidth: 190, options: [{ value: 'ALL', label: `ทั้งหมด (${courseViews.length})` }, { value: 'STUDENT', label: `ตัวฉัน (${selfCount})` }, ...teams.map(([key, team]) => ({ value: key, label: `ทีม ${team.name} (${team.count})` }))] },
            { key: 'type', label: 'รูปแบบ', value: evaluationType, onChange: setEvaluationType, minWidth: 155, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...Object.entries(EVALUATION_TYPE_META).map(([value, meta]) => ({ value, label: meta.label }))] },
            { key: 'result', label: 'ผลลัพธ์', value: status, onChange: setStatus, minWidth: 140, options: [{ value: 'all', label: 'ทุกผลลัพธ์' }, { value: 'passed', label: 'ผ่านเกณฑ์' }, { value: 'failed', label: 'ไม่ผ่านเกณฑ์' }, { value: 'completed', label: 'ประเมินครบแล้ว' }, { value: 'partial', label: 'ได้รับผลบางส่วน' }, { value: 'pending', label: 'รอผล' }] },
            { key: 'sort', label: 'เรียงตาม', value: sortBy, onChange: (value) => setSortBy(value as typeof sortBy), minWidth: 170, options: [{ value: 'latest', label: 'กำหนดส่งล่าสุดก่อน' }, { value: 'high', label: 'คะแนนมาก → น้อย' }, { value: 'low', label: 'คะแนนน้อย → มาก' }] },
          ]}
          actions={<ViewModeToggle value={viewMode} onChange={setViewMode} testId="my-scores-view" />}
          active={filtersActive}
          onReset={() => { setSearch(''); setTargetMode('ALL'); setEvaluationType('all'); setStatus('all'); setSortBy('latest'); }}
        />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%' })}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>คะแนนแต่ละงาน</Typography>
                  <Typography variant="body2" color="text.secondary" data-testid="my-scores-trend-subtitle">{course ? `${course.course_code} ${course.name}, ${modeLabel}` : modeLabel}</Typography>
                </Box>
                <QueryStatsOutlinedIcon sx={{ color: ACCENT.violet }} />
              </Stack>
              {trend.length ? (
                <>
                  <ScoreTrendChart points={trend.map((row) => ({
                    label: row.round ? `รอบ ${row.round}` : shortDate.format(new Date(row.date)),
                    title: row.title,
                    href: row.href,
                    detail: `${row.team ? `ทีม ${row.teamName}` : 'ตัวฉัน'}, ${evaluationTypeConfig(row.type).label}`,
                    score: row.score,
                    got: row.got,
                    max: row.max,
                    threshold: row.threshold,
                    color: evaluationTypeConfig(row.type).color,
                  }))} />
                  {/* bar colour = evaluation type (same colours as the chips) */}
                  <Stack direction="row" useFlexGap sx={{ mt: 0.5, flexWrap: 'wrap', justifyContent: 'center', columnGap: 2, rowGap: 0.5 }}>
                    {Array.from(new Set(trend.map((row) => row.type))).map((type) => (
                      <Stack key={type} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: evaluationTypeConfig(type).color }} />
                        <Typography variant="caption" color="text.secondary">{evaluationTypeConfig(type).label}</Typography>
                      </Stack>
                    ))}
                    {trend.some((row) => row.threshold != null) && (
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Box sx={{ width: 18, borderTop: `2.5px dashed ${ACCENT.green}` }} />
                        <Typography variant="caption" color="text.secondary">เกณฑ์ผ่าน</Typography>
                      </Stack>
                    )}
                  </Stack>
                </>
              ) : (
                <Box sx={{ minHeight: 220, display: 'flex' }}><EmptyState fill size="sm" icon={AssessmentOutlinedIcon} title="ยังไม่มีคะแนนที่ประกาศแล้ว" testId="my-scores-trend-empty" /></Box>
              )}
            </Card>
          </Grid>
          <Grid size={{ xs: 12, lg: 5 }}>
            <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column' })}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>คะแนนตามรูปแบบการประเมิน</Typography>
                  <Typography variant="body2" color="text.secondary">คะแนนเฉลี่ย (%) ของแต่ละรูปแบบตามตัวกรอง</Typography>
                </Box>
                <InsightsOutlinedIcon sx={{ color: ACCENT.teal }} />
              </Stack>
              {byType.length ? (
                <Box sx={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                  <Box sx={{ width: '100%' }}><CategoryBarChart horizontal categoryTitle="รูปแบบการประเมิน" valueTitle="คะแนนเฉลี่ย (%)" data={byType.map((item) => ({ label: item.label, value: item.percent, color: item.color }))} color={ACCENT.teal} max={100} valueLabel={(v, i) => `${v.toFixed(1)}% (${fmtScore(byType[i].value)}/${fmtScore(byType[i].max)})`} height={Math.max(180, byType.length * 56 + 60)} />
                  {/* bar colour = evaluation type */}
                  <Stack direction="row" useFlexGap sx={{ mt: 0.5, flexWrap: 'wrap', justifyContent: 'center', columnGap: 2, rowGap: 0.5 }}>
                    {byType.map((item) => (
                      <Stack key={item.label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: 0.5, bgcolor: item.color }} />
                        <Typography variant="caption" color="text.secondary">{item.label}</Typography>
                      </Stack>
                    ))}
                  </Stack></Box>
                </Box>
              ) : (
                <Box sx={{ flex: 1, minHeight: 220, display: 'flex' }}><EmptyState fill size="sm" icon={AssessmentOutlinedIcon} title="ยังไม่มีคะแนนที่ประกาศแล้ว" testId="my-scores-type-empty" /></Box>
              )}
            </Card>
          </Grid>
        </Grid>

      <Stack spacing={2}>
        {viewMode === 'card' ? (
          <Grid container spacing={2}>
            {pagedViews.map((view) => (
              <Grid key={resultKey(view)} size={{ xs: 12, sm: 6, lg: 4 }}>
                <ResultCard view={view} showTarget={mode === 'ALL'} href={`/score/my-scores/view/${encodeURIComponent(resultKey(view))}`} />
              </Grid>
            ))}
          </Grid>
        ) : <MyResultTable views={sortedViews} showTarget={mode === 'ALL'} loading={loading} emptyDescription={<span data-testid="my-scores-empty-text">{filtersActive ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'ยังไม่มีงานประเมินของคุณหรือกลุ่มของคุณ'}</span>} />}
        {/* same pagination as the other card lists (groups, assignments, forms) */}
        {viewMode === 'card' && <AppPagination testId="my-scores-pagination" page={page + 1} pageSize={perPage} total={filteredViews.length} onPageChange={(next) => { setPageState({ key: filterKey, page: next - 1 }); }} />}
        {viewMode === 'card' && !loading && !filteredViews.length && <EmptyState panel testId="my-scores-empty" icon={AssessmentOutlinedIcon} title="ไม่พบผลประเมิน" description={<span data-testid="my-scores-empty-text">{filtersActive ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'ยังไม่มีงานประเมินของคุณหรือกลุ่มของคุณ'}</span>} />}
      </Stack>
      </Stack>
        ) },
      ]} />
    </Stack>
  );
}
