'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import PageHeader from '@/components/common/PageHeader';
import KpiCard from '@/components/common/KpiCard';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import AppPagination from '@/components/common/AppPagination';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import AssignmentCard from '@/components/assignment/AssignmentCard';
import PipelineStrip from '@/components/assignment/PipelineStrip';
import DetailDialog from '@/components/assignment/DetailDialog';
import {
  ASSIGNMENTS,
  ASSIGNMENT_STATUS_META,
  EVAL_TYPE_META,
  deleteAssignment,
  taskCount,
  type Assignment,
  type EvalType,
  type AssignmentStatus,
} from '@/data/formManagement';

// --- หน้าเพจ -----------------------------------------------------------------

const TYPE_OPTIONS = [
  { value: 'all', label: 'ทุกประเภท' },
  ...(Object.keys(EVAL_TYPE_META) as EvalType[]).map((t) => ({ value: t, label: EVAL_TYPE_META[t].label })),
];
const STATUS_OPTIONS = [
  { value: 'all', label: 'ทุกสถานะ' },
  ...(Object.keys(ASSIGNMENT_STATUS_META) as AssignmentStatus[]).map((s) => ({ value: s, label: ASSIGNMENT_STATUS_META[s].label })),
];
const CARDS_PER_PAGE = 6;

export default function AssignmentPage() {
  const router = useRouter();
  const [assignments, setAssignments] = React.useState<Assignment[]>(() => [...ASSIGNMENTS]);
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<'all' | EvalType>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | AssignmentStatus>('all');
  const [detail, setDetail] = React.useState<Assignment | null>(null);
  const [page, setPage] = React.useState(1);

  const summary = React.useMemo(() => {
    const totalTasks = assignments.reduce((s, a) => s + taskCount(a), 0);
    const submitted = assignments.reduce((s, a) => s + a.submitted, 0);
    return {
      total: assignments.length,
      active: assignments.filter((a) => a.status === 'active').length,
      totalTasks,
      submitted,
      completion: totalTasks === 0 ? 0 : Math.round((submitted / totalTasks) * 100),
    };
  }, [assignments]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments.filter(
      (a) =>
        (typeFilter === 'all' || a.type === typeFilter) &&
        (statusFilter === 'all' || a.status === statusFilter) &&
        (q === '' ||
          a.title.toLowerCase().includes(q) ||
          a.subject.toLowerCase().includes(q) ||
          a.subjectCode.toLowerCase().includes(q)),
    );
  }, [assignments, search, typeFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / CARDS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const paginatedAssignments = filtered.slice(
    (currentPage - 1) * CARDS_PER_PAGE,
    currentPage * CARDS_PER_PAGE,
  );

  const filtersActive = typeFilter !== 'all' || statusFilter !== 'all' || search.trim() !== '';
  const resetFilters = () => {
    setTypeFilter('all');
    setStatusFilter('all');
    setSearch('');
    setPage(1);
  };

  const editAssignment = (assignment: Assignment) => {
    router.push(`/evaluation/assignment/edit/${encodeURIComponent(assignment.id)}`);
  };

  const removeAssignment = async (assignment: Assignment) => {
    const confirmed = await alert.confirm(
      'ลบการมอบหมาย?',
      `ต้องการลบ “${assignment.title}” ใช่หรือไม่? งานประเมินที่เกี่ยวข้องจะถูกนำออกจากรายการนี้`,
      {
        confirmText: 'ลบ',
        cancelText: 'ยกเลิก',
        danger: true,
        icon: 'warning',
      },
    );
    if (!confirmed) return;

    deleteAssignment(assignment.id);
    setAssignments((current) => current.filter((item) => item.id !== assignment.id));
    setDetail((current) => current?.id === assignment.id ? null : current);
    await alert.success('ลบสำเร็จ', `ลบการมอบหมาย “${assignment.title}” เรียบร้อยแล้ว`);
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="การมอบหมายงานประเมิน"
        description="มอบหมายแบบฟอร์มและเกณฑ์ให้ผู้ประเมิน สร้างงานประเมินอัตโนมัติ และติดตามความคืบหน้า"
        actions={
          <Button variant="solid" startIcon={AddIcon} onClick={() => router.push('/evaluation/assignment/add')}>
            มอบหมายใหม่
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard label="การมอบหมายทั้งหมด" value={summary.total} icon={AssignmentIndIcon} color={ACCENT.violet} caption="ทุกสถานะ" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard label="กำลังดำเนินการ" value={summary.active} icon={PendingActionsIcon} color={ACCENT.blue} caption="ยังเปิดรับการประเมิน" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard label="งานที่สร้างทั้งหมด" value={summary.totalTasks} icon={PlaylistAddCheckIcon} color={ACCENT.cyan} caption={`ส่งแล้ว ${summary.submitted} งาน`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard label="ความคืบหน้าโดยรวม" value={`${summary.completion}%`} icon={TaskAltIcon} color={ACCENT.green} caption="งานที่ส่งต่องานทั้งหมด" />
        </Grid>
      </Grid>

      <PipelineStrip />

      <FilterBar
        align="right"
        leading={
          <Typography variant="subtitle2">
            รายการมอบหมาย {filtered.length} รายการ
          </Typography>
        }
        search={{
          value: search,
          onChange: (value) => {
            setSearch(value);
            setPage(1);
          },
          placeholder: 'ค้นหาชื่อ, วิชา…',
        }}
        filters={[
          {
            key: 'type',
            label: 'ประเภท',
            value: typeFilter,
            onChange: (value) => {
              setTypeFilter(value as typeof typeFilter);
              setPage(1);
            },
            options: TYPE_OPTIONS,
          },
          {
            key: 'status',
            label: 'สถานะ',
            value: statusFilter,
            onChange: (value) => {
              setStatusFilter(value as typeof statusFilter);
              setPage(1);
            },
            options: STATUS_OPTIONS,
          },
        ]}
        onReset={resetFilters}
        active={filtersActive}
      />

      {filtered.length === 0 ? (
        <Card sx={softCard}>
          <CardContent>
            <Stack spacing={1} sx={{ alignItems: 'center', py: 6 }}>
              <AssignmentIndIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography variant="h6">ไม่พบการมอบหมายที่ตรงกับตัวกรอง</Typography>
              <Typography variant="body2" color="text.secondary">
                ลองสร้างการมอบหมายใหม่ หรือปรับตัวกรองด้านบน
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={2.5}>
          <Grid container spacing={2}>
            {paginatedAssignments.map((a) => (
              <Grid key={a.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                <AssignmentCard
                  a={a}
                  onView={setDetail}
                  onEdit={editAssignment}
                  onDelete={removeAssignment}
                />
              </Grid>
            ))}
          </Grid>

          <AppPagination
            page={currentPage}
            pageSize={CARDS_PER_PAGE}
            total={filtered.length}
            onPageChange={setPage}
          />
        </Stack>
      )}

      <DetailDialog a={detail} onClose={() => setDetail(null)} />
    </Stack>
  );
}
