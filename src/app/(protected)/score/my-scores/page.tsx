'use client';

import * as React from 'react';
import { isSubmitted, resultStateFor } from '@/models/scoreReport.model';
import { Alert, Box, Card, Divider, Grid, LinearProgress, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import { alpha } from '@mui/material/styles';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import FilterBar from '@/components/common/FilterBar';
import AssignmentScoreRows from '@/components/charts/AssignmentScoreRows';
import SeriesProgressCard from '@/components/score/SeriesProgressCard';
import KeepMountedTabPanels from '@/components/common/KeepMountedTabPanels';
import AppPagination from '@/components/common/AppPagination';
import { ResultCard, mean, dateFormat, resultKey, type TargetResultView } from '@/components/score/MyResultCard';
import { useScoreReport } from '@/components/score/useScoreReport';
import { fromReportAssignment } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  EVALUATION_TYPE_META,
  targetInAssignment,
} from '@/models/scoreReport.model';

function Metric({ label, value, caption, color, progress }: { label: string; value: React.ReactNode; caption: string; color: string; progress?: number }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
      <Typography variant="h5" sx={{ mt: 0.35, fontWeight: 600, color, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      {progress != null && <LinearProgress variant="determinate" value={progress} sx={{ my: 0.5, height: 6, borderRadius: 99, bgcolor: alpha(color, 0.14), '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: color } }} />}
      <Typography variant="caption" color="text.secondary">{caption}</Typography>
    </Box>
  );
}

/** Results per page of the list (matches the other card lists). */
const RESULTS_PER_PAGE = 10;

/**
 * The list's filters, tab and page — kept while the user opens a result's page and
 * comes back, so they land where they were (client navigation only; a reload starts fresh).
 */
const listMemory = {
  targetMode: 'STUDENT' as 'STUDENT' | 'GROUP',
  search: '',
  courseId: 'all',
  evaluationType: 'all',
  status: 'all',
  tab: 'results' as 'results' | 'series',
  sortBy: 'latest' as 'latest' | 'high' | 'low',
  pageState: { key: '', page: 0 },
};

export default function MyScoresPage() {
  // GET /view-score/my — the signed-in user's own results and their groups'
  const { assignments: reportAssignments, loading: reportLoading, error: loadError } = useScoreReport('mine');
  const report = React.useMemo(() => ({ assignments: reportAssignments.map(fromReportAssignment) }), [reportAssignments]);
  const loading = reportLoading;
  const [targetMode, setTargetMode] = React.useState<'STUDENT' | 'GROUP'>(listMemory.targetMode);
  const [search, setSearch] = React.useState(listMemory.search);
  const [courseId, setCourseId] = React.useState(listMemory.courseId);
  const [evaluationType, setEvaluationType] = React.useState(listMemory.evaluationType);
  const [status, setStatus] = React.useState(listMemory.status);
  // list pagination (same page sizes as the tables on the other pages); back to page 1 whenever the filters change
  const [tab, setTab] = React.useState<'results' | 'series'>(listMemory.tab);
  const [sortBy, setSortBy] = React.useState<'latest' | 'high' | 'low'>(listMemory.sortBy);
  const [pageState, setPageState] = React.useState(listMemory.pageState);
  React.useEffect(() => {
    Object.assign(listMemory, { targetMode, search, courseId, evaluationType, status, tab, sortBy, pageState });
  }, [targetMode, search, courseId, evaluationType, status, tab, sortBy, pageState]);

  // top-level filter: course → then individual (STUDENT) or team (GROUP) results within it
  const courses = Array.from(new Map(report.assignments.map((assignment) => [assignment.course.id, assignment.course])).values())
    .sort((a, b) => a.course_code.localeCompare(b.course_code));
  const courseViews: TargetResultView[] = report.assignments
    .filter((assignment) => courseId === 'all' || assignment.course.id === courseId)
    .flatMap((assignment) => assignment.targets
      .filter((item) => targetInAssignment(assignment, item.entity_id))
      .map((item) => ({ assignment, target: item, result: assignment.results.find((result) => result.assignment_target_id === item.id) })));
  const modeCounts = {
    STUDENT: courseViews.filter((view) => view.target.target_type === 'STUDENT').length,
    GROUP: courseViews.filter((view) => view.target.target_type === 'GROUP').length,
  };
  // fall back to the other mode when the chosen one has nothing in this course
  const otherMode = targetMode === 'STUDENT' ? 'GROUP' : 'STUDENT';
  const mode = modeCounts[targetMode] === 0 && modeCounts[otherMode] > 0 ? otherMode : targetMode;
  const views = courseViews.filter((view) => view.target.target_type === mode);
  // every result that belongs to a series (all courses, self and team) — the rounds tab
  const seriesViews: TargetResultView[] = report.assignments
    .filter((assignment) => assignment.series)
    .flatMap((assignment) => assignment.targets
      .filter((item) => targetInAssignment(assignment, item.entity_id))
      .map((item) => ({ assignment, target: item, result: assignment.results.find((result) => result.assignment_target_id === item.id) })));
  const teamNames = Array.from(new Set(views.filter((view) => view.target.target_type === 'GROUP').map((view) => view.target.name).filter(Boolean)));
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
    return { average: mean(scores), judged: results.filter((result) => result.is_passed != null).length, scored: scores.length, published: filteredViews.filter((view) => view.assignment.matches.some((match) => match.assignment_target_id === view.target.id && isSubmitted(match.task.latest_response))).length, passed: results.filter((result) => result.is_passed).length, completion: allMatches.length ? Math.round((submitted / allMatches.length) * 100) : 0 };
  })();

  const trend = filteredViews.flatMap((view) => view.result?.score_percent == null ? [] : [{ id: view.assignment.id, title: view.assignment.title, course: view.assignment.course.course_code, courseName: view.assignment.course.name, score: view.result.score_percent, threshold: view.assignment.pass_threshold ?? null, passed: view.result.is_passed, date: view.result.calculated_at ?? view.assignment.due_at }]).sort((a, b) => a.date.localeCompare(b.date));
  const filtersActive = Boolean(search || courseId !== 'all' || targetMode !== 'STUDENT' || evaluationType !== 'all' || status !== 'all');
  const filterKey = `${search}|${courseId}|${mode}|${evaluationType}|${status}`;
  const page = pageState.key === filterKey ? Math.min(pageState.page, Math.max(0, Math.ceil(filteredViews.length / RESULTS_PER_PAGE) - 1)) : 0;
  const sortedViews = [...filteredViews].sort((a, b) => {
    if (sortBy === 'latest') return b.assignment.due_at.localeCompare(a.assignment.due_at);
    const sa = a.result?.score_percent ?? -1;
    const sb = b.result?.score_percent ?? -1;
    return sortBy === 'high' ? sb - sa : (sa < 0 ? 999 : sa) - (sb < 0 ? 999 : sb);
  });
  const pagedViews = sortedViews.slice(page * RESULTS_PER_PAGE, (page + 1) * RESULTS_PER_PAGE);

  return (
    <Stack spacing={3}>
      <PageHeader eyebrow="ผลการประเมิน" title="ผลการประเมินของฉัน" description="ติดตามผลการประเมินของคุณและกลุ่มที่คุณเป็นสมาชิก พร้อมดูความคืบหน้าและรายละเอียดจากผู้ประเมิน" icon={AssessmentOutlinedIcon} gradientTo={ACCENT.violet} />

      {loadError && <Alert severity="error">{loadError}</Alert>}

      {/* results | rounds of the evaluation series the user is in (real data from GET /view-score/my) */}
      <Tabs value={tab} onChange={(_, next) => setTab(next)} sx={{ borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { fontWeight: 600, minHeight: 48 } }}>
        <Tab value="results" icon={<AssessmentOutlinedIcon fontSize="small" />} iconPosition="start" label="ผลประเมินทั้งหมด" data-testid="my-scores-results-tab" />
        <Tab value="series" icon={<TimelineOutlinedIcon fontSize="small" />} iconPosition="start" label="ความคืบหน้ารายครั้ง" data-testid="my-scores-series-tab" />
      </Tabs>

      {/* both tabs stay mounted — switching tabs shows the data at once */}
      <KeepMountedTabPanels value={tab} testIdPrefix="my-scores" panels={[
        { value: 'series', content: <SeriesProgressCard views={seriesViews} loading={loading} /> },
        // first load of this tab: skeleton (loading and no results yet), like the other pages
        { value: 'results', content: loading && reportAssignments.length === 0 ? <PageSkeleton variant="dashboard" header={false} label="กำลังโหลดผลประเมิน" /> : (
      <Stack spacing={3}>
      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5, '& [data-filter-bar] > .MuiBox-root, & [data-filter-bar] .MuiFormControl-root': { flex: { md: '1 1 0' }, minWidth: { md: 0 } }, '& [data-filter-bar] .MuiFormControl-root:first-of-type': { flexGrow: { md: 1.6 } }, '& [data-filter-bar] > .MuiBox-root > .MuiButton-root:last-child': { mr: { md: -1.5 } } })}>
        <FilterBar
          disableCard
          testId="my-scores"
          search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่องาน รหัสวิชา หรือชื่อวิชา…' }}
          filters={[
            { key: 'course', label: 'วิชา', value: courseId, onChange: setCourseId, minWidth: 200, options: [{ value: 'all', label: 'ทุกวิชา' }, ...courses.map((course) => ({ value: course.id, label: `${course.course_code} — ${course.name}` }))] },
            { key: 'mode', label: 'ดูผลแบบ', value: mode, onChange: (value) => setTargetMode(value as 'STUDENT' | 'GROUP'), minWidth: 150, options: [{ value: 'STUDENT', label: `รายบุคคล (${modeCounts.STUDENT})` }, { value: 'GROUP', label: `ทีม (${modeCounts.GROUP})` }] },
            { key: 'type', label: 'รูปแบบ', value: evaluationType, onChange: setEvaluationType, minWidth: 155, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...Object.entries(EVALUATION_TYPE_META).map(([value, meta]) => ({ value, label: meta.label }))] },
            { key: 'result', label: 'ผลลัพธ์', value: status, onChange: setStatus, minWidth: 140, options: [{ value: 'all', label: 'ทุกผลลัพธ์' }, { value: 'passed', label: 'ผ่านเกณฑ์' }, { value: 'failed', label: 'ไม่ผ่านเกณฑ์' }, { value: 'completed', label: 'ประเมินครบแล้ว' }, { value: 'partial', label: 'ได้รับผลบางส่วน' }, { value: 'pending', label: 'รอผล' }] },
          ]}
          active={filtersActive}
          onReset={() => { setSearch(''); setCourseId('all'); setTargetMode('STUDENT'); setEvaluationType('all'); setStatus('all'); }}
        />
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%' })}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>คะแนนแต่ละงาน</Typography><Typography variant="body2" color="text.secondary">เรียงจากงานล่าสุด · ขีดตั้งคือเกณฑ์ผ่านของแต่ละงาน</Typography></Box><QueryStatsOutlinedIcon sx={{ color: ACCENT.violet }} /></Stack>
            {trend.length
                ? <AssignmentScoreRows pageSize={3} testId="my-scores-trend" key={`${courseId}|${mode}|${evaluationType}|${status}|${search}`} rows={[...trend].reverse().map(({ date, courseName, ...row }) => ({ ...row, detail: `${row.course} ${courseName} · ${dateFormat.format(new Date(date))}` }))} />
              : <Box sx={{ height: 220, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">ยังไม่มีคะแนนที่ประกาศแล้ว</Typography></Box>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          {/* stretches to the scores card's height; metrics spread to fill it */}
          <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column' })}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>สรุปภาพรวม</Typography><Typography variant="body2" color="text.secondary">คำนวณตามตัวกรองด้านบน{mode === 'GROUP' && teamNames.length > 0 ? ` · ทีม ${teamNames.join(', ')}` : ''}</Typography></Box><InsightsOutlinedIcon sx={{ color: ACCENT.violet }} /></Stack>
            <Grid container spacing={2.25} sx={{ mt: 0.5, flex: 1, alignContent: 'space-evenly' }}>
              <Grid size={6}><Metric label="คะแนนเฉลี่ย" value={summary.scored ? summary.average.toFixed(1) : '—'} caption={`${summary.scored} ผลที่มีคะแนน · ${summary.published} งานมีคำตอบแล้ว`} color={ACCENT.violet} /></Grid>
              <Grid size={6}><Metric label="ผ่านเกณฑ์" value={summary.judged ? `${summary.passed}/${summary.judged}` : '—'} caption="เฉพาะผลที่มีเกณฑ์ตัดสิน" color={ACCENT.violet} /></Grid>
              <Grid size={6}><Metric label="การตอบกลับ" value={`${summary.completion}%`} caption="สัดส่วนผู้ประเมินที่ส่งแล้ว" color={ACCENT.violet} progress={summary.completion} /></Grid>
              <Grid size={6}><Metric label="งานทั้งหมด" value={filteredViews.length} caption="ตามตัวกรองที่เลือก" color={ACCENT.violet} /></Grid>
            </Grid>
            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><CheckCircleOutlineIcon sx={{ fontSize: 19, color: ACCENT.violet }} /><Typography variant="body2" color="text.secondary">ดูคะแนนต่ำสุด–เฉลี่ย–สูงสุด ช่วงคะแนน และสถานะผู้ประเมินได้ในแต่ละรายการ</Typography></Stack>
          </Card>
        </Grid>
      </Grid>


      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' } }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>รายการผลประเมิน</Typography>
          <Typography variant="body2" color="text.secondary">ตามตัวกรองด้านบน · กด “ดูรายละเอียด” เพื่อดูที่มาของคะแนน</Typography>
        </Box>
        <TextField select size="small" label="เรียงตาม" value={sortBy} onChange={(event) => { setSortBy(event.target.value as typeof sortBy); setPageState({ key: filterKey, page: 0 }); }} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'my-scores-sort-select' } as React.HTMLAttributes<HTMLDivElement> } }} sx={{ minWidth: 190 }}>
          <MenuItem value="latest">กำหนดส่งล่าสุดก่อน</MenuItem>
          <MenuItem value="high">คะแนนมาก → น้อย</MenuItem>
          <MenuItem value="low">คะแนนน้อย → มาก</MenuItem>
        </TextField>
      </Stack>

      <Stack spacing={1.5}>
        {pagedViews.map((view) => <ResultCard key={resultKey(view)} view={view} href={`/score/my-scores/view/${encodeURIComponent(resultKey(view))}`} />)}
        {/* same pagination as the other card lists (groups, assignments, forms) */}
        <AppPagination testId="my-scores-pagination" page={page + 1} pageSize={RESULTS_PER_PAGE} total={filteredViews.length} onPageChange={(next) => { setPageState({ key: filterKey, page: next - 1 }); }} />
        {!loading && !filteredViews.length && <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, textAlign: 'center' })}><AssessmentOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled' }} /><Typography sx={{ mt: 1, fontWeight: 600 }}>ไม่พบผลประเมิน</Typography><Typography variant="body2" color="text.secondary">{filtersActive ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'ยังไม่มีงานประเมินของคุณหรือกลุ่มของคุณ'}</Typography></Card>}
      </Stack>
      </Stack>
        ) },
      ]} />
    </Stack>
  );
}
