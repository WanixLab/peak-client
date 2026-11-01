'use client';

import * as React from 'react';
import AnswerResults from '@/components/score/AnswerResults';
import {
  Alert,
  Box,
  Card,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid';
import AnalyticsOutlinedIcon from '@mui/icons-material/AnalyticsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import CloseIcon from '@mui/icons-material/Close';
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
import { CourseAverageChart, ScoreDistributionChart } from '@/components/charts/ScoreReportApexCharts';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import { useScoreReport } from '@/components/score/useScoreReport';
import {
  EVALUATION_TYPE_META,
  REPORT_EVALUATION_TYPES,
  answerText,
  evaluationTypeMeta,
  evaluatorName,
  facultiesOf,
  isSubmitted,
  resultStateFor,
  type AssignmentMatchReport,
  type AssignmentTargetReport,
  type EvaluationAssignmentReport,
  type EvaluationResultReport,
  type EvaluationType,
  type TargetType,
} from '@/data/scoreReport';

const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
const dateTimeFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

interface ScoreResultRow {
  id: string;
  assignment: EvaluationAssignmentReport;
  target: AssignmentTargetReport;
  result?: EvaluationResultReport;
  matches: AssignmentMatchReport[];
  submittedCount: number;
  evaluatorCount: number;
  score: number | null;
  resultState: ReturnType<typeof resultStateFor>;
}

/** หนึ่งแถว = ผลสรุปของเป้าหมายหนึ่งรายในงานประเมินหนึ่งงาน */
const rowsOf = (assignments: EvaluationAssignmentReport[]): ScoreResultRow[] => assignments.flatMap((assignment) => assignment.targets.map((target) => {
  const matches = assignment.matches.filter((match) => match.assignment_target_id === target.id);
  const result = assignment.results.find((item) => item.assignment_target_id === target.id);
  const submittedCount = matches.filter((match) => isSubmitted(match.task.latest_response)).length;
  return {
    id: `${assignment.id}:${target.id}`,
    assignment,
    target,
    result,
    matches,
    submittedCount,
    evaluatorCount: matches.length,
    score: result?.score_percent ?? null,
    resultState: resultStateFor(result, submittedCount, matches.length),
  };
}));

const stateMeta = {
  PASSED: { label: 'ผ่านเกณฑ์', color: ACCENT.green },
  FAILED: { label: 'ไม่ผ่านเกณฑ์', color: ACCENT.red },
  COMPLETED: { label: 'ประเมินครบแล้ว', color: ACCENT.blue },
  PARTIAL: { label: 'ได้รับผลบางส่วน', color: ACCENT.cyan },
  PENDING: { label: 'รอผล', color: ACCENT.amber },
};

function exportCsv(rows: ScoreResultRow[]) {
  const cells = [
    ['ผู้ถูกประเมิน', 'ประเภทเป้าหมาย', 'รหัสวิชา', 'วิชา', 'งานประเมิน', 'รูปแบบ', 'คะแนน', 'ผลลัพธ์', 'ผู้ประเมินส่งแล้ว', 'ผู้ประเมินทั้งหมด', 'คำนวณล่าสุด', 'คำตอบรายข้อ'],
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
      row.matches.flatMap((match, index) => {
        const response = match.task.latest_response;
        if (!isSubmitted(response)) return [];
        const name = evaluatorName(row.assignment, match, index);
        return row.assignment.fields.map((field) => `${name} · ${field.label}: ${answerText(field, response.answers.find((answer) => answer.field_id === field.id)?.value ?? null)}`);
      }).join('\n'),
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

function ResultDetailDialog({ row, onClose }: { row: ScoreResultRow | null; onClose: () => void }) {
  if (!row) return null;
  const { assignment, target, matches, result } = row;
  const values = matches.flatMap((match) => !isSubmitted(match.task.latest_response) || match.task.latest_response.score_percent == null ? [] : [match.task.latest_response.score_percent]);
  const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const completion = row.evaluatorCount ? Math.round((row.submittedCount / row.evaluatorCount) * 100) : 0;

  return (
    <Dialog open maxWidth="md" fullWidth onClose={onClose} slotProps={{ paper: { sx: { borderRadius: 2.25 } } }}>
      <DialogTitle sx={{ p: { xs: 2, sm: 2.5 }, pb: 1.5 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
          <Box sx={{ width: 42, height: 42, flexShrink: 0, borderRadius: 2.25, display: 'grid', placeItems: 'center', bgcolor: alpha(ACCENT.violet, 0.1), color: ACCENT.violet }}>
            {target.target_type === 'GROUP' ? <GroupsOutlinedIcon /> : <PersonOutlineIcon />}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>{target.name}</Typography>
            <Typography variant="body2" color="text.secondary">{assignment.course.course_code} · {assignment.title}</Typography>
          </Box>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: { xs: 2, sm: 2.5 }, pt: '12px !important' }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Card sx={(theme) => ({ ...softCard(theme), p: 2, height: '100%' })}>
              <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 600 }}>ผลที่บันทึกในระบบ</Typography>
              <Typography variant={assignment.has_scoring ? "h2" : "h5"} sx={{ mt: 0.75, fontWeight: 600, color: stateMeta[row.resultState].color, fontVariantNumeric: 'tabular-nums' }}>{row.score == null ? (row.assignment.has_scoring ? '—' : 'ไม่มีคะแนน') : row.score.toFixed(1)}</Typography>
              <Typography variant="body2" sx={{ color: stateMeta[row.resultState].color, fontWeight: 500 }}>{stateMeta[row.resultState].label}</Typography>
              <Divider sx={{ my: 2 }} />
              {assignment.has_scoring && <Stack spacing={1.2}>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">คะแนนต่ำสุด</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? Math.min(...values).toFixed(1) : '—'}</Typography></Stack>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">คะแนนเฉลี่ย</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? average.toFixed(1) : '—'}</Typography></Stack>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">คะแนนสูงสุด</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? Math.max(...values).toFixed(1) : '—'}</Typography></Stack>
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">ช่วงคะแนน</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? (Math.max(...values) - Math.min(...values)).toFixed(1) : '—'}</Typography></Stack>
              </Stack>}
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 8 }}>
            <Card sx={(theme) => ({ ...softCard(theme), p: 2, height: '100%' })}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography variant="subtitle1" sx={{ fontWeight: 600 }}>ความคืบหน้าผู้ประเมิน</Typography><Typography variant="caption" color="text.secondary">ส่งแล้ว {row.submittedCount} จาก {row.evaluatorCount} คน</Typography></Box><Typography variant="h6" sx={{ fontWeight: 600, color: ACCENT.violet }}>{completion}%</Typography></Stack>
              <LinearProgress variant="determinate" value={completion} sx={{ mt: 1.25, mb: 2, height: 8, borderRadius: 99, bgcolor: alpha(ACCENT.violet, 0.1), '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: ACCENT.violet } }} />
              <Stack spacing={1}>
                {matches.map((match, index) => {
                  const response = match.task.latest_response;
                  const submitted = isSubmitted(response);
                  const hasScore = submitted && response.score_percent != null;
                  return (
                    <Stack key={match.id} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.15, borderRadius: 1.75, border: '1px solid', borderColor: 'divider' }}>
                      <Box sx={{ width: 32, height: 32, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha(submitted ? ACCENT.green : ACCENT.amber, 0.11), color: submitted ? ACCENT.green : ACCENT.amber }}>{submitted ? <CheckCircleOutlineIcon sx={{ fontSize: 18 }} /> : <HourglassBottomOutlinedIcon sx={{ fontSize: 18 }} />}</Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{evaluatorName(assignment, match, index)}</Typography><Typography variant="caption" color="text.secondary">{response?.submitted_at ? `ส่ง ${dateTimeFormat.format(new Date(response.submitted_at))}` : match.task.status.name}</Typography></Box>
                      <Typography variant="body2" sx={{ fontWeight: 500, color: hasScore ? 'text.primary' : 'text.disabled' }}>{hasScore ? response.score_percent?.toFixed(1) : submitted ? 'ส่งแล้ว' : '—'}</Typography>
                    </Stack>
                  );
                })}
              </Stack>
            </Card>
          </Grid>
        </Grid>

        <Card sx={(theme) => ({ ...softCard(theme), p: 2, mt: 2 })}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">รูปแบบ</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{evaluationTypeMeta(assignment.evaluation_type).label}</Typography></Grid>
            <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">กำหนดส่ง</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{dateFormat.format(new Date(assignment.due_at))}</Typography></Grid>
            <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">การเปิดเผย</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{assignment.is_anonymous ? 'ไม่เปิดเผยผู้ประเมิน' : 'แสดงชื่อผู้ประเมิน'}</Typography></Grid>
            <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">คำนวณล่าสุด</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{result?.calculated_at ? dateTimeFormat.format(new Date(result.calculated_at)) : 'ยังไม่คำนวณ'}</Typography></Grid>
          </Grid>
        </Card>
        <AnswerResults assignment={assignment} matches={matches} />
      </DialogContent>
    </Dialog>
  );
}

