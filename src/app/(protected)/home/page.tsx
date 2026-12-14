'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import EmptyState from '@/components/common/EmptyState';
import * as React from 'react';
import Link from 'next/link';
import { Avatar, Box, Card, CircularProgress, Grid, LinearProgress, Skeleton, Stack, Typography } from '@mui/material';
import { alpha, useTheme, type SxProps, type Theme } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import ScheduleIcon from '@mui/icons-material/Schedule';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import EditNoteIcon from '@mui/icons-material/EditNote';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import InsightsIcon from '@mui/icons-material/Insights';
import SchoolIcon from '@mui/icons-material/School';
import { useAppSelector } from '@/redux/hooks';
import PageHeader from '@/components/common/PageHeader';
import KpiCard from '@/components/common/KpiCard';
import { useMyEvaluations } from '@/components/evaluation/useMyEvaluations';
import { EVALUATIONS_PATH, scheduleOf, statusOf, type EvaluationTask } from '@/data/myEvaluations';
import { getReport } from '@/services/scoreReportService';
import { list as listTerms } from '@/services/academicTermService';
import type { AcademicTermDto, ScoreReportDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { useToastOnChange } from '@/components/common/AppToast';
import { getHomeContent, getRoleIcon, getRoleMeta } from './homeContent';
import { uiPx } from '@/lib/fontScale';

const noop = () => () => {};
const DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

/** เงาบาง ๆ คู่กับเส้นขอบ ให้การ์ดดูเรียบและเป็นทางการ */
const SHADOW = {
  base: '0 1px 2px rgba(15,23,42,0.04), 0 4px 12px -6px rgba(15,23,42,0.08)',
  baseDark: '0 1px 2px rgba(0,0,0,0.4)',
};

/**
 * คำทักทายตามช่วงเวลา อ่านผ่าน `useSyncExternalStore` เพื่อให้ฝั่งเซิร์ฟเวอร์
 * เรนเดอร์ค่ากลาง ๆ เสมอ แล้วฝั่งไคลเอนต์ค่อยสลับเป็นคำทักทายตามเวลาท้องถิ่นหลัง
 * hydration — ไม่มี mismatch และไม่มีการ setState ใน effect
 */
function useGreeting() {
  return React.useSyncExternalStore(
    noop,
    () => {
      const hour = new Date().getHours();
      return hour < 12 ? 'สวัสดีตอนเช้า' : hour < 18 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น';
    },
    () => 'ยินดีต้อนรับกลับมา',
  );
}

/** บทบาทหลักของผู้ใช้ (ตัวแรกในรายการบทบาท) */
function usePrimaryRole(): string | undefined {
  const user = useAppSelector((state) => state.auth.user);
  return user?.roles?.[0] ?? user?.role;
}

/**
 * ข้อมูลเสริมของหน้าแรก: ผลคะแนนของผู้ใช้ (`/view-score/my`) และปีการศึกษา
 * ทั้งสองส่วนไม่บังคับ — ถ้าโหลดไม่ได้ (เช่นไม่มีสิทธิ์) ก็แค่ซ่อนการ์ดนั้น
 */
function useHomeExtras() {
  const [report, setReport] = React.useState<ScoreReportDto | null>(null);
  const [terms, setTerms] = React.useState<AcademicTermDto[]>([]);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    Promise.allSettled([getReport('mine'), listTerms()]).then(([reportRes, termsRes]) => {
      if (!active) return;
      if (reportRes.status === 'fulfilled') setReport(reportRes.value);
      if (termsRes.status === 'fulfilled') setTerms(termsRes.value);
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  return { report, terms, ready };
}

/** วันที่/เวลาแบบไทยสั้น ๆ */
const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** เวลาที่เหลือก่อนครบกำหนด แบบอ่านง่าย */
function remaining(dueAt: string, now: number) {
  const ms = Date.parse(dueAt) - now;
  if (ms <= 0) return 'ครบกำหนดแล้ว';
  const days = Math.floor(ms / DAY);
  if (days >= 1) return `เหลือ ${days} วัน`;
  const hours = Math.floor(ms / (60 * 60 * 1000));
  return hours >= 1 ? `เหลือ ${hours} ชม.` : 'ใกล้ครบกำหนด';
}

const startOfDay = (time: number) => {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** สรุปงานประเมินของผู้ใช้จากข้อมูลจริง */
function summarize(tasks: EvaluationTask[], now: number) {
  const mine = tasks.filter((task) => task.is_mine);
  const todo = mine
    .filter((task) => scheduleOf(task, now) === 'open' && statusOf(task) !== 'submitted')
    .sort((a, b) => Date.parse(a.assignment.due_at) - Date.parse(b.assignment.due_at));
  const dueSoon = todo.filter((task) => Date.parse(task.assignment.due_at) - now <= 7 * DAY);
  const drafts = todo.filter((task) => statusOf(task) === 'draft');
  const submitted = mine
    .filter((task) => statusOf(task) === 'submitted' && task.response.submitted_at)
    .sort((a, b) => Date.parse(b.response.submitted_at!) - Date.parse(a.response.submitted_at!));
  const upcoming = mine.filter((task) => scheduleOf(task, now) === 'upcoming');
  // งานที่ "นับได้" สำหรับวงแหวนความคืบหน้า = เปิดอยู่หรือส่งแล้ว (ไม่รวมงานที่ยังไม่เปิด)
  const counted = todo.length + submitted.length;
  const percent = counted ? Math.round((submitted.length / counted) * 100) : 0;

  // จำนวนงานค้างที่ครบกำหนดในแต่ละวันของ 7 วันข้างหน้า
  const today = startOfDay(now);
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = today + i * DAY;
    const due = todo.filter((task) => startOfDay(Date.parse(task.assignment.due_at)) === day);
    return { day, due };
  });

  return { mine, todo, dueSoon, drafts, submitted, upcoming, percent, week };
}

/** ภาคเรียนที่ครอบคลุมวันนี้ พร้อมสัดส่วนเวลาที่ผ่านไป */
function currentSemester(terms: AcademicTermDto[], now: number) {
  for (const term of terms) {
    for (const semester of term.semesters) {
      const start = Date.parse(semester.start_date);
      const end = Date.parse(semester.end_date) + DAY;
      if (now >= start && now < end) {
        return {
          label: `ภาคเรียน ${semester.name} / ${term.year + 543}`,
          percent: Math.round(((now - start) / (end - start)) * 100),
          daysLeft: Math.ceil((end - now) / DAY),
          range: `${new Date(start).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })} – ${new Date(end - DAY).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' })}`,
        };
      }
    }
  }
  return null;
}

/** ผลคะแนนล่าสุดของผู้ใช้ (หนึ่งแถวต่อการประเมินที่คำนวณผลแล้ว) */
function latestResults(report: ScoreReportDto | null) {
  if (!report) return [];
  return report.assignments
    .filter((assignment) => assignment.has_scoring)
    .flatMap((assignment) =>
      assignment.results
        .filter((result) => result.score_percent !== null)
        .map((result) => ({
          id: result.id,
          title: assignment.title,
          course: `${assignment.course.course_code} ${assignment.course.name}`,
          percent: Math.round(result.score_percent!),
          passed: result.is_passed,
          at: result.calculated_at ?? assignment.due_at,
        })),
    )
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** การ์ดพื้นผิวมาตรฐานของหน้าแรก (เส้นขอบบาง + เงาเบา) */
function SoftCard({ children, sx }: { children: React.ReactNode; sx?: SxProps<Theme> }) {
  const theme = useTheme();
  return (
    <Card
      sx={[
        {
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1.5,
          boxShadow: SHADOW.base,
          ...theme.applyStyles('dark', { boxShadow: SHADOW.baseDark }),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Card>
  );
}

/** หัวการ์ด: ไอคอน + หัวข้อ และลิงก์ "ดูทั้งหมด" ด้านขวา */
function CardTitle({ icon: Icon, color, title, href, testId }: { icon: SvgIconComponent; color: string; title: string; href?: string; testId?: string }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2 }}>
      <Avatar variant="rounded" sx={{ width: uiPx(32), height: uiPx(32), borderRadius: 2.25, bgcolor: alpha(color, 0.12), color }}>
        <Icon sx={{ fontSize: 18 }} />
      </Avatar>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, flexGrow: 1 }} data-testid={testId ? `${testId}-title` : undefined}>
        {title}
      </Typography>
      {href && (
        <Typography
          component={Link}
          href={href}
          data-testid={testId ? `${testId}-view-all-link` : undefined}
          variant="body2"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, color: 'primary.main', fontWeight: 600, textDecoration: 'none' }}
        >
          ดูทั้งหมด <ArrowForwardIcon sx={{ fontSize: 16 }} />
        </Typography>
      )}
    </Stack>
  );
}

