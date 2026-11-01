'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Avatar, Box, Card, CardContent, Divider, Grid, LinearProgress, Skeleton, Stack, Tab, Tabs, Typography } from '@mui/material';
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
import PageHeader from '@/components/common/PageHeader';
import KpiCard from '@/components/common/KpiCard';
import FilterBar from '@/components/common/FilterBar';
import AppPagination from '@/components/common/AppPagination';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { usePagePermission } from '@/components/layout/PagePermission';
import { answerProgress, progressPercent, statusOf, scheduleOf, evaluationDate as formatDate, EVALUATIONS_PATH } from '@/data/myEvaluations';
import { useMyEvaluations } from './useMyEvaluations';
import TeamMembers from './TeamMembers';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

const PAGE_SIZE = 6;
const statusMeta = {
  pending: { label: 'ยังไม่เริ่ม', color: ACCENT.amber },
  draft: { label: 'กำลังประเมิน', color: ACCENT.blue },
  submitted: { label: 'ส่งแล้ว', color: ACCENT.green },
};

export interface EvaluationTaskBoardProps {
  title: string;
  eyebrow: string;
  description: string;
  icon: SvgIconComponent;
  /** แสดงเฉพาะงานที่เป้าหมายเป็นกลุ่ม (หน้าประเมินทีม) */
  groupOnly?: boolean;
  /** route ของหน้าทำแบบประเมิน — การ์ดพาไปที่ `${detailPath}/${task.id}` */
  detailPath: string;
}

/**
 * รายการงานประเมินของผู้ใช้ที่ login (ผู้ดูแลระบบเห็นทุกงาน) — ใช้ร่วมกันระหว่าง
 * "งานประเมินของฉัน" และ "การประเมินทีม" ซึ่งเป็นข้อมูลชุดเดียวกันแต่กรองเฉพาะกลุ่ม
 */
