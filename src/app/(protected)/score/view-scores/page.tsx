'use client';

import * as React from 'react';
import { evaluationTypeMeta } from '@/models/scoreReport.model';
import {
  Alert,
  Box,
  Card,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid';
import AnalyticsOutlinedIcon from '@mui/icons-material/AnalyticsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import PageHeader from '@/components/common/PageHeader';
import FilterBar from '@/components/common/FilterBar';
import KpiCard from '@/components/common/KpiCard';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { CourseAverageRankChart, ScoreDistributionAreaChart } from '@/components/charts/ScoreReportApexCharts';
import { useScoreReport } from '@/components/score/useScoreReport';
import { fromReportAssignment } from '@/models/scoreReport.model';
import ExportScoresDialog from '@/components/score/ExportScoresDialog';
import SeriesScoresPanel from '@/components/score/SeriesScoresPanel';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutlineOutlined';
import { RESULT_STATE_META as stateMeta, resultDetailHref, toRows, type ScoreResultRow } from '@/components/score/scoreResultRows';
import { useRouter } from 'next/navigation';
import * as viewScoreService from '@/services/viewScoreService';
import type { ViewScoreSummaryDto, ViewScoreSummaryQuery } from '@/models';
import { ACCENT } from '@/theme/accents';
import { dataGridSx } from '@/theme/dataGrid';
import { softCard } from '@/theme/surfaces';
import { errorMessage } from '@/utils/errorMessage';
import { saveBlob } from '@/utils/studentImport';
import {
  EVALUATION_TYPE_META,
  EVALUATION_TYPES,
  type EvaluationType,
  type TargetType,
} from '@/models/scoreReport.model';

/** Icon beside each result label — the state never relies on colour alone. */
const RESULT_STATE_ICON = {
  PASSED: TaskAltOutlinedIcon,
  FAILED: CancelOutlinedIcon,
  COMPLETED: CheckCircleOutlineIcon,
  PARTIAL: RemoveCircleOutlineIcon,
  PENDING: HourglassBottomOutlinedIcon,
};


/** CSV export used before the Excel export — kept for reference, not wired to any button. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function exportCsv(rows: ScoreResultRow[]) {
  const cells = [
    ['ผู้ถูกประเมิน', 'ประเภทเป้าหมาย', 'รหัสวิชา', 'วิชา', 'งานประเมิน', 'รูปแบบ', 'คะแนน', 'ผลลัพธ์', 'ผู้ประเมินส่งแล้ว', 'ผู้ประเมินทั้งหมด', 'คำนวณล่าสุด'],
    ...rows.map((row) => [
      row.target.name,
      row.target.target_type === 'GROUP' ? 'กลุ่ม' : 'รายบุคคล',
      row.assignment.course.course_code,
      row.assignment.course.name,
      row.assignment.title,
      evaluationTypeMeta(row.assignment.evaluation_type).label,
      row.score ?? '',
      stateMeta[row.resultState].label,
      row.submittedCount,
      row.evaluatorCount,
      row.result?.calculated_at ?? '',
    ]),
  ];
  const csv = cells.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `evaluation-results-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function ViewScoresPage() {
  // GET /view-score/all — every target in the signed-in user's scope, with answers
  const { assignments: reportAssignments, loading, error: loadError } = useScoreReport('all');
  const [search, setSearch] = React.useState('');
  const [facultyId, setFacultyId] = React.useState('all');
  const [courseId, setCourseId] = React.useState('all');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const [targetType, setTargetType] = React.useState('all');
  const [resultState, setResultState] = React.useState('all');
  const router = useRouter();
  const [exporting, setExporting] = React.useState(false);
  const [exportOpen, setExportOpen] = React.useState(false);
  const [tab, setTab] = React.useState<'overview' | 'series'>('overview');
  const [seriesExportOpen, setSeriesExportOpen] = React.useState(false);
  const [exportError, setExportError] = React.useState<string | null>(null);

  const assignments = React.useMemo(() => reportAssignments.map(fromReportAssignment), [reportAssignments]);
  const allRows = React.useMemo(() => toRows(assignments), [assignments]);
  const courses = React.useMemo(() => Array.from(new Map(assignments.map((assignment) => [assignment.course.id, assignment.course])).values()), [assignments]);
  const faculties = React.useMemo(() => Array.from(new Map(courses.map((course) => [course.department.faculty.id, course.department.faculty])).values()), [courses]);
  const rows = React.useMemo(() => {
    const query = search.trim().toLocaleLowerCase('th');
    return allRows.filter((row) => {
      const haystack = `${row.target.name} ${row.target.code} ${row.assignment.title} ${row.assignment.course.course_code} ${row.assignment.course.name}`.toLocaleLowerCase('th');
      return (!query || haystack.includes(query))
        && (facultyId === 'all' || row.assignment.course.department.faculty.id === facultyId)
        && (courseId === 'all' || row.assignment.course.id === courseId)
        && (evaluationType === 'all' || row.assignment.evaluation_type === evaluationType)
        && (targetType === 'all' || row.target.target_type === targetType)
        && (resultState === 'all' || row.resultState === resultState);
    });
  }, [allRows, courseId, evaluationType, facultyId, resultState, search, targetType]);

  // KPIs and charts are computed by the server (GET /view-score/summary) with the same filters as the table
  const summaryQuery = React.useMemo<ViewScoreSummaryQuery>(() => ({
    search: search.trim() || undefined,
    faculty_id: facultyId === 'all' ? undefined : facultyId,
    course_id: courseId === 'all' ? undefined : courseId,
    // the summary API takes lower-case types (self | peer | advisor | committee)
    evaluation_type: evaluationType === 'all' ? undefined : evaluationType.toLowerCase(),
    target_type: targetType === 'all' ? undefined : targetType === 'GROUP' ? 'group' : 'student',
    result_state: resultState === 'all' ? undefined : resultState as ViewScoreSummaryQuery['result_state'],
  }), [courseId, evaluationType, facultyId, resultState, search, targetType]);
  const summaryKey = JSON.stringify(summaryQuery) + `|${reportAssignments.length}`;
  const [serverSummary, setServerSummary] = React.useState<{ key: string; data?: ViewScoreSummaryDto; failed?: boolean }>({ key: '' });
  React.useEffect(() => {
    let active = true;
    // typing in the search box waits a moment before asking the server
    const timer = setTimeout(() => {
      viewScoreService.getSummary(summaryQuery)
        .then((data) => { if (active) setServerSummary({ key: summaryKey, data }); })
        .catch(() => { if (active) setServerSummary({ key: summaryKey, failed: true }); });
    }, summaryQuery.search ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [summaryKey, summaryQuery]);
  const remote = serverSummary.key === summaryKey ? serverSummary.data : undefined;
  const summaryLoading = serverSummary.key !== summaryKey;

  // fallback only when the summary endpoint cannot be reached (e.g. server not restarted yet)
  const localSummary = React.useMemo(() => {
    const scored = rows.filter((row) => row.score != null);
    const average = scored.length ? scored.reduce((sum, row) => sum + (row.score ?? 0), 0) / scored.length : 0;
    const judged = rows.filter((row) => row.result?.is_passed != null);
    const passed = judged.filter((row) => row.resultState === 'PASSED').length;
    const totalEvaluators = rows.reduce((sum, row) => sum + row.evaluatorCount, 0);
    const submitted = rows.reduce((sum, row) => sum + row.submittedCount, 0);
    return { total: rows.length, scored: scored.length, average, passRate: judged.length ? Math.round((passed / judged.length) * 100) : null, pending: rows.filter((row) => row.resultState === 'PENDING').length, completion: totalEvaluators ? Math.round((submitted / totalEvaluators) * 100) : 0 };
  }, [rows]);

  const localDistribution = React.useMemo(() => {
    const bins = [
      { label: '< 50', min: 0, max: 49.999, count: 0 },
      { label: '50–59', min: 50, max: 59.999, count: 0 },
      { label: '60–69', min: 60, max: 69.999, count: 0 },
      { label: '70–79', min: 70, max: 79.999, count: 0 },
      { label: '80–100', min: 80, max: 100, count: 0 },
    ];
    const coursesOf = bins.map(() => new Map<string, number>());
    rows.forEach((row) => {
      if (row.score == null) return;
      const index = bins.findIndex((bin) => row.score! >= bin.min && row.score! <= bin.max);
      if (index < 0) return;
      bins[index].count += 1;
      const code = row.assignment.course.course_code;
      coursesOf[index].set(code, (coursesOf[index].get(code) ?? 0) + 1);
    });
    // courses per band, most results first — shown when a point on the curve is tapped
    return bins.map(({ label, count }, index) => ({ label, count, courses: Array.from(coursesOf[index], ([course, total]) => ({ label: course, count: total })).sort((a, b) => b.count - a.count) }));
  }, [rows]);

  const localCourseAverages = React.useMemo(() => Array.from(rows.reduce((map, row) => {
    if (row.score == null) return map;
    const key = row.assignment.course.course_code;
    const current = map.get(key) ?? [];
    current.push(row.score);
    map.set(key, current);
    return map;
  }, new Map<string, number[]>())).map(([label, scores]) => ({ label, average: scores.reduce((sum, value) => sum + value, 0) / scores.length, results: scores.length })).sort((a, b) => b.average - a.average), [rows]);

  const useLocal = !remote && serverSummary.key === summaryKey && serverSummary.failed;
  const summary = remote
    ? { total: remote.total, scored: remote.scored, average: remote.average ?? 0, passRate: remote.pass_rate, pending: remote.pending, completion: remote.completion }
    : useLocal ? localSummary : { total: 0, scored: 0, average: 0, passRate: null, pending: 0, completion: 0 };
  const distribution = remote
    ? remote.distribution.map((band) => ({ label: band.label, count: band.count, courses: band.courses.map((course) => ({ label: course.course_code, count: course.count })) }))
    : useLocal ? localDistribution : [];
  const courseAverages = remote
    ? remote.course_averages.map((course) => ({ label: course.course_code, average: course.average, results: course.results }))
    : useLocal ? localCourseAverages : [];
  const chartCourses = courseAverages;
  const kpiLoading = loading || (summaryLoading && !useLocal);

  const columns = React.useMemo<GridColDef<ScoreResultRow>[]>(() => [
    {
      field: 'target', headerName: 'ผู้ถูกประเมิน', minWidth: 220, flex: 1.25,
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', height: '100%', minWidth: 0 }}><Box sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: 2.25, display: 'grid', placeItems: 'center', bgcolor: alpha(row.target.target_type === 'GROUP' ? ACCENT.violet : ACCENT.blue, 0.1), color: row.target.target_type === 'GROUP' ? ACCENT.violet : ACCENT.blue }}>{row.target.target_type === 'GROUP' ? <GroupsOutlinedIcon sx={{ fontSize: 19 }} /> : <PersonOutlineIcon sx={{ fontSize: 19 }} />}</Box><Box sx={{ minWidth: 0 }}><Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{row.target.name}</Typography><Typography variant="caption" color="text.secondary">{row.target.target_type === 'GROUP' ? 'กลุ่ม' : 'รายบุคคล'} · {row.target.code}</Typography></Box></Stack>,
    },
    {
      field: 'course', headerName: 'วิชา / งานประเมิน', minWidth: 250, flex: 1.45,
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Box sx={{ minWidth: 0, py: 0.5 }}><Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{row.assignment.course.course_code} · {row.assignment.course.name}</Typography><Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.assignment.title}</Typography></Box>,
    },
    {
      field: 'evaluationType', headerName: 'รูปแบบ', width: 145,
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Chip size="sm" variant="soft" color={ACCENT.slate} label={evaluationTypeMeta(row.assignment.evaluation_type).label} />,
    },
    {
      field: 'progress', headerName: 'ผู้ประเมิน', width: 125, align: 'center', headerAlign: 'center',
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Box sx={{ width: '100%', px: 1 }}><Typography variant="caption" sx={{ display: 'block', textAlign: 'center', fontWeight: 600 }}>{row.submittedCount}/{row.evaluatorCount}</Typography><LinearProgress variant="determinate" value={row.evaluatorCount ? row.submittedCount / row.evaluatorCount * 100 : 0} sx={{ mt: 0.5, height: 5, borderRadius: 99, bgcolor: alpha(ACCENT.violet, 0.1), '& .MuiLinearProgress-bar': { bgcolor: ACCENT.violet, borderRadius: 99 } }} /></Box>,
    },
    {
      field: 'score', headerName: 'คะแนน', width: 115, type: 'number', align: 'center', headerAlign: 'center',
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Typography variant="body2" sx={{ fontWeight: 500, color: row.score == null ? 'text.disabled' : stateMeta[row.resultState].color, fontVariantNumeric: 'tabular-nums' }}>{row.score == null ? (row.assignment.has_scoring ? '—' : 'ไม่มีคะแนน') : row.score.toFixed(1)}</Typography>,
    },
    {
      field: 'resultState', headerName: 'ผลลัพธ์', width: 125,
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Chip size="sm" variant={row.resultState === 'PENDING' ? 'outlined' : 'soft'} color={stateMeta[row.resultState].color} icon={RESULT_STATE_ICON[row.resultState]} label={stateMeta[row.resultState].label} />,
    },
    {
      field: 'actions', headerName: '', width: 58, sortable: false, filterable: false, align: 'center',
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <IconButton size="small" aria-label="ดูรายละเอียด" onClick={(event) => { event.stopPropagation(); router.push(resultDetailHref(row)); }}><OpenInNewOutlinedIcon sx={{ fontSize: 19 }} /></IconButton>,
    },
  ], [router]);

  /** Excel built by the server — the rows in scope, with the sheets / columns picked in the dialog. */
  const exportExcel = async (targetIds: string[], options: viewScoreService.ExportOptions) => {
    setExporting(true);
    setExportError(null);
    try {
      const blob = await viewScoreService.exportFile(targetIds, options);
      saveBlob(blob, `evaluation-results-${new Date().toISOString().slice(0, 10)}.xlsx`);
      setExportOpen(false);
    } catch (error) {
      setExportError(errorMessage(error, 'ส่งออกไฟล์ไม่สำเร็จ'));
    } finally {
      setExporting(false);
    }
  };

  const filtersActive = Boolean(search || facultyId !== 'all' || courseId !== 'all' || evaluationType !== 'all' || targetType !== 'all' || resultState !== 'all');

  return (
    <Stack spacing={3}>
      <PageHeader eyebrow="วิเคราะห์คะแนน" title="ผลการประเมิน" description="ดูผลลัพธ์ระดับผู้ถูกประเมินหนึ่งรายการต่อหนึ่งงาน พร้อมตรวจความคืบหน้า คะแนน และคำตอบรายข้อ" icon={AnalyticsOutlinedIcon} color="#312E81" gradientTo="#7C3AED" actions={<Button variant="soft" color="#FFFFFF" startIcon={FileDownloadOutlinedIcon} disabled={tab === 'overview' && !allRows.length} onClick={() => (tab === 'series' ? setSeriesExportOpen(true) : setExportOpen(true))}>ส่งออก Excel</Button>} />

      {loadError && <Alert severity="error">{loadError}</Alert>}
      {exportError && <Alert severity="error" onClose={() => setExportError(null)}>{exportError}</Alert>}

      {/* overview of single assignments | series (groups of rounds, e.g. 1 series = 4 rounds) */}
      <Tabs value={tab} onChange={(_, next) => setTab(next)} sx={{ borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { fontWeight: 600, minHeight: 48 } }}>
        <Tab value="overview" icon={<AnalyticsOutlinedIcon fontSize="small" />} iconPosition="start" label="ภาพรวมงานประเมิน" />
        <Tab value="series" icon={<TimelineOutlinedIcon fontSize="small" />} iconPosition="start" label="ชุดวงรอบ" />
      </Tabs>

      {tab === 'series' ? <SeriesScoresPanel exportOpen={seriesExportOpen} onExportClose={() => setSeriesExportOpen(false)} /> : (
        <>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="ผลลัพธ์ทั้งหมด" value={kpiLoading ? '—' : summary.total} icon={PeopleAltOutlinedIcon} color={ACCENT.violet} caption={`${summary.scored} รายการมีคะแนนแล้ว`} /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="คะแนนเฉลี่ย" value={!kpiLoading && summary.scored ? summary.average.toFixed(1) : '—'} icon={QueryStatsOutlinedIcon} color={ACCENT.violet} caption="เฉพาะผลที่คำนวณแล้ว" /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="อัตราผ่าน" value={kpiLoading || summary.passRate == null ? '—' : `${summary.passRate}%`} icon={TaskAltOutlinedIcon} color="#15803D" caption={`ผู้ประเมินตอบกลับ ${summary.completion}%`} /></Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="รอผล" value={kpiLoading ? '—' : summary.pending} icon={HourglassBottomOutlinedIcon} color="#B45309" caption="ยังไม่มีคำตอบที่ส่งแล้ว" /></Grid>
        </Grid>
        <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5, '& [data-filter-bar] > .MuiBox-root, & [data-filter-bar] .MuiFormControl-root': { flex: { md: '1 1 0' }, minWidth: { md: 0 } }, '& [data-filter-bar] .MuiFormControl-root:first-of-type': { flexGrow: { md: 1.6 } }, '& [data-filter-bar] > .MuiBox-root > .MuiButton-root:last-child': { mr: { md: -1.5 } } })}>
          <FilterBar
            disableCard
            search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาผู้ถูกประเมิน วิชา หรืองานประเมิน…' }}
            filters={[
              { key: 'faculty', label: 'คณะ', value: facultyId, onChange: setFacultyId, minWidth: 175, options: [{ value: 'all', label: 'ทุกคณะ' }, ...faculties.map((faculty) => ({ value: faculty.id, label: faculty.name }))] },
              { key: 'course', label: 'วิชา', value: courseId, onChange: setCourseId, minWidth: 180, options: [{ value: 'all', label: 'ทุกวิชา' }, ...courses.map((course) => ({ value: course.id, label: `${course.course_code} — ${course.name}` }))] },
              { key: 'type', label: 'รูปแบบ', value: evaluationType, onChange: setEvaluationType, minWidth: 150, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...EVALUATION_TYPES.map((type: EvaluationType) => ({ value: type, label: EVALUATION_TYPE_META[type].label }))] },
              { key: 'target', label: 'ผู้ถูกประเมิน', value: targetType, onChange: setTargetType, minWidth: 145, options: [{ value: 'all', label: 'ทุกประเภท' }, { value: 'STUDENT' satisfies TargetType, label: 'รายบุคคล' }, { value: 'GROUP' satisfies TargetType, label: 'กลุ่ม' }] },
              { key: 'result', label: 'ผลลัพธ์', value: resultState, onChange: setResultState, minWidth: 135, options: [{ value: 'all', label: 'ทุกผลลัพธ์' }, { value: 'PASSED', label: 'ผ่านเกณฑ์' }, { value: 'FAILED', label: 'ไม่ผ่านเกณฑ์' }, { value: 'COMPLETED', label: 'ประเมินครบแล้ว' }, { value: 'PARTIAL', label: 'ได้รับผลบางส่วน' }, { value: 'PENDING', label: 'รอผล' }] },
            ]}
            active={filtersActive}
            onReset={() => { setSearch(''); setFacultyId('all'); setCourseId('all'); setEvaluationType('all'); setTargetType('all'); setResultState('all'); }}
          />
        </Card>



        <Grid container spacing={2}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%' })}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>การกระจายคะแนน</Typography><Typography variant="body2" color="text.secondary">จำนวนผลลัพธ์ในแต่ละช่วงคะแนน · แตะจุดเพื่อดูรายวิชา</Typography></Box><AnalyticsOutlinedIcon sx={{ color: ACCENT.violet }} /></Stack>
              {summary.scored ? <ScoreDistributionAreaChart data={distribution} />
                : <Box sx={{ height: 240, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">{loading ? 'กำลังโหลดข้อมูล…' : 'ยังไม่มีข้อมูลคะแนน'}</Typography></Box>}
            </Card>
          </Grid>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 }, height: '100%' })}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography variant="subtitle1" sx={{ fontWeight: 600 }}>คะแนนเฉลี่ยรายวิชา</Typography><Typography variant="caption" color="text.secondary">เรียงจากคะแนนสูงไปต่ำ</Typography></Box><SchoolOutlinedIcon sx={{ color: ACCENT.violet, fontSize: 20 }} /></Stack>
              {chartCourses.length
                // same height as the curve beside it; thinner bars when there are only a few courses
                ? <CourseAverageRankChart data={chartCourses} height={Math.max(316, chartCourses.length * 40 + 70)} barHeight={chartCourses.length <= 4 ? '38%' : '58%'} />
                : <Box sx={{ height: 240, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">{loading ? 'กำลังโหลดข้อมูล…' : 'ยังไม่มีข้อมูลคะแนน'}</Typography></Box>}
            </Card>
          </Grid>
        </Grid>


        <Box>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>ผลลัพธ์รายผู้ถูกประเมิน</Typography>
          <Typography variant="body2" color="text.secondary">แต่ละแถวคือผลของผู้ถูกประเมินหนึ่งคน (หรือหนึ่งกลุ่ม) ในงานประเมินหนึ่งงาน</Typography>
        </Box>
        <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 1, sm: 1.5 } })}>
          <DataGrid rows={rows} columns={columns} getRowId={(row) => row.id} loading={loading} onRowClick={({ row }) => router.push(resultDetailHref(row))} disableRowSelectionOnClick rowHeight={76} pageSizeOptions={[10, 25, 50]} localeText={{ noRowsLabel: filtersActive ? 'ไม่พบผลการประเมินที่ตรงกับเงื่อนไขการค้นหา' : 'ยังไม่มีผลการประเมิน' }} initialState={{ pagination: { paginationModel: { page: 0, pageSize: 10 } }, sorting: { sortModel: [{ field: 'score', sort: 'desc' }] } }} sx={(theme) => ({
            ...dataGridSx(theme),
            minHeight: 475,
            '& .MuiDataGrid-columnHeaderTitle': { color: theme.palette.primary.main, fontWeight: 600 },
            '& .MuiDataGrid-columnHeader': { backgroundColor: alpha(theme.palette.primary.main, 0.08), px: 2 },
            '& .MuiDataGrid-cell': { borderBottom: 'none', display: 'flex', alignItems: 'center', lineHeight: 'normal', px: 2 },
            '& .MuiDataGrid-row': { cursor: 'pointer', transition: 'background-color .15s ease' },
            '& .MuiDataGrid-row:not(:last-of-type)': { borderBottom: '1px solid', borderColor: 'divider' },
            '& .MuiDataGrid-cell--textCenter': { justifyContent: 'center' },
            '& .MuiDataGrid-cell--textRight': { justifyContent: 'flex-end' },
            '& .MuiDataGrid-footerContainer': { borderTop: '1px solid', borderColor: 'divider', px: 1 },
          })} />
        </Card>
        </>
      )}

      <ExportScoresDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        rows={allRows}
        exporting={exporting}
        onExport={exportExcel}
      />
    </Stack>
  );
}
