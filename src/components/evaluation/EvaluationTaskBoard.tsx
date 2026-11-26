'use client';

import * as React from 'react';
import { dueInfo, percentTone, thaiLongDate } from '@/components/assignment/formKit';
import { useRouter } from 'next/navigation';
import { Alert, Avatar, Box, Card, CardContent, Divider, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import EditNoteIcon from '@mui/icons-material/EditNote';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SearchOffIcon from '@mui/icons-material/SearchOff';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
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
import { usePagePermission } from '@/components/layout/PagePermission';
import { answerProgress, progressPercent, statusOf, scheduleOf, evaluationDate as formatDate, EVALUATIONS_PATH, type EvaluationTask } from '@/data/myEvaluations';
import { useMyEvaluationsPage } from './useMyEvaluations';
import { useDebounced } from '@/components/common/useServerTable';
import type { GridSortModel } from '@mui/x-data-grid';
import { EVAL_TYPE_META, type EvalType } from '@/data/formManagement';
import TeamMembers from './TeamMembers';
import { ACCENT } from '@/theme/accents';
import { softCard, RADIUS } from '@/theme/surfaces';
import { STATUS_COLORS } from '@/config';

const PAGE_SIZE = 6;
const statusMeta = {
  pending: { label: 'ยังไม่เริ่ม', color: STATUS_COLORS.status.PENDING },
  draft: { label: 'กำลังประเมิน', color: STATUS_COLORS.status.IN_PROGRESS },
  submitted: { label: 'ส่งแล้ว', color: STATUS_COLORS.status.SUBMITTED },
};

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
export default function EvaluationTaskBoard({ title, eyebrow, description, icon, detailPath }: EvaluationTaskBoardProps) {
  // บันทึก/ส่งใช้ API ของ "งานประเมินของฉัน" จึงยึดสิทธิ์จัดการของเมนูนั้น
  const { canManage } = usePagePermission(EVALUATIONS_PATH);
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
  const [page, setPage] = React.useState(1);
  const keyword = useDebounced(search.trim());
  // ดึงเฉพาะหน้าที่แสดง — ค้นหา กรอง เรียง ทำที่ server
  const sortQuery = viewMode === 'list' && gridSort[0]?.sort
    ? { sort_field: gridSort[0].field, sort_dir: gridSort[0].sort }
    : sort === 'name' ? { sort_field: 'title', sort_dir: 'asc' as const } : {};
  const { tasks, total, summary, filterOptions, ready, loading, now, error } = useMyEvaluationsPage({
    page: viewMode === 'list' ? listPage.page : page - 1,
    page_size: viewMode === 'list' ? listPage.pageSize : PAGE_SIZE,
    keyword: keyword || undefined,
    evaluation_type: category === 'all' ? undefined : category,
    course_id: course === 'all' ? undefined : course,
    target_type: targetType === 'all' ? undefined : (targetType as 'group' | 'student'),
    status: tab === 'all' ? undefined : (tab as 'pending' | 'draft' | 'submitted'),
    ...sortQuery,
  });
  const counts = summary;
  const currentPage = page;
  const filtersActive = Boolean(category !== 'all' || search || course !== 'all' || targetType !== 'all' || tab !== 'all' || sort !== 'due');
  const resetPages = () => { setPage(1); setListPage((model) => ({ ...model, page: 0 })); };
  const reset = () => { setCategory('all'); setSearch(''); setCourse('all'); setTargetType('all'); setTab('all'); setSort('due'); resetPages(); };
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
      renderCell: ({ row }) => <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
        <Typography variant="body2" noWrap sx={{ lineHeight: 1.4 }}>{row.target.name}</Typography>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.3 }}>
          {row.target.type === 'group' ? `กลุ่ม${row.target.members ? ` ${row.target.members.length} คน` : ''}` : `รหัส ${row.target.code}`}
        </Typography>
      </Stack>,
    },
    {
      field: 'category', headerName: 'ประเภท', width: 140, valueGetter: (_, row) => row.category,
      renderCell: ({ row }) => <Chip variant="plain" size="sm" label={row.category} color={row.color} />,
    },
    {
      field: 'status', headerName: 'สถานะ', width: 140, sortable: false,
      renderCell: ({ row }) => { const meta = statusMeta[statusOf(row)]; return <Chip variant="plain" size="sm" label={meta.label} color={meta.color} />; },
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

  if (!ready) return <PageSkeleton variant="cards" />;

  return <Stack spacing={3}>
    <PageHeader testId="my-evaluations-header" title={title} eyebrow={eyebrow} icon={icon} description={description} />
    {error && <Alert severity="error">{error}</Alert>}
    <Grid container spacing={2}>
      {([
        ['all', 'งานทั้งหมด', AssignmentOutlinedIcon, ACCENT.violet, 'รายการที่ได้รับมอบหมาย'],
        ['pending', 'ยังไม่เริ่ม', PendingActionsIcon, ACCENT.amber, 'รอเริ่มการประเมิน'],
        ['draft', 'กำลังประเมิน', EditNoteIcon, ACCENT.blue, 'กลับมาทำต่อได้'],
        ['submitted', 'ส่งแล้ว', CheckCircleOutlineIcon, ACCENT.green, 'ตรวจสอบการประเมินย้อนหลัง'],
      ] as const).map(([key, label, kpiIcon, color, caption]) => <Grid key={key} size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId={`my-evaluations-${key}-kpi`} label={label} value={counts[key]} icon={kpiIcon} color={color} caption={caption} onClick={() => { setTab(key); resetPages(); }} /></Grid>)}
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
            { key: 'category', label: 'แบบประเมิน', value: category, onChange: changeFilter(setCategory), minWidth: 170, options: [{ value: 'all', label: 'ทุกแบบประเมิน' }, ...filterOptions.evaluation_types.map((value) => ({ value, label: EVAL_TYPE_META[value as EvalType]?.label ?? value }))] },
            { key: 'course', label: 'รายวิชา', value: course, onChange: changeFilter(setCourse), minWidth: 230, options: [{ value: 'all', label: 'ทุกรายวิชา' }, ...filterOptions.courses.map((item) => ({ value: item.id, label: item.label }))] },
            { key: 'target', label: 'ผู้รับการประเมิน', value: targetType, onChange: changeFilter(setTargetType), minWidth: 170, options: [{ value: 'all', label: 'ทุกประเภท' }, { value: 'group', label: 'กลุ่ม / ทีม' }, { value: 'student', label: 'นักศึกษา' }] },
            { key: 'sort', label: 'เรียงตาม', value: sort, onChange: changeFilter(setSort), minWidth: 190, options: [{ value: 'due', label: 'กำหนดส่งใกล้ที่สุด' }, { value: 'name', label: 'ชื่องานประเมิน' }] },
          ]}
          actions={<ViewModeToggle value={viewMode} onChange={(mode) => { setViewMode(mode); setPage(1); }} testId="my-evaluations-view-mode" />}
          active={filtersActive}
          onReset={reset}
        />
      </Box>
    </Card>

    {total === 0 && !loading ? <Card sx={softCard}><Stack spacing={1.5} sx={{ alignItems: 'center', py: 7, px: 2 }}><SearchOffIcon sx={{ fontSize: 48, color: 'text.disabled' }} />{summary.all === 0 ? <><Typography variant="h6">ยังไม่มีงานประเมินที่ได้รับมอบหมาย</Typography><Typography color="text.secondary">เมื่อมีการมอบหมายให้คุณเป็นผู้ประเมิน งานจะแสดงที่นี่</Typography></> : <><Typography variant="h6">ไม่พบงานประเมินที่ตรงกับการค้นหา</Typography><Typography color="text.secondary">ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</Typography><Button variant="outlined" onClick={reset}>ล้างตัวกรอง</Button></>}</Stack></Card> : viewMode === 'list' ? <Card sx={softCard}>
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
        noRowsLabel="ไม่พบงานประเมิน"
        sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      />
    </Card> : <Grid container spacing={2.5}>
      {tasks.map((task) => {
        const status = statusOf(task); const meta = statusMeta[status]; const schedule = scheduleOf(task, now);
        const answers = answerProgress(task.assignment.form_version.draft, task.response.answers);
        const { answered: rated, total } = answers;
        const progress = progressPercent(answers, status === 'submitted');
        const editable = canManage && task.is_mine && schedule === 'open' && status !== 'submitted';
        const soon = schedule === 'open' && Date.parse(task.assignment.due_at) - now <= 3 * 86400000 && status !== 'submitted';
        const overdue = schedule === 'closed' && status !== 'submitted';
        const dueTone = overdue ? ACCENT.red : soon ? ACCENT.amber : null;
        const action = editable ? (status === 'draft' ? 'ประเมินต่อ' : 'เริ่มประเมิน') : status === 'submitted' ? 'ดูคำตอบที่ส่ง' : 'ดูรายละเอียด';
        return <Grid key={task.id} size={{ xs: 12, md: 6, xl: 4 }}>
          <Card
            data-testid="my-evaluations-card"
            onClick={() => router.push(`${detailPath}/${task.id}`)}
            sx={(theme) => ({
              ...softCard(theme), height: '100%', cursor: 'pointer', position: 'relative', overflow: 'hidden',
              transition: 'transform .2s ease, box-shadow .2s ease',
              '&:hover': { transform: 'translateY(-2px)', boxShadow: `0 18px 40px -26px ${alpha(ACCENT.blue, 0.7)}` },
              '&:hover .task-cta': { gap: 1 },
            })}
          >
            {/* แถบสีหมวดบาง ๆ ด้านบน */}
            <Box sx={{ position: 'absolute', inset: '0 0 auto 0', height: 4, bgcolor: ACCENT.blue }} />
            <CardContent sx={{ p: 2.5, pt: 3, height: '100%', display: 'flex', flexDirection: 'column', gap: 2, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Chip variant="plain" label={task.category} color={ACCENT.blue} size="sm" testId="my-evaluations-card-type" />
                <Chip variant="plain" label={meta.label} color={meta.color} size="sm" testId="my-evaluations-card-status" />
              </Stack>

              <Box>
                <Typography variant="h6" sx={{ fontSize: 17, lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} data-testid="my-evaluations-card-title">{task.assignment.title}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap sx={{ mt: 0.25 }} data-testid="my-evaluations-card-course">{task.assignment.course}</Typography>
              </Box>

              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', p: 1.25, borderRadius: RADIUS.card, bgcolor: alpha(ACCENT.blue, 0.05) }}>
                <Avatar variant="rounded" sx={{ width: 40, height: 40, borderRadius: 1.5, bgcolor: alpha(ACCENT.blue, 0.12), color: ACCENT.blue }}>
                  {task.target.type === 'group' ? <GroupsOutlinedIcon fontSize="small" /> : <PersonOutlineIcon fontSize="small" />}
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">{task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'นักศึกษาที่รับการประเมิน'}</Typography>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="my-evaluations-card-target">{task.target.code ? `${task.target.code} ` : ''}{task.target.name}</Typography>
                  {!task.is_mine && <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>ผู้ประเมิน {task.evaluator_name}</Typography>}
                </Box>
                {task.target.type === 'group' && task.target.members && <Box sx={{ flexShrink: 0 }}><TeamMembers members={task.target.members} compact /></Box>}
              </Stack>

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
                <Stack className="task-cta" direction="row" sx={{ alignItems: 'center', gap: 0.5, flexShrink: 0, color: editable ? ACCENT.blue : 'text.secondary', transition: 'gap .2s' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, color: 'inherit' }} data-testid="my-evaluations-card-action">{action}</Typography>
                  {editable ? <ArrowForwardIcon sx={{ fontSize: 18 }} /> : <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />}
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>;
      })}
    </Grid>}
    {viewMode === 'card' && <AppPagination page={currentPage} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />}
  </Stack>;
}
