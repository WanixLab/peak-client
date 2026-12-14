'use client';

import LoadErrorState from '@/components/common/LoadErrorState';

import * as React from 'react';
import { dueInfo, percentTone, thaiLongDate } from '@/components/assignment/formKit';
import { useRouter } from 'next/navigation';
import { useToastOnChange } from '@/components/common/AppToast';
import { Box, Card, CardContent, Divider, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import EditNoteIcon from '@mui/icons-material/EditNote';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import EmptyState from '@/components/common/EmptyState';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import DataTable, { orderColumn } from '@/components/common/DataTable';
import ViewModeToggle, { type ViewMode } from '@/components/common/ViewModeToggle';
import type { GridColDef } from '@mui/x-data-grid';
import KpiCard from '@/components/common/KpiCard';
import FilterBar from '@/components/common/FilterBar';
import AppPagination from '@/components/common/AppPagination';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { answerProgress, progressPercent, statusOf, scheduleOf, evaluationDate as formatDate, type EvaluationTask } from '@/data/myEvaluations';
import { useMyEvaluationsPage } from './useMyEvaluations';
import { useDebounced } from '@/components/common/useServerTable';
import type { GridSortModel } from '@mui/x-data-grid';
import { EVAL_TYPE_META, type EvalType } from '@/data/formManagement';
import TeamMembers from './TeamMembers';
import { ACCENT } from '@/theme/accents';
import { userTypeColor } from '@/theme/userTypeColors';
import { softCard, RADIUS } from '@/theme/surfaces';
import { CATEGORY_COLORS, STATUS_META } from '@/config';
import UserAvatar from '@/components/common/UserAvatar';

const statusMeta = STATUS_META.evaluation;

export interface EvaluationTaskBoardProps {
  title: string;
  eyebrow: string;
  description: string;
  icon: SvgIconComponent;
  /** route ของหน้าทำแบบประเมิน — การ์ดพาไปที่ `${detailPath}/${task.id}` */
  detailPath: string;
}

/**
 * รายการงานประเมินของผู้ใช้ที่ login (ผู้ดูแลระบบเห็นทุกงาน) — ใช้ร่วมกันระหว่าง
 * "งานประเมินของฉัน" และ "การประเมินทีม" ซึ่งเป็นข้อมูลชุดเดียวกันแต่กรองเฉพาะกลุ่ม
 */
/** กล่องเรียบสีกลางของบุคคลบนการ์ด (ผู้ถูกประเมิน / ผู้ประเมิน) — สีมาจาก avatar อย่างเดียว */
const personBoxSx = { p: 1.25, borderRadius: RADIUS.card, bgcolor: (theme: Theme) => alpha(theme.palette.text.primary, 0.022) } as const;

/**
 * ผู้ประเมินของงาน: กล่องเดียวกับผู้ถูกประเมิน + ชื่อ, งานของตัวเองติดชิป "คุณ";
 * `compact` = แถวในตาราง ไม่มีกล่อง
 */
function EvaluatorLine({ name, profileUrl, userTypeCode, mine, compact = false }: { name: string; profileUrl: string | null; userTypeCode: string | null; mine: boolean; compact?: boolean }) {
  return <Stack direction="row" spacing={compact ? 1 : 1.5} sx={{ alignItems: 'center', minWidth: 0, ...(!compact && personBoxSx) }}>
    <UserAvatar name={name} src={profileUrl} color={userTypeColor(userTypeCode)} size={compact ? 28 : 40} />
    <Box sx={{ minWidth: 0, flex: 1 }}>
      {!compact && <Typography variant="caption" color="text.secondary">ผู้ประเมิน</Typography>}
      <Typography variant="body2" noWrap sx={{ fontWeight: compact ? 400 : 600 }}>{name || '-'}</Typography>
    </Box>
    {mine && <Chip variant="plain" size="sm" label="คุณ" color={ACCENT.green} />}
  </Stack>;
}

export default function EvaluationTaskBoard({ title, eyebrow, description, icon, detailPath }: EvaluationTaskBoardProps) {
  const router = useRouter();
  const [category, setCategory] = React.useState('all');
  const [tab, setTab] = React.useState('all');
  const [viewMode, setViewMode] = React.useState<ViewMode>('card');
  const [listPage, setListPage] = React.useState({ page: 0, pageSize: 10 });
  const [gridSort, setGridSort] = React.useState<GridSortModel>([]);
  const [search, setSearch] = React.useState('');
  const [course, setCourse] = React.useState('all');
  const [targetType, setTargetType] = React.useState('all');
  const [sort, setSort] = React.useState('due');
  // ค่าเริ่มต้นเห็นเฉพาะงานของตัวเอง — ผู้ดูแลระบบสลับดูของทุกคนได้
  const [scope, setScope] = React.useState<'mine' | 'all'>('mine');
  const keyword = useDebounced(search.trim());
  // ดึงเฉพาะหน้าที่แสดง — ค้นหา กรอง เรียง ทำที่ server
  // การ์ดกับรายการใช้หน้าเดียวกัน (10 รายการ) สลับมุมมองแล้วไม่ต้องดึงใหม่
  const sortQuery = gridSort[0]?.sort
    ? { sort_field: gridSort[0].field, sort_dir: gridSort[0].sort }
    : sort === 'name' ? { sort_field: 'title', sort_dir: 'asc' as const } : {};
  const { tasks, total, summary, filterOptions, canSeeAll, ready, loading, now, error, reload } = useMyEvaluationsPage({
    page: listPage.page,
    page_size: listPage.pageSize,
    keyword: keyword || undefined,
    evaluation_type: category === 'all' ? undefined : category,
    course_id: course === 'all' ? undefined : course,
    scope,
    target_type: targetType === 'all' ? undefined : (targetType as 'group' | 'student'),
    status: tab === 'all' ? undefined : (tab as 'pending' | 'draft' | 'submitted'),
    ...sortQuery,
  });
  useToastOnChange(error, { title: 'โหลดงานประเมินไม่สำเร็จ', id: 'my-evaluations-error', testId: 'my-evaluations-error-alert' });
  const counts = summary;
  const filtersActive = Boolean(category !== 'all' || search || course !== 'all' || targetType !== 'all' || tab !== 'all' || sort !== 'due' || scope !== 'mine');
  const resetPages = () => setListPage((model) => ({ ...model, page: 0 }));
  const reset = () => { setCategory('all'); setSearch(''); setCourse('all'); setTargetType('all'); setTab('all'); setSort('due'); setScope('mine'); resetPages(); };
  const changeFilter = (setter: (value: string) => void) => (value: string) => { setter(value); resetPages(); };

  // มุมมองรายการ — คอลัมน์หลักเหมือนการ์ด กดทั้งแถวเพื่อเปิดงาน
  const listColumns: GridColDef<EvaluationTask>[] = [
    orderColumn<EvaluationTask>(listPage.page * listPage.pageSize),
    {
      field: 'title', headerName: 'งานประเมิน', flex: 1.5, minWidth: 240, valueGetter: (_, row) => row.assignment.title,
      renderCell: ({ row }) => <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
        <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }}>{row.assignment.title}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.3 }}>{row.assignment.course}</Typography>
      </Stack>,
    },
    {
      field: 'target', headerName: 'ผู้รับการประเมิน', flex: 1, minWidth: 180, sortable: false,
      renderCell: ({ row }) => <Stack direction="row" spacing={1} sx={{ alignItems: 'center', height: '100%', minWidth: 0 }}>
        {row.target.type === 'group'
          ? <UserAvatar name={row.target.name} color={CATEGORY_COLORS.group} size={28}><GroupsOutlinedIcon sx={{ fontSize: 16 }} /></UserAvatar>
          : <UserAvatar name={row.target.name} src={row.target.profile_url} color={userTypeColor(row.target.user_type_code)} size={28} />}
        <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
          <Typography variant="body2" noWrap sx={{ lineHeight: 1.4 }}>{row.target.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.3 }}>
            {row.target.type === 'group' ? `กลุ่ม${row.target.members ? ` ${row.target.members.length} คน` : ''}` : `รหัส ${row.target.code}`}
          </Typography>
        </Stack>
      </Stack>,
    },
    {
      field: 'evaluator', headerName: 'ผู้ประเมิน', flex: 1, minWidth: 180, sortable: false,
      renderCell: ({ row }) => <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', minWidth: 0 }}><EvaluatorLine name={row.evaluator_name} profileUrl={row.evaluator_profile_url} userTypeCode={row.evaluator_user_type_code} mine={row.is_mine} compact /></Box>,
    },
    {
      field: 'category', headerName: 'ประเภท', width: 140, valueGetter: (_, row) => row.category,
      renderCell: ({ row }) => <Chip variant="plain" size="sm" label={row.category} color={row.color} />,
    },
    {
      field: 'status', headerName: 'สถานะ', width: 140, sortable: false,
      renderCell: ({ row }) => { const meta = statusMeta[statusOf(row)]; return <Chip variant="plain" size="sm" label={meta.label} color={meta.color} icon={meta.icon} />; },
    },
    {
      field: 'progress', headerName: 'ความคืบหน้า', width: 180, sortable: false,
      renderCell: ({ row }) => {
        const answers = answerProgress(row.assignment.form_version.draft, row.response.answers);
        const pct = progressPercent(answers, statusOf(row) === 'submitted');
        return <Stack sx={{ width: '100%', justifyContent: 'center', gap: 0.5 }}>
          <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums' }}>
            <Typography variant="subtitle2" sx={{ color: percentTone(pct) }}>{pct}%</Typography>
            <Typography variant="caption" color="text.secondary">{answers.answered} / {answers.total}</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={pct} sx={{ height: 5, borderRadius: 3, bgcolor: alpha(percentTone(pct), 0.14), '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: percentTone(pct) } }} />
        </Stack>;
      },
    },
    {
      field: 'due', headerName: 'กำหนดส่ง', width: 200, valueGetter: (_, row) => Date.parse(row.assignment.due_at),
      renderCell: ({ row }) => {
        const schedule = scheduleOf(row, now);
        const submitted = statusOf(row) === 'submitted';
        const due = dueInfo(row.assignment.due_at);
        const note = submitted ? { label: 'ส่งแล้ว', color: 'text.secondary' } : schedule === 'upcoming' ? { label: `เปิด ${thaiLongDate(row.assignment.start_at)}`, color: 'text.secondary' } : due;
        return <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 500, lineHeight: 1.4 }}>{thaiLongDate(row.assignment.due_at)}</Typography>
          <Typography variant="caption" noWrap sx={{ color: note.color, lineHeight: 1.3 }}>{note.label}</Typography>
        </Stack>;
      },
    },
  ];

  const noTasks = summary.all === 0;
  if (!ready) return <PageSkeleton filter={{ fields: 4, toggle: true }} variant="cards" kpis={4} />;

  return <Stack spacing={3}>
    <PageHeader testId="my-evaluations-header" title={title} eyebrow={eyebrow} icon={icon} description={description} />
    <Grid container spacing={2}>
      {([
        ['all', 'งานทั้งหมด', AssignmentOutlinedIcon, ACCENT.violet, 'รายการที่ได้รับมอบหมาย'],
        ['pending', 'ยังไม่เริ่ม', PendingActionsIcon, ACCENT.amber, 'รอเริ่มการประเมิน'],
        ['draft', 'กำลังประเมิน', EditNoteIcon, ACCENT.blue, 'กลับมาทำต่อได้'],
        ['submitted', 'ส่งแล้ว', CheckCircleOutlineIcon, ACCENT.green, 'ตรวจสอบการประเมินย้อนหลัง'],
      ] as const).map(([key, label, kpiIcon, color, caption]) => <Grid key={key} size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId={`my-evaluations-${key}-kpi`} label={label} value={counts[key]} icon={kpiIcon} color={color} caption={caption} /></Grid>)}
    </Grid>

    {/* ค้นหา / กรอง — สถานะเลือกจากการ์ดสรุปด้านบน */}
    <Card sx={softCard}>
      <Box
        sx={{
          px: { xs: 2, sm: 3 },
          py: 2,
          // จอใหญ่: ทุกช่องอยู่บรรทัดเดียวและยืดเต็มความกว้างแถว (ช่องค้นหากว้างสุด) — จอเล็กยังขึ้นบรรทัดใหม่ตามปกติ
          '& [data-filter-bar]': { flexWrap: { lg: 'nowrap' } },
          '& [data-filter-bar] .MuiTextField-root': { flex: { lg: '1 1 150px' }, minWidth: { lg: 0 } },
          '& [data-filter-bar] .MuiTextField-root:first-of-type': { flex: { lg: '2 1 240px' }, width: { lg: 'auto' } },
        }}
      >
        <FilterBar
          testId="my-evaluations"
          disableCard
          search={{ value: search, onChange: changeFilter(setSearch), placeholder: 'ค้นหางาน กลุ่ม นักศึกษา สมาชิกทีม หรือแบบฟอร์ม…', minWidth: 340 }}
          filters={[
            ...(canSeeAll ? [{ key: 'scope', label: 'แสดงงาน', value: scope, onChange: changeFilter((value) => setScope(value === 'all' ? 'all' : 'mine')), minWidth: 150, options: [{ value: 'mine', label: 'ของฉัน' }, { value: 'all', label: 'ของทุกคน' }] }] : []),
            { key: 'category', label: 'แบบประเมิน', value: category, onChange: changeFilter(setCategory), minWidth: 170, options: [{ value: 'all', label: 'ทุกแบบประเมิน' }, ...filterOptions.evaluation_types.map((value) => ({ value, label: EVAL_TYPE_META[value as EvalType]?.label ?? value }))] },
            { key: 'course', label: 'รายวิชา', value: course, onChange: changeFilter(setCourse), minWidth: 230, options: [{ value: 'all', label: 'ทุกรายวิชา' }, ...filterOptions.courses.map((item) => ({ value: item.id, label: item.label }))] },
            { key: 'target', label: 'ผู้รับการประเมิน', value: targetType, onChange: changeFilter(setTargetType), minWidth: 170, options: [{ value: 'all', label: 'ทุกประเภท' }, { value: 'group', label: 'กลุ่ม / ทีม' }, { value: 'student', label: 'นักศึกษา' }] },
            { key: 'sort', label: 'เรียงตาม', value: sort, onChange: changeFilter((value) => { setSort(value); setGridSort([]); }), minWidth: 190, options: [{ value: 'due', label: 'กำหนดส่งใกล้ที่สุด' }, { value: 'name', label: 'ชื่องานประเมิน' }] },
          ]}
          actions={<ViewModeToggle value={viewMode} onChange={setViewMode} testId="my-evaluations-view-mode" />}
          active={filtersActive}
          onReset={reset}
        />
      </Box>
    </Card>

    {error && total === 0 ? <LoadErrorState panel title="โหลดงานประเมินไม่สำเร็จ" onRetry={reload} testId="my-evaluations-load-error" /> : total === 0 && !loading ? summary.all === 0 ? <EmptyState panel icon={AssignmentTurnedInOutlinedIcon} title="ยังไม่มีงานประเมินที่ได้รับมอบหมาย" description="เมื่อมีการมอบหมายให้คุณเป็นผู้ประเมิน งานจะแสดงที่นี่" testId="my-evaluations-empty" /> : <EmptyState panel icon={SearchOffIcon} title="ไม่พบงานประเมินที่ตรงกับการค้นหา" description="ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง" actions={<Button variant="outlined" onClick={reset}>ล้างตัวกรอง</Button>} testId="my-evaluations-empty" /> : viewMode === 'list' ? <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
      <DataTable<EvaluationTask>
        rows={tasks}
        columns={listColumns}
        getRowId={(row) => row.id}
        rowHeight={72}
        pageSizeOptions={[10, 25, 50]}
        loading={loading}
        rowCount={total}
        paginationMode="server"
        sortingMode="server"
        sortModel={gridSort}
        onSortModelChange={(model) => { setGridSort(model); setListPage((current) => ({ ...current, page: 0 })); }}
        paginationModel={listPage}
        onPaginationModelChange={setListPage}
        onRowClick={(params) => router.push(`${detailPath}/${params.row.id}`)}
        noRowsLabel={noTasks ? 'ยังไม่มีงานประเมินที่ได้รับมอบหมาย' : 'ไม่พบงานประเมินที่ตรงกับการค้นหา'}
        noRowsDescription={noTasks ? 'เมื่อมีการมอบหมายให้คุณเป็นผู้ประเมิน งานจะแสดงที่นี่' : 'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง'}
        noRowsIcon={noTasks ? AssignmentTurnedInOutlinedIcon : SearchOffIcon}
        noRowsActions={noTasks ? undefined : <Button variant="outlined" onClick={reset}>ล้างตัวกรอง</Button>}
        noRowsTestId="my-evaluations-empty"
        sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      />
    </Card> : <Grid container spacing={2.5}>
      {tasks.map((task) => {
        const status = statusOf(task); const meta = statusMeta[status]; const schedule = scheduleOf(task, now);
        const answers = answerProgress(task.assignment.form_version.draft, task.response.answers);
        const { answered: rated, total } = answers;
        const progress = progressPercent(answers, status === 'submitted');
        const soon = schedule === 'open' && Date.parse(task.assignment.due_at) - now <= 3 * 86400000 && status !== 'submitted';
        const overdue = schedule === 'closed' && status !== 'submitted';
        const dueTone = overdue ? ACCENT.red : soon ? ACCENT.amber : null;
        return <Grid key={task.id} size={{ xs: 12, sm: 6, wide: 4 }}>
          <Card
            data-testid="my-evaluations-card"
            onClick={() => router.push(`${detailPath}/${task.id}`)}
            sx={(theme) => ({
              ...softCard(theme), height: '100%', cursor: 'pointer', position: 'relative', overflow: 'hidden',
              transition: 'transform .2s ease, box-shadow .2s ease',
              '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 18px 40px -26px ${alpha(ACCENT.blue, 0.7)}` },
              '&:hover .task-cta': { color: ACCENT.blue, transform: 'translateX(2px)' },
            })}
          >
            {/* แถบสีหมวดบาง ๆ ด้านบน */}
            <Box sx={{ position: 'absolute', inset: '0 0 auto 0', height: 4, bgcolor: ACCENT.blue }} />
            <CardContent sx={{ p: 2.5, pt: 3, height: '100%', display: 'flex', flexDirection: 'column', gap: 2, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Chip variant="plain" label={task.category} color={task.color} size="sm" testId="my-evaluations-card-type" />
                <Chip variant="plain" label={meta.label} color={meta.color} icon={meta.icon} size="sm" testId="my-evaluations-card-status" />
              </Stack>

              <Box>
                <Typography variant="h6" sx={{ fontSize: 17, lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} data-testid="my-evaluations-card-title">{task.assignment.title}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 0.25 }} data-testid="my-evaluations-card-course">{task.assignment.course}</Typography>
              </Box>

              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', ...personBoxSx }}>
                {task.target.type === 'group'
                  ? <UserAvatar name={task.target.name} color={CATEGORY_COLORS.group}><GroupsOutlinedIcon fontSize="small" /></UserAvatar>
                  : <UserAvatar name={task.target.name} src={task.target.profile_url} color={userTypeColor(task.target.user_type_code)} />}
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">{task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'นักศึกษาที่รับการประเมิน'}</Typography>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="my-evaluations-card-target">{task.target.code ? `${task.target.code} ` : ''}{task.target.name}</Typography>
                </Box>
                {task.target.type === 'group' && task.target.members && <Box sx={{ flexShrink: 0 }}><TeamMembers members={task.target.members} compact /></Box>}
              </Stack>

              {/* ผู้ประเมิน: แยกเป็นแถวของตัวเองทุกการ์ด ให้เห็นชัดและการ์ดสูงเท่ากัน */}
              <EvaluatorLine name={task.evaluator_name} profileUrl={task.evaluator_profile_url} userTypeCode={task.evaluator_user_type_code} mine={task.is_mine} />

              <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, color: 'text.secondary' }}>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', minWidth: 0 }}><DescriptionOutlinedIcon sx={{ fontSize: 16 }} /><Typography variant="caption" noWrap>{task.assignment.form_version.name} v{task.assignment.form_version.version_no}</Typography></Stack>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><QuizOutlinedIcon sx={{ fontSize: 16 }} /><Typography variant="caption">{total} คำถาม</Typography></Stack>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><TimerOutlinedIcon sx={{ fontSize: 16 }} /><Typography variant="caption">ประมาณ {task.minutes} นาที</Typography></Stack>
              </Stack>

              <Box sx={{ mt: 'auto' }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.75 }}>
                  <Typography variant="caption" color="text.secondary">{answers.required && status !== 'submitted' ? `ข้อบังคับ ${answers.requiredAnswered}/${answers.required}, ตอบแล้ว ${rated}/${total}` : `ตอบแล้ว ${rated}/${total} ข้อ`}</Typography>
                  <Typography variant="subtitle2" sx={{ color: percentTone(progress), fontVariantNumeric: 'tabular-nums' }}>{progress}%</Typography>
                </Stack>
                <LinearProgress variant="determinate" value={progress} sx={{ height: 6, borderRadius: 8, bgcolor: alpha(percentTone(progress), 0.14), '& .MuiLinearProgress-bar': { bgcolor: percentTone(progress), borderRadius: 8 } }} />
              </Box>

              <Divider />
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0, color: dueTone ?? 'text.secondary' }}>
                  <EventOutlinedIcon sx={{ fontSize: 17 }} />
                  <Typography variant="caption" noWrap sx={{ fontWeight: dueTone ? 600 : 400 }}>
                    {schedule === 'upcoming' ? `เปิด ${formatDate(task.assignment.start_at)}` : `ส่งภายใน ${formatDate(task.assignment.due_at)}`}{overdue ? ' (ปิดรับแล้ว)' : soon ? ' (ใกล้ครบกำหนด)' : ''}
                  </Typography>
                </Stack>
                <ChevronRightRoundedIcon className="task-cta" aria-hidden sx={{ fontSize: 22, color: 'text.disabled', flexShrink: 0, transition: 'color .15s ease, transform .15s ease' }} />
              </Stack>
            </CardContent>
          </Card>
        </Grid>;
      })}
    </Grid>}
    {viewMode === 'card' && <AppPagination page={listPage.page + 1} pageSize={listPage.pageSize} total={total} onPageChange={(next) => setListPage((model) => ({ ...model, page: next - 1 }))} />}
  </Stack>;
}
