'use client';


import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Card,
  CardContent,
  Divider,
  Grid,
  LinearProgress,
  Link as MuiLink,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import AutoGraphOutlinedIcon from '@mui/icons-material/AutoGraphOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import PageHeader from '@/components/common/PageHeader';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import {
  AssignmentTimelineChart,
  CourseProgressChart,
  EvaluatorWorkloadChart,
  TaskStatusDonut,
  WeeklyActivityChart,
} from '@/components/charts/DashboardApexCharts';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import { useScoreReport } from '@/components/score/useScoreReport';
import {
  ASSIGNMENT_STATUS_META,
  EVALUATION_TYPE_META,
  REPORT_ASSIGNMENT_STATUSES,
  REPORT_EVALUATION_TYPES,
  facultiesOf,
  type EvaluationAssignmentReport,
} from '@/data/scoreReport';

const DAY = 86_400_000;
const percent = (part: number, whole: number) => whole > 0 ? Math.round((part / whole) * 100) : 0;
const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit' });

function daysToDue(assignment: EvaluationAssignmentReport, now: number): number {
  return Math.ceil((new Date(assignment.due_at).getTime() - now) / DAY);
}

function weekStart(iso: string): number {
  const date = new Date(iso);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.getTime();
}

interface AssignmentStat {
  assignment: EvaluationAssignmentReport;
  total: number;
  completed: number;
  inProgress: number;
  waiting: number;
  pending: number;
  days: number;
}

function MetricCard({
  label,
  value,
  caption,
  color,
  icon: Icon,
  meter,
}: {
  label: string;
  value: React.ReactNode;
  caption: string;
  color: string;
  icon: typeof DonutLargeOutlinedIcon;
  meter?: number;
}) {
  const theme = useTheme();
  return (
    <Card
      sx={{
        ...softCard(theme),
        position: 'relative',
        height: '100%',
        overflow: 'hidden',
        borderRadius: 3,
        '&::after': {
          content: '\"\"',
          position: 'absolute',
          width: 96,
          height: 96,
          borderRadius: '50%',
          right: -34,
          top: -42,
          bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.13 : 0.07),
        },
      }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 40, height: 40, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color }}>
            <Icon sx={{ fontSize: 21 }} />
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 650 }}>{label}</Typography>
        </Stack>
        <Typography sx={{ mt: 1.5, fontSize: 32, lineHeight: 1, fontWeight: 850, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>{caption}</Typography>
        {meter != null && (
          <LinearProgress
            variant="determinate"
            value={meter}
            sx={{ mt: 1.5, height: 5, borderRadius: 99, bgcolor: alpha(color, 0.12), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 99 } }}
          />
        )}
      </CardContent>
    </Card>
  );
}

function Panel({
  eyebrow,
  title,
  caption,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  caption?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card sx={(theme) => ({ ...softCard(theme), height: '100%', borderRadius: 3, overflow: 'hidden' })}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="overline" sx={{ display: 'block', color: ACCENT.violet, fontWeight: 800, letterSpacing: '.1em', lineHeight: 1.2 }}>
              {eyebrow}
            </Typography>
            <Typography variant="h6" sx={{ mt: 0.35, fontWeight: 800 }}>{title}</Typography>
            {caption && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>{caption}</Typography>}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

function StatusLegend({ color, label, value, total }: { color: string; label: string; value: number; total: number }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      <Typography variant="body2" sx={{ flexGrow: 1 }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      <Typography variant="caption" color="text.secondary" sx={{ width: 34, textAlign: 'right' }}>{percent(value, total)}%</Typography>
    </Stack>
  );
}

function UrgentItem({ item, index }: { item: AssignmentStat; index: number }) {
  const theme = useTheme();
  const overdue = item.days < 0;
  const dueSoon = item.days >= 0 && item.days <= 7;
  const color = overdue ? ACCENT.red : dueSoon ? ACCENT.amber : ACCENT.blue;
  const dueLabel = overdue ? `เลย ${Math.abs(item.days)} วัน` : item.days === 0 ? 'วันนี้' : `อีก ${item.days} วัน`;
  const progress = percent(item.completed, item.total);

  return (
    <Stack direction="row" spacing={1.25} sx={{ py: 1.35, alignItems: 'flex-start' }}>
      <Box sx={{ width: 30, height: 30, borderRadius: 1.5, display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color, fontSize: 12, fontWeight: 850, flexShrink: 0 }}>
        {index + 1}
      </Box>
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>{item.assignment.title}</Typography>
          <Chip size="sm" variant="soft" color={color} label={dueLabel} />
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.65 }}>
          <Typography variant="caption" color="text.secondary">{item.assignment.course.course_code}</Typography>
          <Box sx={{ flexGrow: 1 }}>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{ height: 5, borderRadius: 99, bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.2 : 0.1), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 99 } }}
            />
          </Box>
          <Typography variant="caption" sx={{ fontWeight: 750, minWidth: 46, textAlign: 'right' }}>ค้าง {item.pending}</Typography>
        </Stack>
      </Box>
    </Stack>
  );
}