export default function EvaluationTaskBoard({ title, eyebrow, description, icon, groupOnly = false, detailPath }: EvaluationTaskBoardProps) {
  // บันทึก/ส่งใช้ API ของ "งานประเมินของฉัน" จึงยึดสิทธิ์จัดการของเมนูนั้น
  const { canManage } = usePagePermission(EVALUATIONS_PATH);
  const router = useRouter();
  const { tasks: allTasks, ready, now, error } = useMyEvaluations();
  const tasks = React.useMemo(() => groupOnly ? allTasks.filter((task) => task.target.type === 'group') : allTasks, [allTasks, groupOnly]);
  const [category, setCategory] = React.useState('all');
  const [tab, setTab] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const [course, setCourse] = React.useState('all');
  const [targetType, setTargetType] = React.useState('all');
  const [sort, setSort] = React.useState('due');
  const [page, setPage] = React.useState(1);
  const counts = { all: tasks.length, pending: tasks.filter((t) => statusOf(t) === 'pending').length, draft: tasks.filter((t) => statusOf(t) === 'draft').length, submitted: tasks.filter((t) => statusOf(t) === 'submitted').length };
  const filtered = tasks.filter((task) => {
    const query = search.trim().toLocaleLowerCase();
    const memberText = (task.target.members ?? []).map((member) => `${member.code} ${member.name}`).join(' ');
    return (category === 'all' || task.category === category) && (tab === 'all' || statusOf(task) === tab) && (course === 'all' || task.assignment.course === course)
      && (targetType === 'all' || task.target.type === targetType)
      && (!query || [task.assignment.title, task.assignment.course, task.assignment.form_version.name, task.target.code, task.target.name, memberText].join(' ').toLocaleLowerCase().includes(query));
  }).sort((a, b) => sort === 'name' ? a.assignment.title.localeCompare(b.assignment.title, 'th') : Date.parse(a.assignment.due_at) - Date.parse(b.assignment.due_at));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const filtersActive = Boolean(category !== 'all' || search || course !== 'all' || targetType !== 'all' || tab !== 'all' || sort !== 'due');
  const reset = () => { setCategory('all'); setSearch(''); setCourse('all'); setTargetType('all'); setTab('all'); setSort('due'); setPage(1); };
  const changeFilter = (setter: (value: string) => void) => (value: string) => { setter(value); setPage(1); };
  const unit = groupOnly ? 'ทีม' : 'งาน';

  return <Stack spacing={3}>
    <PageHeader title={title} eyebrow={eyebrow} icon={icon} description={description} />
    {error && <Alert severity="error">{error}</Alert>}
    <Grid container spacing={2}>
      {([
        ['all', 'งานทั้งหมด', AssignmentOutlinedIcon, ACCENT.violet, 'รายการที่ได้รับมอบหมาย'],
        ['pending', 'ยังไม่เริ่ม', PendingActionsIcon, ACCENT.amber, 'รอเริ่มการประเมิน'],
        ['draft', 'กำลังประเมิน', EditNoteIcon, ACCENT.blue, 'กลับมาทำต่อได้'],
        ['submitted', 'ส่งแล้ว', CheckCircleOutlineIcon, ACCENT.green, 'ตรวจสอบการประเมินย้อนหลัง'],
      ] as const).map(([key, label, kpiIcon, color, caption]) => <Grid key={key} size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard label={label} value={ready ? counts[key] : '—'} icon={kpiIcon} color={color} caption={caption} onClick={() => { setTab(key); setPage(1); }} /></Grid>)}
    </Grid>

    {/* ค้นหา / กรอง — หัวข้อ + แท็บสถานะ + แถวค้นหาและตัวกรองอยู่ในการ์ดเดียว */}
    <Card sx={softCard}>
      <Box sx={{ px: { xs: 2, sm: 3 }, pt: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 1.5 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>{groupOnly ? 'ทีมที่ต้องประเมิน' : 'รายการประเมิน'}</Typography>
            <Typography variant="body2" color="text.secondary">{groupOnly ? 'ค้นหาจากชื่องาน รายวิชา ชื่อทีม หรือชื่อสมาชิก' : 'ค้นหาและกรองงานตามสถานะ รายวิชา และผู้รับการประเมิน'}</Typography>
          </Box>
          <Chip
            label={filtered.length === counts.all ? `${counts.all} ${unit}` : `แสดง ${filtered.length} จาก ${counts.all} ${unit}`}
            color={ACCENT.violet}
            variant="soft"
          />
        </Stack>
        <Tabs value={tab} onChange={(_, value: string) => { setTab(value); setPage(1); }} variant="scrollable" scrollButtons="auto" aria-label="สถานะงานประเมิน" sx={{ mt: 1.5 }}>
          {([['all', 'ทั้งหมด'], ['pending', 'ยังไม่เริ่ม'], ['draft', 'กำลังประเมิน'], ['submitted', 'ส่งแล้ว']] as const).map(([key, label]) => <Tab key={key} value={key} label={`${label} (${counts[key]})`} />)}
        </Tabs>
      </Box>
      <Divider />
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
          disableCard
          search={{ value: search, onChange: changeFilter(setSearch), placeholder: groupOnly ? 'ค้นหางาน ทีม หรือสมาชิก…' : 'ค้นหางาน กลุ่ม นักศึกษา หรือแบบฟอร์ม…', minWidth: 340 }}
          filters={[
            { key: 'category', label: 'แบบประเมิน', value: category, onChange: changeFilter(setCategory), minWidth: 170, options: [{ value: 'all', label: 'ทุกแบบประเมิน' }, ...Array.from(new Set(tasks.map((task) => task.category))).map((value) => ({ value, label: value }))] },
            { key: 'course', label: 'รายวิชา', value: course, onChange: changeFilter(setCourse), minWidth: 230, options: [{ value: 'all', label: 'ทุกรายวิชา' }, ...Array.from(new Set(tasks.map((task) => task.assignment.course))).map((value) => ({ value, label: value }))] },
            ...(groupOnly ? [] : [{ key: 'target', label: 'ผู้รับการประเมิน', value: targetType, onChange: changeFilter(setTargetType), minWidth: 170, options: [{ value: 'all', label: 'ทุกประเภท' }, { value: 'group', label: 'กลุ่ม' }, { value: 'student', label: 'นักศึกษา' }] }]),
            { key: 'sort', label: 'เรียงตาม', value: sort, onChange: changeFilter(setSort), minWidth: 190, options: [{ value: 'due', label: 'กำหนดส่งใกล้ที่สุด' }, { value: 'name', label: 'ชื่องานประเมิน' }] },
          ]}
          active={filtersActive}
          onReset={reset}
        />
      </Box>
    </Card>

    {!ready ? <Grid container spacing={2}>{[0, 1, 2].map((id) => <Grid key={id} size={{ xs: 12, md: 6, xl: 4 }}><Skeleton variant="rounded" height={330} /></Grid>)}</Grid> : filtered.length === 0 ? <Card sx={softCard}><Stack spacing={1.5} sx={{ alignItems: 'center', py: 7, px: 2 }}><SearchOffIcon sx={{ fontSize: 48, color: 'text.disabled' }} />{tasks.length === 0 ? <><Typography variant="h6">{groupOnly ? 'ยังไม่มีทีมที่ต้องประเมิน' : 'ยังไม่มีงานประเมินที่ได้รับมอบหมาย'}</Typography><Typography color="text.secondary">{groupOnly ? 'เมื่อมีการมอบหมายให้คุณประเมินทีม รายการจะแสดงที่นี่' : 'เมื่อมีการมอบหมายให้คุณเป็นผู้ประเมิน งานจะแสดงที่นี่'}</Typography></> : <><Typography variant="h6">ไม่พบงานประเมินที่ตรงกับการค้นหา</Typography><Typography color="text.secondary">ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง</Typography><Button variant="outlined" onClick={reset}>ล้างตัวกรอง</Button></>}</Stack></Card> : <Grid container spacing={2.5}>
      {filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map((task) => {
        const status = statusOf(task); const meta = statusMeta[status]; const schedule = scheduleOf(task, now);
        const answers = answerProgress(task.assignment.form_version.draft, task.response.answers);
        const { answered: rated, total } = answers;
        const progress = progressPercent(answers, status === 'submitted');
        const editable = canManage && task.is_mine && schedule === 'open' && status !== 'submitted';
        const soon = schedule === 'open' && Date.parse(task.assignment.due_at) - now <= 3 * 86400000 && status !== 'submitted';
        return <Grid key={task.id} size={{ xs: 12, md: 6, xl: 4 }}>
          <Card sx={(theme) => ({ ...softCard(theme), height: '100%', borderTop: `3px solid ${task.color}`, transition: 'box-shadow .2s', '&:hover': { boxShadow: `0 16px 36px -24px ${alpha(ACCENT.violet, 0.5)}` } })}>
            <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}><Avatar variant="rounded" sx={{ bgcolor: alpha(ACCENT.violet, 0.09), color: ACCENT.violet }}>{task.target.type === 'group' ? <GroupsOutlinedIcon /> : <PersonOutlineIcon />}</Avatar><Chip label={meta.label} color={meta.color} size="sm" /></Stack>
              <Chip label={task.category} color={task.color} size="sm" /><Box><Typography variant="caption" color="text.secondary">{task.assignment.course}</Typography><Typography variant="h6" sx={{ fontSize: 17, fontWeight: 700, mt: 0.5, lineHeight: 1.5 }}>{task.assignment.title}</Typography></Box>
              <Box sx={{ px: 1.5, py: 1.25, borderRadius: 1.25, bgcolor: 'action.hover' }}>
                <Typography variant="caption" color="text.secondary">{task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'นักศึกษาที่รับการประเมิน'}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{task.target.code ? `${task.target.code} · ` : ''}{task.target.name}</Typography>
                {task.target.type === 'group' && task.target.members && <Box sx={{ mt: 1 }}><TeamMembers members={task.target.members} compact /></Box>}
                {!task.is_mine && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>ผู้ประเมิน · {task.evaluator_name}</Typography>}
              </Box>
              <Typography variant="body2" color="text.secondary">{task.assignment.form_version.name} · v{task.assignment.form_version.version_no}</Typography><Typography variant="caption" color="text.secondary">{task.assignment.form_version.draft.sections.length} ส่วน · {total} คำถาม · ประมาณ {task.minutes} นาที</Typography>
              <Box sx={{ mt: 'auto' }}><Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}><Typography variant="caption" color="text.secondary">{answers.required && status !== 'submitted' ? `ข้อบังคับ ${answers.requiredAnswered}/${answers.required} · ตอบแล้ว ${rated}/${total} ข้อ` : `ตอบแล้ว ${rated}/${total} ข้อ`}</Typography><Typography variant="caption" sx={{ fontWeight: 700 }}>{progress}%</Typography></Stack><LinearProgress variant="determinate" value={progress} sx={{ height: 5, borderRadius: 1.5, bgcolor: alpha(meta.color, 0.1), '& .MuiLinearProgress-bar': { bgcolor: meta.color } }} /></Box>
              <Divider />
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: soon || (schedule === 'closed' && status !== 'submitted') ? 'warning.main' : 'text.secondary' }}><EventOutlinedIcon sx={{ fontSize: 17 }} /><Typography variant="caption">{schedule === 'upcoming' ? `เปิด ${formatDate(task.assignment.start_at)}` : `กำหนดส่ง ${formatDate(task.assignment.due_at)}`}{status !== 'submitted' && (schedule === 'closed' ? ' · ปิดรับแล้ว' : soon ? ' · ใกล้ครบกำหนด' : '')}</Typography></Stack>
              <Button fullWidth variant={editable ? 'solid' : 'outlined'} color={ACCENT.violet} endIcon={editable ? ArrowForwardIcon : VisibilityOutlinedIcon} onClick={() => router.push(`${detailPath}/${task.id}`)}>{editable ? status === 'draft' ? 'ประเมินต่อ' : 'เริ่มประเมิน' : status === 'submitted' ? 'ดูการประเมินที่ส่งแล้ว' : 'ดูรายละเอียด'}</Button>
            </CardContent>
          </Card>
        </Grid>;
      })}
    </Grid>}
    <AppPagination page={currentPage} pageSize={PAGE_SIZE} total={filtered.length} onPageChange={setPage} />
  </Stack>;
}