/**
 * แถบปฏิทิน 7 วันข้างหน้า: ช่องวันเรียงต่อกันในกรอบเดียว
 * วันนี้เป็นวงกลมสีหลัก วันที่มีงานครบกำหนดแสดงจำนวนงานพร้อมแถบสีด้านล่าง
 */
function WeekStrip({ week }: { week: ReturnType<typeof summarize>['week'] }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1.5,
        overflow: 'hidden',
      }}
    >
      {week.map(({ day, due }, index) => {
        const date = new Date(day);
        const today = index === 0;
        const busy = due.length > 0;
        const color = index <= 1 ? ACCENT.red : ACCENT.amber;
        const weekend = date.getDay() === 0 || date.getDay() === 6;
        return (
          <Stack
            key={day}
            data-testid="home-week-day"
            spacing={0.75}
            sx={{
              position: 'relative',
              alignItems: 'center',
              pt: 1.5,
              pb: 1.75,
              borderLeft: index ? '1px solid' : 'none',
              borderColor: 'divider',
              bgcolor: busy ? alpha(color, 0.05) : 'transparent',
              '&::after': busy
                ? { content: '""', position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, bgcolor: color }
                : undefined,
            }}
          >
            <Typography variant="caption" sx={{ fontWeight: 600, color: today ? 'primary.main' : weekend ? 'text.disabled' : 'text.secondary' }}>
              {today ? 'วันนี้' : WEEKDAYS[date.getDay()]}
            </Typography>
            <Box
              sx={{
                width: uiPx(36),
                height: uiPx(36),
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                fontSize: 16,
                fontWeight: 700,
                bgcolor: today ? 'primary.main' : 'transparent',
                color: today ? 'primary.contrastText' : weekend ? 'text.secondary' : 'text.primary',
              }}
            >
              {date.getDate()}
            </Box>
            <Typography variant="caption" data-testid="home-week-day-count" sx={{ fontWeight: 600, lineHeight: 1.2, color: busy ? color : 'text.disabled' }}>
              {busy ? `${due.length} งาน` : '–'}
            </Typography>
          </Stack>
        );
      })}
    </Box>
  );
}