export default function ViewScoresPage() {
  const { assignments, loading, error } = useScoreReport('all');
  const allRows = React.useMemo(() => rowsOf(assignments), [assignments]);
  const faculties = React.useMemo(() => facultiesOf(assignments), [assignments]);
  const [search, setSearch] = React.useState('');
  const [facultyId, setFacultyId] = React.useState('all');
  const [courseId, setCourseId] = React.useState('all');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const [targetType, setTargetType] = React.useState('all');
  const [resultState, setResultState] = React.useState('all');
  const [detail, setDetail] = React.useState<ScoreResultRow | null>(null);

  const courses = React.useMemo(() => Array.from(new Map(assignments.map((assignment) => [assignment.course.id, assignment.course])).values()), [assignments]);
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

  const summary = React.useMemo(() => {
    const scored = rows.filter((row) => row.score != null);
    const average = scored.length ? scored.reduce((sum, row) => sum + (row.score ?? 0), 0) / scored.length : 0;
    const judged = rows.filter((row) => row.result?.is_passed != null);
    const passed = judged.filter((row) => row.resultState === 'PASSED').length;
    const totalEvaluators = rows.reduce((sum, row) => sum + row.evaluatorCount, 0);
    const submitted = rows.reduce((sum, row) => sum + row.submittedCount, 0);
    return { total: rows.length, scored: scored.length, average, passRate: judged.length ? Math.round((passed / judged.length) * 100) : null, pending: rows.filter((row) => row.resultState === 'PENDING').length, completion: totalEvaluators ? Math.round((submitted / totalEvaluators) * 100) : 0 };
  }, [rows]);

  const distribution = React.useMemo(() => {
    const bins = [
      { label: '< 50', min: 0, max: 49.999, count: 0 },
      { label: '50–59', min: 50, max: 59.999, count: 0 },
      { label: '60–69', min: 60, max: 69.999, count: 0 },
      { label: '70–79', min: 70, max: 79.999, count: 0 },
      { label: '80–100', min: 80, max: 100, count: 0 },
    ];
    rows.forEach((row) => { if (row.score != null) { const bin = bins.find((bin) => row.score! >= bin.min && row.score! <= bin.max); if (bin) bin.count += 1; } });
    return bins.map(({ label, count }) => ({ label, count }));
  }, [rows]);

  const courseAverages = React.useMemo(() => Array.from(rows.reduce((map, row) => {
    if (row.score == null) return map;
    const key = row.assignment.course.course_code;
    const current = map.get(key) ?? [];
    current.push(row.score);
    map.set(key, current);
    return map;
  }, new Map<string, number[]>())).map(([label, scores]) => ({ label, average: scores.reduce((sum, value) => sum + value, 0) / scores.length, results: scores.length })).sort((a, b) => b.average - a.average), [rows]);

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
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => { const meta = evaluationTypeMeta(row.assignment.evaluation_type); return <Chip size="sm" variant="soft" color={meta.color} label={meta.label} />; },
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
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <Chip size="sm" variant={row.resultState === 'PENDING' ? 'outlined' : 'soft'} color={stateMeta[row.resultState].color} label={stateMeta[row.resultState].label} />,
    },
    {
      field: 'actions', headerName: '', width: 58, sortable: false, filterable: false, align: 'center',
      renderCell: ({ row }: GridRenderCellParams<ScoreResultRow>) => <IconButton size="small" aria-label="ดูรายละเอียด" onClick={() => setDetail(row)}><OpenInNewOutlinedIcon sx={{ fontSize: 19 }} /></IconButton>,
    },
  ], []);

  const filtersActive = Boolean(search || facultyId !== 'all' || courseId !== 'all' || evaluationType !== 'all' || targetType !== 'all' || resultState !== 'all');

  return (
    <Stack spacing={3}>
      <PageHeader eyebrow="วิเคราะห์คะแนน" title="ผลการประเมิน" description="ดูผลลัพธ์ระดับผู้ถูกประเมินหนึ่งรายการต่อหนึ่งงาน พร้อมตรวจความคืบหน้า คะแนน และคำตอบรายข้อ" icon={AnalyticsOutlinedIcon} color="#0F172A" gradientTo="#4338CA" actions={<Button variant="soft" color="#FFFFFF" startIcon={FileDownloadOutlinedIcon} disabled={!rows.length} onClick={() => exportCsv(rows)}>ส่งออก CSV</Button>} />
      <PageLoadingOverlay open={loading} title="กำลังโหลดผลการประเมิน" description="ระบบกำลังดึงผลสรุปของผู้ถูกประเมินทุกรายการ" />
      {error && <Alert severity="error">{error}</Alert>}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="ผลลัพธ์ทั้งหมด" value={summary.total} icon={PeopleAltOutlinedIcon} color={ACCENT.violet} caption={`${summary.scored} รายการมีคะแนนแล้ว`} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="คะแนนเฉลี่ย" value={summary.scored ? summary.average.toFixed(1) : '—'} icon={QueryStatsOutlinedIcon} color={ACCENT.blue} caption="เฉพาะผลที่คำนวณแล้ว" /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="อัตราผ่าน" value={summary.passRate == null ? '—' : `${summary.passRate}%`} icon={TaskAltOutlinedIcon} color={ACCENT.green} caption={`ผู้ประเมินตอบกลับ ${summary.completion}%`} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label="รอผล" value={summary.pending} icon={HourglassBottomOutlinedIcon} color={ACCENT.amber} caption="ยังไม่มีคำตอบที่ส่งแล้ว" /></Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 }, height: '100%' })}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>การกระจายคะแนน</Typography><Typography variant="body2" color="text.secondary">จำนวนผลลัพธ์ในแต่ละช่วงคะแนน</Typography></Box><AnalyticsOutlinedIcon sx={{ color: ACCENT.violet }} /></Stack>
            <ScoreDistributionChart data={distribution} />
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 }, height: '100%' })}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>คะแนนเฉลี่ยรายวิชา</Typography><Typography variant="body2" color="text.secondary">เปรียบเทียบจากตัวกรองปัจจุบัน</Typography></Box><SchoolOutlinedIcon sx={{ color: ACCENT.blue }} /></Stack>
            {courseAverages.length ? <CourseAverageChart data={courseAverages} /> : <Box sx={{ height: 260, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">ยังไม่มีข้อมูลคะแนน</Typography></Box>}
          </Card>
        </Grid>
      </Grid>

      <Box><Typography variant="h6" sx={{ fontWeight: 600 }}>สำรวจผลลัพธ์</Typography><Typography variant="body2" color="text.secondary">หนึ่งแถวคือผลลัพธ์สรุปของผู้ถูกประเมินหนึ่งคนหรือหนึ่งกลุ่มในแต่ละงาน</Typography></Box>
      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาผู้ถูกประเมิน วิชา หรืองานประเมิน…' }}
        filters={[
          { key: 'faculty', label: 'คณะ', value: facultyId, onChange: setFacultyId, minWidth: 175, options: [{ value: 'all', label: 'ทุกคณะ' }, ...faculties.map((faculty) => ({ value: faculty.id, label: faculty.name }))] },
          { key: 'course', label: 'วิชา', value: courseId, onChange: setCourseId, minWidth: 180, options: [{ value: 'all', label: 'ทุกวิชา' }, ...courses.map((course) => ({ value: course.id, label: `${course.course_code} — ${course.name}` }))] },
          { key: 'type', label: 'รูปแบบ', value: evaluationType, onChange: setEvaluationType, minWidth: 150, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...REPORT_EVALUATION_TYPES.map((type: EvaluationType) => ({ value: type, label: EVALUATION_TYPE_META[type].label }))] },
          { key: 'target', label: 'ผู้ถูกประเมิน', value: targetType, onChange: setTargetType, minWidth: 145, options: [{ value: 'all', label: 'ทุกประเภท' }, { value: 'STUDENT' satisfies TargetType, label: 'รายบุคคล' }, { value: 'GROUP' satisfies TargetType, label: 'กลุ่ม' }] },
          { key: 'result', label: 'ผลลัพธ์', value: resultState, onChange: setResultState, minWidth: 135, options: [{ value: 'all', label: 'ทุกผลลัพธ์' }, { value: 'PASSED', label: 'ผ่านเกณฑ์' }, { value: 'FAILED', label: 'ไม่ผ่านเกณฑ์' }, { value: 'COMPLETED', label: 'ประเมินครบแล้ว' }, { value: 'PARTIAL', label: 'ได้รับผลบางส่วน' }, { value: 'PENDING', label: 'รอผล' }] },
        ]}
        active={filtersActive}
        onReset={() => { setSearch(''); setFacultyId('all'); setCourseId('all'); setEvaluationType('all'); setTargetType('all'); setResultState('all'); }}
      />

      <Card sx={softCard}>
        <DataGrid rows={rows} columns={columns} getRowId={(row) => row.id} disableRowSelectionOnClick rowHeight={76} pageSizeOptions={[10, 25, 50]} initialState={{ pagination: { paginationModel: { page: 0, pageSize: 10 } }, sorting: { sortModel: [{ field: 'score', sort: 'desc' }] } }} sx={{
          border: 0,
          minHeight: 475,
          '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 600 },
          '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center', lineHeight: 'normal' },
          '& .MuiDataGrid-cell--textCenter': { justifyContent: 'center' },
          '& .MuiDataGrid-cell--textRight': { justifyContent: 'flex-end' },
        }} />
      </Card>
      <ResultDetailDialog row={detail} onClose={() => setDetail(null)} />
    </Stack>
  );
}