function EmptyChart({ text }: { text: string }) {
  return (
    <Stack sx={{ height: 300, alignItems: 'center', justifyContent: 'center' }}>
      <CheckCircleRoundedIcon sx={{ fontSize: 38, color: 'text.disabled' }} />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{text}</Typography>
    </Stack>
  );
}

export default function DashboardPage() {
  const [facultyId, setFacultyId] = React.useState('all');
  const [assignmentStatus, setAssignmentStatus] = React.useState('all');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const report = useScoreReport('dashboard');
  // "ตอนนี้" ของรายงาน = เวลาที่ server สร้างข้อมูล (เวลาไทยแบบเดียวกับวันที่ในงาน)
  const refreshedAt = report.generatedAt;
  const now = refreshedAt?.getTime() ?? 0;
  const faculties = React.useMemo(() => facultiesOf(report.assignments), [report.assignments]);

  const assignments = React.useMemo(
    () => report.assignments.filter((assignment) =>
      (facultyId === 'all' || assignment.course.department.faculty_id === facultyId) &&
      (assignmentStatus === 'all' || assignment.status.code === assignmentStatus) &&
      (evaluationType === 'all' || assignment.evaluation_type === evaluationType),
    ),
    [assignmentStatus, evaluationType, facultyId, report.assignments],
  );

  const stats = React.useMemo<AssignmentStat[]>(() => assignments.map((assignment) => {
    const completed = assignment.matches.filter((match) => match.task.status.code === 'COMPLETED').length;
    const inProgress = assignment.matches.filter((match) => match.task.status.code === 'IN_PROGRESS').length;
    const waiting = assignment.matches.length - completed - inProgress;
    return { assignment, total: assignment.matches.length, completed, inProgress, waiting, pending: waiting + inProgress, days: daysToDue(assignment, now) };
  }), [assignments, now]);

  const aggregate = React.useMemo(() => {
    const total = stats.reduce((sum, item) => sum + item.total, 0);
    const completed = stats.reduce((sum, item) => sum + item.completed, 0);
    const inProgress = stats.reduce((sum, item) => sum + item.inProgress, 0);
    const waiting = stats.reduce((sum, item) => sum + item.waiting, 0);
    const overdue = stats.filter((item) => item.days < 0 && item.assignment.status.code !== 'CLOSED').reduce((sum, item) => sum + item.pending, 0);
    const dueSoon = stats.filter((item) => item.days >= 0 && item.days <= 7 && item.assignment.status.code !== 'CLOSED').reduce((sum, item) => sum + item.pending, 0);
    return { total, completed, inProgress, waiting, pending: inProgress + waiting, overdue, dueSoon, progress: percent(completed, total) };
  }, [stats]);

  const weeklyActivity = React.useMemo(() => {
    const started = new Map<number, number>();
    const submitted = new Map<number, number>();
    assignments.forEach((assignment) => assignment.matches.forEach((match) => {
      if (match.task.started_at) {
        const week = weekStart(match.task.started_at);
        started.set(week, (started.get(week) ?? 0) + 1);
      }
      if (match.task.latest_response?.submitted_at) {
        const week = weekStart(match.task.latest_response.submitted_at);
        submitted.set(week, (submitted.get(week) ?? 0) + 1);
      }
    }));
    const currentWeek = weekStart(new Date(now).toISOString());
    return Array.from({ length: 8 }, (_, index) => {
      const week = currentWeek - (7 - index) * 7 * DAY;
      return {
        label: dateFormat.format(new Date(week)).replace(/\s\d{4}$/, ''),
        started: started.get(week) ?? 0,
        submitted: submitted.get(week) ?? 0,
      };
    });
  }, [assignments, now]);

  const courseProgress = React.useMemo(() => Array.from(new Set(assignments.map((assignment) => assignment.course_id))).map((courseId) => {
    const courseStats = stats.filter((item) => item.assignment.course_id === courseId);
    const total = courseStats.reduce((sum, item) => sum + item.total, 0);
    const completed = courseStats.reduce((sum, item) => sum + item.completed, 0);
    const value = percent(completed, total);
    return {
      label: courseStats[0]?.assignment.course.course_code ?? courseId,
      value,
      color: value >= 80 ? ACCENT.green : value >= 50 ? ACCENT.violet : value > 0 ? ACCENT.amber : ACCENT.slate,
    };
  }).sort((a, b) => a.value - b.value), [assignments, stats]);

  const evaluatorWorkload = React.useMemo(() => {
    const loads = new Map<string, { label: string; waiting: number; inProgress: number }>();
    assignments.forEach((assignment) => assignment.matches.forEach((match) => {
      if (match.task.status.code === 'COMPLETED') return;
      const current = loads.get(match.evaluator.user_id) ?? { label: match.evaluator.user.name, waiting: 0, inProgress: 0 };
      if (match.task.status.code === 'IN_PROGRESS') current.inProgress += 1;
      else current.waiting += 1;
      loads.set(match.evaluator.user_id, current);
    }));
    return Array.from(loads.values()).sort((a, b) => (b.waiting + b.inProgress) - (a.waiting + a.inProgress)).slice(0, 6);
  }, [assignments]);

  const timeline = React.useMemo(() => stats
    .slice()
    .sort((a, b) => new Date(a.assignment.due_at).getTime() - new Date(b.assignment.due_at).getTime())
    .map((item) => ({
      label: `${item.assignment.course.course_code} · ${item.assignment.title}`,
      start: new Date(item.assignment.start_at).getTime(),
      end: new Date(item.assignment.due_at).getTime(),
      color: item.assignment.status.code === 'CLOSED' ? ACCENT.green : item.days < 0 ? ACCENT.red : item.days <= 7 ? ACCENT.amber : item.assignment.status.code === 'SCHEDULED' ? ACCENT.blue : ACCENT.violet,
    })), [stats]);

  const urgent = React.useMemo(() => stats
    .filter((item) => item.pending > 0 && item.assignment.status.code !== 'CLOSED')
    .sort((a, b) => a.days - b.days || b.pending - a.pending)
    .slice(0, 4), [stats]);

  const statusSegments = [
    { label: 'เสร็จสิ้น', value: aggregate.completed, color: ACCENT.green },
    { label: 'กำลังประเมิน', value: aggregate.inProgress, color: ACCENT.blue },
    { label: 'ยังไม่เริ่ม', value: aggregate.waiting, color: ACCENT.amber },
  ];
  const filtersActive = facultyId !== 'all' || assignmentStatus !== 'all' || evaluationType !== 'all';

  return (
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      <PageHeader
        eyebrow="EVALUATION CONTROL CENTER"
        title="แดชบอร์ดการประเมิน"
        icon={AutoGraphOutlinedIcon}
        color="#312E81"
        gradientTo="#7C3AED"
        description="มองเห็นจังหวะการส่งงาน กำหนดส่ง และภาระผู้ประเมิน เพื่อจัดการงานที่ต้องลงมือก่อน"
        actions={
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <Box>
              <Typography variant="caption" sx={{ display: 'block', color: 'inherit', opacity: 0.72 }}>อัปเดตล่าสุด</Typography>
              <Typography variant="body2" sx={{ fontWeight: 750, color: 'inherit' }}>{refreshedAt ? timeFormat.format(refreshedAt) : '—'}</Typography>
            </Box>
            <Button variant="soft" color="#ffffff" startIcon={RefreshIcon} disabled={report.loading} onClick={report.reload}>รีเฟรช</Button>
          </Stack>
        }
      />
      <PageLoadingOverlay open={report.loading} title="กำลังโหลดแดชบอร์ด" description="ระบบกำลังดึงงานประเมินและสถานะล่าสุด" />
      {report.error && <Alert severity="error">{report.error}</Alert>}

      <FilterBar
        filters={[
          { key: 'faculty', label: 'คณะ', value: facultyId, onChange: setFacultyId, minWidth: 220, options: [{ value: 'all', label: 'ทุกคณะ' }, ...faculties.map((faculty) => ({ value: faculty.id, label: faculty.name }))] },
          { key: 'status', label: 'สถานะงาน', value: assignmentStatus, onChange: setAssignmentStatus, minWidth: 160, options: [{ value: 'all', label: 'ทุกสถานะ' }, ...REPORT_ASSIGNMENT_STATUSES.map((status) => ({ value: status, label: ASSIGNMENT_STATUS_META[status].label }))] },
          { key: 'type', label: 'รูปแบบประเมิน', value: evaluationType, onChange: setEvaluationType, minWidth: 170, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...REPORT_EVALUATION_TYPES.map((type) => ({ value: type, label: EVALUATION_TYPE_META[type].label }))] },
        ]}
        active={filtersActive}
        onReset={() => { setFacultyId('all'); setAssignmentStatus('all'); setEvaluationType('all'); }}
        leading={<Typography variant="body2" sx={{ fontWeight: 700 }}>{assignments.length} งานมอบหมาย</Typography>}
        actions={<Typography variant="caption" color="text.secondary">ข้อมูล ณ {refreshedAt ? dateFormat.format(refreshedAt) : '—'}</Typography>}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <MetricCard label="ความคืบหน้ารวม" value={`${aggregate.progress}%`} caption={`เสร็จแล้ว ${aggregate.completed} จาก ${aggregate.total} task`} icon={DonutLargeOutlinedIcon} color={ACCENT.violet} meter={aggregate.progress} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <MetricCard label="งานค้างประเมิน" value={aggregate.pending} caption={`กำลังทำ ${aggregate.inProgress} · ยังไม่เริ่ม ${aggregate.waiting}`} icon={PendingActionsOutlinedIcon} color={ACCENT.amber} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <MetricCard label="เลยกำหนด" value={aggregate.overdue} caption={aggregate.overdue > 0 ? 'ต้องติดตามผู้ประเมินทันที' : 'ไม่มีรายการเลยกำหนด'} icon={ReportProblemOutlinedIcon} color={ACCENT.red} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <MetricCard label="ครบกำหนดใน 7 วัน" value={aggregate.dueSoon} caption="นับเฉพาะ task ที่ยังไม่เสร็จ" icon={ScheduleOutlinedIcon} color={ACCENT.pink} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel eyebrow="ACTIVITY" title="จังหวะการทำแบบประเมิน" caption="จำนวน task ที่เริ่มทำและส่ง response ในแต่ละสัปดาห์">
            <WeeklyActivityChart data={weeklyActivity} height={320} />
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel eyebrow="TASK STATUS" title="สถานะงานทั้งหมด" caption={`${aggregate.total} task ในมุมมองนี้`}>
            <TaskStatusDonut segments={statusSegments} centerValue={`${aggregate.progress}%`} height={245} />
            <Stack spacing={1.15} sx={{ px: 1, mt: -1 }}>
              {statusSegments.map((segment) => <StatusLegend key={segment.label} {...segment} total={aggregate.total} />)}
            </Stack>
          </Panel>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel eyebrow="SCHEDULE" title="Timeline งานประเมิน" caption="สีแดงคือเลยกำหนด · สีเหลืองคือครบกำหนดภายใน 7 วัน">
            {timeline.length > 0 ? <AssignmentTimelineChart data={timeline} height={350} /> : <EmptyChart text="ไม่มีงานในมุมมองนี้" />}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel
            eyebrow="ACTION QUEUE"
            title="รายการที่ต้องจัดการ"
            caption="เรียงตามความเร่งด่วนและจำนวนงานค้าง"
            action={<MuiLink component={Link} href="/evaluation/assignment" underline="none" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, color: ACCENT.violet, fontSize: 12, fontWeight: 750 }}>ดูทั้งหมด <ArrowOutwardIcon sx={{ fontSize: 14 }} /></MuiLink>}
          >
            {urgent.length > 0 ? (
              <Stack divider={<Divider flexItem />} sx={{ mt: 1 }}>
                {urgent.map((item, index) => <UrgentItem key={item.assignment.id} item={item} index={index} />)}
              </Stack>
            ) : <EmptyChart text="ไม่มีงานค้างในมุมมองนี้" />}
          </Panel>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Panel eyebrow="COURSE HEALTH" title="ความคืบหน้ารายวิชา" caption="เปอร์เซ็นต์ task ที่เสร็จสิ้น เรียงจากน้อยไปมาก">
            {courseProgress.length > 0 ? <CourseProgressChart data={courseProgress} height={320} /> : <EmptyChart text="ไม่มีข้อมูลรายวิชา" />}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Panel eyebrow="WORKLOAD" title="ภาระงานผู้ประเมิน" caption="แยก task ที่ยังไม่เริ่มและกำลังดำเนินการ">
            {evaluatorWorkload.length > 0 ? <EvaluatorWorkloadChart data={evaluatorWorkload} height={320} /> : <EmptyChart text="ผู้ประเมินส่งงานครบแล้ว" />}
          </Panel>
        </Grid>
      </Grid>

      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <CheckCircleRoundedIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
        <Typography variant="caption" color="text.secondary">
          คำนวณจากงานมอบหมาย → งานประเมินของผู้ประเมิน → คำตอบที่ส่งแล้ว ตามสิทธิ์ที่คุณเห็นได้
        </Typography>
      </Stack>
    </Stack>
  );
}