/** แถวงานหนึ่งรายการ (ใช้ทั้งรายการงานที่ต้องทำและที่ส่งล่าสุด) */
function TaskRow({
  task,
  icon: Icon,
  color,
  meta,
  testId,
}: {
  task: EvaluationTask;
  icon: SvgIconComponent;
  color: string;
  meta: React.ReactNode;
  testId: string;
}) {
  return (
    <Stack
      component={Link}
      href={EVALUATIONS_PATH}
      data-testid={testId}
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        mx: -1,
        px: 1,
        py: 1,
        borderRadius: 1.5,
        color: 'inherit',
        textDecoration: 'none',
        transition: 'background-color .15s ease',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <Avatar variant="rounded" sx={{ width: uiPx(36), height: uiPx(36), borderRadius: 2.25, bgcolor: alpha(color, 0.12), color }}>
        <Icon fontSize="small" />
      </Avatar>
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid={`${testId}-target`}>
          {task.target.name}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap component="div" data-testid={`${testId}-assignment`}>
          {task.assignment.title} {task.assignment.course}
        </Typography>
      </Box>
      <Box sx={{ flexShrink: 0, textAlign: 'right' }} data-testid={`${testId}-meta`}>{meta}</Box>
    </Stack>
  );
}

/** วงแหวนเปอร์เซ็นต์ พร้อมตัวเลขตรงกลาง */
function Ring({ value, color, size = 132 }: { value: number; color: string; size?: number }) {
  return (
    <Box sx={{ position: 'relative', width: size, height: size }}>
      <CircularProgress variant="determinate" value={100} size={size} thickness={4} sx={{ color: 'action.hover', position: 'absolute' }} />
      <CircularProgress
        variant="determinate"
        value={value}
        size={size}
        thickness={4}
        sx={{ color, position: 'absolute', '& circle': { strokeLinecap: 'round' } }}
      />
      <Stack sx={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="h4" sx={{ fontWeight: 700, lineHeight: 1 }} data-testid="home-progress-value">
          {value}%
        </Typography>
        <Typography variant="caption" color="text.secondary">
          ส่งแล้ว
        </Typography>
      </Stack>
    </Box>
  );
}

function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Stack spacing={1}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} variant="rounded" height={44} />
      ))}
    </Stack>
  );
}


const scoreColor = (percent: number) => (percent >= 80 ? ACCENT.green : percent >= 60 ? ACCENT.blue : percent >= 50 ? ACCENT.amber : ACCENT.red);

