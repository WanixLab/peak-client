'use client';


import LoadErrorState from '@/components/common/LoadErrorState';
import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import Link from 'next/link';
import {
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
import DonutLargeOutlinedIcon from '@mui/icons-material/DonutLargeOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import PageHeader from '@/components/common/PageHeader';
import KpiCard from '@/components/common/KpiCard';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import {
  AssignmentTimelineChart,
  CourseProgressChart,
  EvaluatorWorkloadChart,
  TaskStatusDonut,
  WeeklyActivityChart,
  useChartPalette,
} from '@/components/charts/DashboardApexCharts';
import ChartLegend from '@/components/charts/ChartLegend';
import ChartPagination from '@/components/charts/ChartPagination';
import PageSkeleton from '@/components/common/PageSkeleton';
import EmptyState from '@/components/common/EmptyState';
import type { SvgIconComponent } from '@mui/icons-material';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import { useDashboardWidget, useServerPage } from '@/components/dashboard/useDashboardWidget';
import * as dashboardService from '@/services/dashboardService';
import type { DashboardFilterQuery, DashboardPageDto, DashboardUrgentItemDto } from '@/models';
import {
  ASSIGNMENT_STATUS_META,
  EVALUATION_TYPE_META,
  REPORT_ASSIGNMENT_STATUSES,
  REPORT_EVALUATION_TYPES,
} from '@/data/scoreReport';
import { uiPx } from '@/lib/fontScale';

const percent = (part: number, whole: number) => whole > 0 ? Math.round((part / whole) * 100) : 0;
const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : undefined);

type ServerPage = ReturnType<typeof useServerPage>;

/** แถบเปลี่ยนหน้าของ widget ที่แบ่งหน้าฝั่ง server */
function ServerPagination({ state, data, unit }: { state: ServerPage; data: DashboardPageDto<unknown> | null; unit: string }) {
  const total = data?.total ?? 0;
  return (
    <ChartPagination
      page={data?.page ?? state.page}
      pageCount={Math.max(1, Math.ceil(total / state.size))}
      total={total}
      pageSize={state.size}
      setPage={state.setPage}
      setPageSize={state.setSize}
      unit={unit}
    />
  );
}

function Panel({
  eyebrow,
  title,
  caption,
  action,
  children,
  testId,
}: {
  eyebrow: string;
  title: string;
  caption?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  /** `data-testid` for Playwright: the panel gets `<testId>`, the caption `<testId>-caption`. */
  testId?: string;
}) {
  return (
    <Card data-testid={testId} sx={{ height: '100%', borderRadius: 1.5, overflow: 'hidden', border: '1px solid', borderColor: 'divider', boxShadow: 'none' }}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, height: '100%', display: 'flex', flexDirection: 'column', '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" sx={{ display: 'block', color: 'primary.main', fontWeight: 600, lineHeight: 1.2 }}>
              {eyebrow}
            </Typography>
            <Typography variant="h6" sx={{ mt: 0.35, fontWeight: 600 }}>{title}</Typography>
            {caption && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }} data-testid={testId ? `${testId}-caption` : undefined}>{caption}</Typography>}
          </Box>
          {action && <Box sx={{ flexShrink: 0 }}>{action}</Box>}
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