export default function HomePage() {
  const user = useAppSelector((state) => state.auth.user);
  const greeting = useGreeting();
  const role = usePrimaryRole();
  const content = getHomeContent(role);
  const roleMeta = getRoleMeta(role);

  const { tasks, ready, now, error, reload } = useMyEvaluations();
  const extras = useHomeExtras();
  const summary = React.useMemo(() => summarize(tasks, now), [tasks, now]);
  const semester = React.useMemo(() => currentSemester(extras.terms, now), [extras.terms, now]);
  const results = React.useMemo(() => latestResults(extras.report), [extras.report]);
  const average = results.length ? Math.round(results.reduce((sum, r) => sum + r.percent, 0) / results.length) : null;

  useToastOnChange(error, { severity: 'error', title: 'โหลดข้อมูลหน้าหลักไม่สำเร็จ', position: 'top-center', id: 'home-error', testId: 'home-error-alert' });

  const kpis = [
    { id: 'todo', label: 'งานที่ต้องประเมิน', value: summary.todo.length, caption: 'เปิดรับอยู่และยังไม่ส่ง', icon: PendingActionsIcon, color: ACCENT.amber },
    { id: 'due', label: 'ครบกำหนดใน 7 วัน', value: summary.dueSoon.length, caption: 'ควรทำให้เสร็จก่อน', icon: ScheduleIcon, color: ACCENT.red },
    { id: 'draft', label: 'บันทึกร่างไว้', value: summary.drafts.length, caption: 'เริ่มแล้วแต่ยังไม่ส่ง', icon: EditNoteIcon, color: ACCENT.blue },
    { id: 'done', label: 'ส่งแล้ว', value: summary.submitted.length, caption: `รอเปิดรับอีก ${summary.upcoming.length} งาน`, icon: TaskAltIcon, color: ACCENT.green },
  ];

  return (
    <Stack spacing={2.5}>
      <PageHeader
        testId="home-header"
        title={`${greeting}, ${user?.name ?? 'ผู้ใช้'}`}
        description={content.tagline}
        eyebrow={roleMeta.label}
        icon={getRoleIcon(role)}
      />

      {/* แถว KPI — คำนวณจากงานประเมินจริงของผู้ใช้ */}
      <Grid container spacing={2}>
        {kpis.map((kpi) => (
          <Grid key={kpi.id} size={{ xs: 12, sm: 6, lg: 3 }}>
            {ready ? (
              <KpiCard testId={`home-kpi-${kpi.id}`} label={kpi.label} value={kpi.value} icon={kpi.icon} color={kpi.color} caption={kpi.caption} variant="large" />
            ) : (
              <Skeleton variant="rounded" height={128} sx={{ borderRadius: 1.5 }} />
            )}
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2}>
        {/* ซ้าย: ปฏิทินสัปดาห์นี้ + งานที่ต้องทำ */}
        <Grid size={{ xs: 12, md: 8 }}>
          <SoftCard sx={{ p: { xs: 2, sm: 2.5 }, height: '100%' }}>
            <CardTitle icon={CalendarMonthIcon} color={ACCENT.violet} title="กำหนดส่ง 7 วันข้างหน้า" href={EVALUATIONS_PATH} testId="home-due-week" />
            {ready ? <WeekStrip week={summary.week} /> : <Skeleton variant="rounded" height={88} />}

            <Typography variant="overline" color="text.secondary" data-testid="home-todo-count" sx={{ display: 'block', mt: 2.5, mb: 0.5, fontWeight: 600, letterSpacing: 0, textTransform: 'none' }}>
              งานที่ต้องทำ ({summary.todo.length})
            </Typography>
            {!ready ? (
              <ListSkeleton />
            ) : summary.todo.length ? (
              summary.todo.slice(0, 5).map((task) => {
                const soon = Date.parse(task.assignment.due_at) - now <= 2 * DAY;
                const draft = statusOf(task) === 'draft';
                return (
                  <TaskRow
                    key={task.id}
                    testId="home-todo-row"
                    task={task}
                    icon={draft ? EditNoteIcon : PendingActionsIcon}
                    color={draft ? ACCENT.blue : ACCENT.amber}
                    meta={
                      <>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: soon ? 'error.main' : 'text.primary', display: 'block' }}>
                          {remaining(task.assignment.due_at, now)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {formatDate(task.assignment.due_at)}
                        </Typography>
                      </>
                    }
                  />
                );
              })
            ) : (
              error ? <LoadErrorState size="sm" onRetry={reload} testId="home-todo-load-error" /> : <EmptyState size="sm" icon={EventAvailableIcon} color={ACCENT.green} title="ไม่มีงานค้าง เยี่ยมมาก!" testId="home-todo-empty" />
            )}
          </SoftCard>
        </Grid>

        {/* ขวา: ความคืบหน้า + ภาคเรียนปัจจุบัน */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2} sx={{ height: '100%' }}>
            <SoftCard sx={{ p: 2.5, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <CardTitle icon={InsightsIcon} color={ACCENT.green} title="ความคืบหน้าของฉัน" testId="home-progress" />
              {ready && error && summary.submitted.length + summary.todo.length === 0 ? (
                <LoadErrorState fill size="sm" onRetry={reload} testId="home-progress-load-error" />
              ) : ready && summary.submitted.length + summary.todo.length === 0 ? (
                <EmptyState card fill size="sm" icon={InsightsIcon} color={ACCENT.green} title="ยังไม่มีงานที่เปิดรับ" testId="home-progress-empty" />
              ) : ready ? (
                <Stack spacing={2} sx={{ alignItems: 'center' }}>
                  <Ring value={summary.percent} color={ACCENT.green} />
                  <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }} data-testid="home-progress-caption">
                    ส่งแล้ว <b>{summary.submitted.length}</b> จาก <b>{summary.submitted.length + summary.todo.length}</b> งานที่เปิดรับ
                  </Typography>
                </Stack>
              ) : (
                <Skeleton variant="circular" width={132} height={132} sx={{ mx: 'auto' }} />
              )}
            </SoftCard>

            {semester && (
              <SoftCard sx={{ p: 2.5 }}>
                <CardTitle icon={SchoolIcon} color={ACCENT.cyan} title={semester.label} testId="home-semester" />
                <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="caption" color="text.secondary" data-testid="home-semester-range">
                    {semester.range}
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700 }} data-testid="home-semester-days-left">
                    เหลือ {semester.daysLeft} วัน
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={semester.percent}
                  sx={{ height: 8, borderRadius: 999, bgcolor: alpha(ACCENT.cyan, 0.15), '& .MuiLinearProgress-bar': { bgcolor: ACCENT.cyan, borderRadius: 999 } }}
                />
              </SoftCard>
            )}
          </Stack>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        {/* ผลคะแนนล่าสุด (แสดงเมื่อมีผลที่คำนวณแล้ว) */}
        {results.length > 0 && (
          <Grid size={{ xs: 12, md: 6 }}>
            <SoftCard sx={{ p: 2.5, height: '100%' }}>
              <CardTitle icon={InsightsIcon} color={ACCENT.blue} title="ผลคะแนนล่าสุด" href="/score/my-scores" testId="home-latest-results" />
              <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', mb: 2 }}>
                <Typography variant="h4" sx={{ fontWeight: 700, color: scoreColor(average!) }} data-testid="home-latest-results-average">
                  {average}%
                </Typography>
                <Typography variant="body2" color="text.secondary" data-testid="home-latest-results-caption">
                  เฉลี่ยจาก {results.length} การประเมิน
                </Typography>
              </Stack>
              <Stack spacing={1.75}>
                {results.slice(0, 4).map((result) => (
                  <Box key={result.id} data-testid="home-latest-result-row">
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="home-latest-result-row-title">
                          {result.title}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap component="div">
                          {result.course}
                        </Typography>
                      </Box>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: scoreColor(result.percent), flexShrink: 0 }} data-testid="home-latest-result-row-percent">
                        {result.percent}%
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={result.percent}
                      sx={{
                        height: 6,
                        borderRadius: 999,
                        bgcolor: 'action.hover',
                        '& .MuiLinearProgress-bar': { bgcolor: scoreColor(result.percent), borderRadius: 999 },
                      }}
                    />
                  </Box>
                ))}
              </Stack>
            </SoftCard>
          </Grid>
        )}

        {/* ส่งล่าสุด */}
        <Grid size={{ xs: 12, md: results.length > 0 ? 6 : 12 }}>
          <SoftCard sx={{ p: 2.5, height: '100%' }}>
            <CardTitle icon={TaskAltIcon} color={ACCENT.green} title="ส่งล่าสุด" href="/evaluation/history" testId="home-submitted" />
            {!ready ? (
              <ListSkeleton />
            ) : summary.submitted.length ? (
              summary.submitted.slice(0, 5).map((task) => (
                <TaskRow
                  key={task.id}
                  testId="home-submitted-row"
                  task={task}
                  icon={TaskAltIcon}
                  color={ACCENT.green}
                  meta={
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(task.response.submitted_at!)}
                    </Typography>
                  }
                />
              ))
            ) : (
              error ? <LoadErrorState size="sm" onRetry={reload} testId="home-submitted-load-error" /> : <EmptyState size="sm" icon={TaskAltIcon} title="ยังไม่มีการส่งการประเมิน" testId="home-submitted-empty" />
            )}
          </SoftCard>
        </Grid>
      </Grid>

    </Stack>
  );
}