function UrgentItem({ item, index }: { item: DashboardUrgentItemDto; index: number }) {
  const theme = useTheme();
  const { status } = useChartPalette();
  const overdue = item.days < 0;
  const dueSoon = item.days >= 0 && item.days <= 7;
  const color = overdue ? status.critical : dueSoon ? status.warning : status.active;
  const dueLabel = overdue ? `เลย ${Math.abs(item.days)} วัน` : item.days === 0 ? 'วันนี้' : `อีก ${item.days} วัน`;
  const progress = percent(item.completed, item.total);

  return (
    <Stack direction="row" spacing={1.25} sx={{ py: 1.35, alignItems: 'flex-start' }} data-testid="dashboard-urgent-item">
      <Box sx={{ width: uiPx(30), height: uiPx(30), borderRadius: 2.25, display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color, fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
        {index + 1}
      </Box>
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="dashboard-urgent-item-title">{item.title}</Typography>
          <Chip size="sm" variant="soft" color={color} label={dueLabel} testId="dashboard-urgent-item-due" />
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.65 }}>
          <Typography variant="caption" color="text.secondary" data-testid="dashboard-urgent-item-course">{item.course_code}</Typography>
          <Box sx={{ flexGrow: 1 }}>
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{ height: 5, borderRadius: 99, bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.2 : 0.1), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 99 } }}
            />
          </Box>
          <Typography variant="caption" sx={{ fontWeight: 600, minWidth: 46, textAlign: 'right' }} data-testid="dashboard-urgent-item-pending">ค้าง {item.pending}</Typography>
        </Stack>
      </Box>
    </Stack>
  );
}

function EmptyChart({ text, description, icon = TaskAltOutlinedIcon, failed, onRetry }: { text: string; description?: string; icon?: SvgIconComponent; failed?: boolean; onRetry?: () => void }) {
  return (
    <Box sx={{ flex: 1, minHeight: 300, display: 'flex', mt: 1 }} data-testid="dashboard-empty-chart">
      {failed
        ? <LoadErrorState fill size="sm" onRetry={onRetry} testId="dashboard-chart-load-error" />
        : <EmptyState fill size="sm" icon={icon} title={text} description={description} />}
    </Box>
  );
}

export default function DashboardPage() {
  const [facultyId, setFacultyId] = React.useState('all');
  const [assignmentStatus, setAssignmentStatus] = React.useState('all');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const [version, setVersion] = React.useState(0);
  const palette = useChartPalette();

  const filter = React.useMemo<DashboardFilterQuery>(() => ({
    faculty_id: facultyId === 'all' ? undefined : facultyId,
    status: assignmentStatus === 'all' ? undefined : assignmentStatus,
    // server รับรหัสรูปแบบเป็นตัวเล็ก (self / peer / advisor / committee) — ส่ง SELF แล้วได้ 400 และแดชบอร์ดค้างข้อมูลเดิม
    evaluation_type: evaluationType === 'all' ? undefined : evaluationType.toLowerCase(),
  }), [assignmentStatus, evaluationType, facultyId]);
  const filterKey = JSON.stringify(filter);

  // แต่ละ widget เรียก API ของตัวเอง; widget ที่แบ่งหน้าส่ง page/size ไปด้วย
  const timelinePage = useServerPage(filterKey);
  const urgentPage = useServerPage(filterKey);
  const coursePage = useServerPage(filterKey);
  const workloadPage = useServerPage(filterKey);

  const options = useDashboardWidget(() => dashboardService.getFilterOptions(), 'options', version);
  const kpis = useDashboardWidget(() => dashboardService.getKpis(filter), filterKey, version);
  const weekly = useDashboardWidget(() => dashboardService.getWeeklyActivity(filter), filterKey, version);
  const timeline = useDashboardWidget(
    () => dashboardService.getTimeline({ ...filter, page: timelinePage.page, size: timelinePage.size }),
    `${filterKey}|${timelinePage.page}|${timelinePage.size}`, version,
  );
  const urgent = useDashboardWidget(
    () => dashboardService.getUrgent({ ...filter, page: urgentPage.page, size: urgentPage.size }),
    `${filterKey}|${urgentPage.page}|${urgentPage.size}`, version,
  );
  const courses = useDashboardWidget(
    () => dashboardService.getCourseProgress({ ...filter, page: coursePage.page, size: coursePage.size }),
    `${filterKey}|${coursePage.page}|${coursePage.size}`, version,
  );
  const workload = useDashboardWidget(
    () => dashboardService.getEvaluatorWorkload({ ...filter, page: workloadPage.page, size: workloadPage.size }),
    `${filterKey}|${workloadPage.page}|${workloadPage.size}`, version,
  );

  const widgets = [options, kpis, weekly, timeline, urgent, courses, workload];
  const loading = widgets.some((widget) => widget.loading);
  const error = widgets.find((widget) => widget.error)?.error;
  const refreshedAt = kpis.data ? new Date(kpis.data.generated_at) : null;
  const k = kpis.data;
  const aggregate = {
    total: k?.total ?? 0,
    completed: k?.completed ?? 0,
    inProgress: k?.in_progress ?? 0,
    waiting: k?.waiting ?? 0,
    pending: k?.pending ?? 0,
    overdue: k?.overdue ?? 0,
    dueSoon: k?.due_soon ?? 0,
    progress: k?.progress ?? 0,
  };

  const weeklyActivity = (weekly.data ?? []).map((point) => ({
    label: dateFormat.format(new Date(point.week_start)).replace(/\s\d{4}$/, ''),
    started: point.started,
    submitted: point.submitted,
  }));

  const timelineItems = (timeline.data?.items ?? []).map((item) => ({
    label: `${item.course_code} ${item.title}`,
    start: new Date(item.start_at).getTime(),
    end: new Date(item.due_at).getTime(),
    color: item.status_code === 'CLOSED' ? palette.status.closed : item.status_code === 'SCHEDULED' ? palette.status.scheduled : item.days < 0 ? palette.status.critical : item.days <= 7 ? palette.status.warning : palette.status.active,
  }));

  const courseProgress = (courses.data?.items ?? []).map((item) => ({
    label: item.course_code,
    name: item.course_name,
    completed: item.completed,
    total: item.total,
    value: item.percent,
    // เขียวเมื่อเสร็จเกินครึ่ง เหลืองเตือนเมื่อต่ำกว่าครึ่ง และเทาเมื่อยังไม่มีงานเสร็จ
    color: item.percent >= 50 ? palette.status.done : item.percent > 0 ? palette.status.warning : palette.neutral,
  }));

  const evaluatorWorkload = (workload.data?.items ?? []).map((item) => ({ label: item.name, waiting: item.waiting, inProgress: item.in_progress, completed: item.completed }));

  const statusSegments = [
    { label: 'เสร็จสิ้น', value: aggregate.completed, color: palette.status.done },
    { label: 'กำลังประเมิน', value: aggregate.inProgress, color: palette.status.active },
    { label: 'ยังไม่เริ่ม', value: aggregate.waiting, color: palette.neutral },
  ];
  const filtersActive = facultyId !== 'all' || assignmentStatus !== 'all' || evaluationType !== 'all';
  const reload = () => setVersion((current) => current + 1);

  // โหลดครั้งแรก (ยังไม่มีข้อมูล) แสดงโครงหน้า ส่วนการรีเฟรชคงข้อมูลเดิมไว้และแสดงแถบโหลดบาง ๆ
  if (!kpis.data && !kpis.error) return <PageSkeleton filter={{ fields: 3, search: false, align: "right" }} variant="dashboard" />;

  return (
    <Stack spacing={2.5} sx={{ minWidth: 0 }}>
      <PageHeader
        testId="dashboard-header"
        eyebrow={`ศูนย์ควบคุมการประเมิน, ข้อมูล ณ ${refreshedAt ? dateFormat.format(refreshedAt) : '-'}`}
        title="แดชบอร์ดการประเมิน"
        icon={AutoGraphOutlinedIcon}
        description="มองเห็นจังหวะการส่งงาน กำหนดส่ง และภาระผู้ประเมิน เพื่อจัดการงานที่ต้องลงมือก่อน"
        actions={<Button variant="soft" color="#ffffff" startIcon={RefreshIcon} disabled={loading} onClick={reload} data-testid="dashboard-refresh-button">รีเฟรช</Button>}
      />
      {loading && <LinearProgress aria-label="กำลังรีเฟรชข้อมูล" sx={{ height: 3, borderRadius: 99 }} />}
      {error && <ToastMessage message={error} testId="dashboard-error" />}

      <FilterBar
        testId="dashboard"
        filters={[
          { key: 'faculty', label: 'คณะ', value: facultyId, onChange: setFacultyId, minWidth: 220, options: [{ value: 'all', label: 'ทุกคณะ' }, ...(options.data?.faculties ?? []).map((faculty) => ({ value: faculty.id, label: faculty.name }))] },
          { key: 'status', label: 'สถานะงาน', value: assignmentStatus, onChange: setAssignmentStatus, minWidth: 160, options: [{ value: 'all', label: 'ทุกสถานะ' }, ...REPORT_ASSIGNMENT_STATUSES.map((status) => ({ value: status, label: ASSIGNMENT_STATUS_META[status].label }))] },
          { key: 'type', label: 'รูปแบบประเมิน', value: evaluationType, onChange: setEvaluationType, minWidth: 170, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...REPORT_EVALUATION_TYPES.map((type) => ({ value: type, label: EVALUATION_TYPE_META[type].label }))] },
        ]}
        active={filtersActive}
        align="right"
        onReset={() => { setFacultyId('all'); setAssignmentStatus('all'); setEvaluationType('all'); }}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="dashboard-progress-kpi" variant="large" label="ความคืบหน้ารวม" value={aggregate.total ? `${aggregate.progress}%` : '-'} caption={`เสร็จแล้ว ${aggregate.completed} จาก ${aggregate.total} task`} icon={DonutLargeOutlinedIcon} color={palette.status.done} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="dashboard-pending-kpi" variant="large" label="งานค้างประเมิน" value={aggregate.pending} caption={`กำลังประเมิน ${aggregate.inProgress} ยังไม่เริ่ม ${aggregate.waiting}`} icon={PendingActionsOutlinedIcon} color={palette.status.active} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="dashboard-overdue-kpi" variant="large" label="เลยกำหนด" value={aggregate.overdue} caption={aggregate.overdue > 0 ? 'ต้องติดตามผู้ประเมินทันที' : 'ไม่มีรายการเลยกำหนด'} icon={ReportProblemOutlinedIcon} color={palette.status.critical} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="dashboard-due-soon-kpi" variant="large" label="ครบกำหนดใน 7 วัน" value={aggregate.dueSoon} caption="นับเฉพาะ task ที่ยังไม่เสร็จ" icon={ScheduleOutlinedIcon} color={palette.status.warning} />
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel testId="dashboard-weekly-panel" eyebrow="กิจกรรม" title="จังหวะการทำแบบประเมิน" caption="จำนวน task ที่เริ่มทำและส่ง response ในแต่ละสัปดาห์">
            {weeklyActivity.some((point) => point.started > 0 || point.submitted > 0)
              ? <WeeklyActivityChart data={weeklyActivity} height={295} />
              : <EmptyChart icon={AutoGraphOutlinedIcon} text="ยังไม่มีกิจกรรมการทำแบบประเมิน" failed={Boolean(weekly.error)} onRetry={reload} />}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel testId="dashboard-status-panel" eyebrow="สถานะงาน" title="สถานะงานทั้งหมด" caption={`${aggregate.total} task ในมุมมองนี้`}>
            {aggregate.total > 0 ? (
              <>
                <TaskStatusDonut segments={statusSegments} centerValue={`${aggregate.progress}%`} height={285} />
                <ChartLegend items={statusSegments.map((segment) => ({
                  label: `${segment.label} ${segment.value} (${percent(segment.value, aggregate.total)}%)`,
                  color: segment.color,
                }))} />
              </>
            ) : <EmptyChart icon={DonutLargeOutlinedIcon} text="ยังไม่มีงานในมุมมองนี้" failed={Boolean(kpis.error)} onRetry={reload} />}
          </Panel>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Panel testId="dashboard-timeline-panel" eyebrow="กำหนดการ" title="ไทม์ไลน์งานประเมิน" caption="ช่วงเปิดประเมินของแต่ละงาน เรียงตามวันครบกำหนด">
            {(timeline.data?.total ?? 0) > 0 ? (
              <AssignmentTimelineChart
                data={timelineItems}
                now={time(timeline.data?.now)}
                rangeStart={time(timeline.data?.range_start)}
                rangeEnd={time(timeline.data?.range_end)}
                footer={<ServerPagination state={timelinePage} data={timeline.data} unit="งาน" />}
                legend={<ChartLegend items={[
                  { label: 'เลยกำหนด', color: palette.status.critical },
                  { label: 'ครบกำหนดใน 7 วัน', color: palette.status.warning },
                  { label: 'เปิดอยู่', color: palette.status.active },
                  { label: 'ปิดแล้ว', color: palette.status.closed },
                  { label: 'ยังไม่เปิด', color: palette.status.scheduled },
                ]} />}
              />
            ) : <EmptyChart icon={EventBusyOutlinedIcon} text="ไม่มีงานในมุมมองนี้" failed={Boolean(timeline.error)} onRetry={reload} description="ลองเปลี่ยนตัวกรองเพื่อดูงานอื่น" />}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Panel
            testId="dashboard-urgent-panel"
            eyebrow="งานที่ต้องดำเนินการ"
            title="รายการที่ต้องจัดการ"
            caption="เรียงตามความเร่งด่วนและจำนวนงานค้าง"
            action={<MuiLink component={Link} href="/evaluation/assignment" data-testid="dashboard-urgent-view-all-link" underline="none" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, color: 'primary.main', fontSize: 12, fontWeight: 600 }}>ดูทั้งหมด <ArrowOutwardIcon sx={{ fontSize: 14 }} /></MuiLink>}
          >
            {(urgent.data?.total ?? 0) > 0 ? (
              <>
              <Stack divider={<Divider flexItem />} sx={{ mt: 1, mb: 1.5 }}>
                {(urgent.data?.items ?? []).map((item, index) => <UrgentItem key={item.id} item={item} index={((urgent.data?.page ?? 1) - 1) * urgentPage.size + index} />)}
              </Stack>
              <ServerPagination state={urgentPage} data={urgent.data} unit="งาน" />
              </>
            ) : <EmptyChart text="ไม่มีงานค้างในมุมมองนี้" failed={Boolean(urgent.error)} onRetry={reload} description="งานทั้งหมดเรียบร้อยแล้ว" />}
          </Panel>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Panel testId="dashboard-courses-panel" eyebrow="ภาพรวมรายวิชา" title="ความคืบหน้ารายวิชา" caption="เปอร์เซ็นต์ task ที่เสร็จสิ้น เรียงจากน้อยไปมาก">
            {(courses.data?.total ?? 0) > 0 ? <CourseProgressChart data={courseProgress} footer={<ServerPagination state={coursePage} data={courses.data} unit="รายวิชา" />} /> : <EmptyChart icon={MenuBookOutlinedIcon} text="ไม่มีข้อมูลรายวิชา" failed={Boolean(courses.error)} onRetry={reload} />}
          </Panel>
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <Panel testId="dashboard-workload-panel" eyebrow="ภาระงาน" title="ภาระงานผู้ประเมิน" caption="แยก task ตามสถานะของแต่ละคน เรียงตามงานค้างจากมากไปน้อย">
            {(workload.data?.total ?? 0) > 0 ? <EvaluatorWorkloadChart data={evaluatorWorkload} max={workload.data?.max ?? 0} footer={<ServerPagination state={workloadPage} data={workload.data} unit="คน" />} /> : <EmptyChart text="ผู้ประเมินส่งงานครบแล้ว" failed={Boolean(workload.error)} onRetry={reload} />}
          </Panel>
        </Grid>
      </Grid>
    </Stack>
  );
}
