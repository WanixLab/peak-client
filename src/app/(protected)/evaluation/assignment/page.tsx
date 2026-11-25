'use client';

import PageSkeleton from '@/components/common/PageSkeleton';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Box, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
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
import ViewModeToggle, { type ViewMode } from '@/components/common/ViewModeToggle';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import AssignmentCard, { AssignmentCardSkeleton } from '@/components/assignment/AssignmentCard';
import AssignmentListTable, { ASSIGNMENT_LIST_PAGE_SIZE } from '@/components/assignment/AssignmentListTable';
import DetailDialog from '@/components/assignment/DetailDialog';
import SeriesScoresDialog from '@/components/assignment/SeriesScoresDialog';
import AssignmentResultsDialog from '@/components/assignment/AssignmentResultsDialog';
import AssignmentLifecycleDialog from '@/components/assignment/AssignmentLifecycleDialog';
import { usePagePermission } from '@/components/layout/PagePermission';
import { listPage, type AssignmentPageResult } from '@/services/evaluatorAssignmentService';
import { useDebounced } from '@/components/common/useServerTable';
import type { GridSortModel } from '@mui/x-data-grid';
import {
  ASSIGNMENT_STATUS_META,
  EVAL_TYPE_META,
  type EvalType,
  type AssignmentStatus,
} from '@/data/formManagement';
import type { EvaluatorAssignmentDto } from '@/models';
import { remove as deleteAssignment } from '@/services/evaluatorAssignmentService';
import { errorMessage } from '@/utils/errorMessage';

const TYPE_OPTIONS = [
  { value: 'all', label: 'ทุกประเภท' },
  ...(Object.keys(EVAL_TYPE_META) as EvalType[]).map((t) => ({ value: t, label: EVAL_TYPE_META[t].label })),
];
const STATUS_OPTIONS = [
  { value: 'all', label: 'ทุกสถานะ' },
  ...(Object.keys(ASSIGNMENT_STATUS_META) as AssignmentStatus[]).map((s) => ({ value: s, label: ASSIGNMENT_STATUS_META[s].label })),
];
const CARDS_PER_PAGE = 6;

type SortValue = 'due' | 'newest' | 'progress' | 'title';
const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: 'due', label: 'ใกล้ครบกำหนด' },
  { value: 'newest', label: 'เริ่มล่าสุด' },
  { value: 'progress', label: 'ความคืบหน้าน้อยสุด' },
  { value: 'title', label: 'ชื่อ (ก–ฮ)' },
];
// ตัวเลือก "เรียงตาม" → การเรียงที่ server (due = ค่าเริ่มต้นของ server: งานที่ยังไม่ปิดขึ้นก่อน)
const SORT_QUERY: Record<SortValue, { sort_field?: string; sort_dir?: 'asc' | 'desc' }> = {
  due: {},
  newest: { sort_field: 'start_at', sort_dir: 'desc' },
  progress: { sort_field: 'progress', sort_dir: 'asc' },
  title: { sort_field: 'title', sort_dir: 'asc' },
};

export default function AssignmentPage() {
  const router = useRouter();
  const [search, setSearch] = React.useState('');
  const [typeFilter, setTypeFilter] = React.useState<'all' | EvalType>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | AssignmentStatus>('all');
  const [sort, setSort] = React.useState<SortValue>('due');
  const [viewMode, setViewMode] = React.useState<ViewMode>('card');
  const [detail, setDetail] = React.useState<EvaluatorAssignmentDto | null>(null);
  const [seriesId, setSeriesId] = React.useState<string | null>(null);
  const [resultsOf, setResultsOf] = React.useState<EvaluatorAssignmentDto | null>(null);
  const [manageOf, setManageOf] = React.useState<EvaluatorAssignmentDto | null>(null);
  // VIEW อย่างเดียว = ดูรายการ/ความคืบหน้าได้ แต่สร้าง แก้ ลบ ปิดรับการประเมิน ประกาศผลไม่ได้
  const { canManage } = usePagePermission('/evaluation/assignment');
  const [page, setPage] = React.useState(1);
  // การมอบหมายที่กำลังลบอยู่ — ปิดปุ่มของรายการนั้นระหว่างรอ
  const [busyIds, setBusyIds] = React.useState<Set<string>>(() => new Set());
  const setBusy = (id: string, busy: boolean) =>
    setBusyIds((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  const changeView = (mode: ViewMode) => {
    setViewMode(mode);
    setPage(1);
  };

  const [listPageSize, setListPageSize] = React.useState(ASSIGNMENT_LIST_PAGE_SIZE);
  const [gridSort, setGridSort] = React.useState<GridSortModel>([]);
  const pageSize = viewMode === 'list' ? listPageSize : CARDS_PER_PAGE;
  const currentPage = page;
  const keyword = useDebounced(search.trim());
  const [reloadKey, setReloadKey] = React.useState(0);
  const retry = () => setReloadKey((key) => key + 1);
  // ดึงเฉพาะหน้าที่แสดง — ค้นหา กรอง เรียง ทำที่ server
  const sortQuery = viewMode === 'list' && gridSort[0]?.sort
    ? { sort_field: gridSort[0].field, sort_dir: gridSort[0].sort }
    : SORT_QUERY[sort];
  const requestKey = JSON.stringify([page, pageSize, keyword, typeFilter, statusFilter, sortQuery, reloadKey]);
  const [loaded, setLoaded] = React.useState<{ key: string; data?: AssignmentPageResult; error?: boolean }>({ key: '' });
  React.useEffect(() => {
    let cancelled = false;
    void listPage({
      page: page - 1,
      page_size: pageSize,
      keyword: keyword || undefined,
      evaluation_type: typeFilter === 'all' ? undefined : typeFilter,
      status: statusFilter === 'all' ? undefined : statusFilter,
      ...sortQuery,
    })
      .then((data) => { if (!cancelled) setLoaded({ key: requestKey, data }); })
      .catch(() => { if (!cancelled) setLoaded((current) => ({ key: requestKey, data: current.data, error: true })); });
    return () => { cancelled = true; };
    // requestKey covers every input of the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);
  const loading = loaded.key !== requestKey;
  const error = !loading && Boolean(loaded.error);
  const paginatedAssignments = loaded.data?.items ?? [];
  const filtered = { length: loaded.data?.total_count ?? 0 };
  const assignments = paginatedAssignments;
  const summary = {
    total: loaded.data?.summary.total ?? 0,
    active: loaded.data?.summary.active ?? 0,
    totalTasks: loaded.data?.summary.total_tasks ?? 0,
    submitted: loaded.data?.summary.submitted ?? 0,
    completion: loaded.data?.summary.total_tasks
      ? Math.round((loaded.data.summary.submitted / loaded.data.summary.total_tasks) * 100)
      : 0,
  };

  const filtersActive = typeFilter !== 'all' || statusFilter !== 'all' || search.trim() !== '';
  const resetFilters = () => {
    setTypeFilter('all');
    setStatusFilter('all');
    setSearch('');
    setSort('due');
    setPage(1);
  };

  const editAssignment = React.useCallback(
    (assignment: EvaluatorAssignmentDto) => {
      router.push(`/evaluation/assignment/edit/${encodeURIComponent(assignment.id)}`);
    },
    [router],
  );

  const removeAssignment = async (assignment: EvaluatorAssignmentDto) => {
    const confirmed = await alert.confirm(
      'ลบการมอบหมาย?',
      assignment.submitted_count > 0
        ? `“${assignment.title}” มีผู้ประเมินส่งแล้ว ${assignment.submitted_count} งาน การลบจะนำงานประเมินและผลคะแนนของการมอบหมายนี้ออกทั้งหมด ใช่หรือไม่?`
        : `ต้องการลบ “${assignment.title}” ใช่หรือไม่? งานประเมินที่เกี่ยวข้องจะถูกนำออกจากรายการนี้`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true, icon: 'warning' },
    );
    if (!confirmed) return;

    setBusy(assignment.id, true);
    try {
      await deleteAssignment(assignment.id);
      retry();
      setDetail((current) => (current?.id === assignment.id ? null : current));
      await alert.success('ลบสำเร็จ', `ลบการมอบหมาย “${assignment.title}” เรียบร้อยแล้ว`);
    } catch (err) {
      await alert.error('ลบไม่สำเร็จ', errorMessage(err, 'ลบการมอบหมายไม่สำเร็จ'));
    } finally {
      setBusy(assignment.id, false);
    }
  };

  const firstLoad = !loaded.data && !loaded.error;
  if (firstLoad) return <PageSkeleton variant="cards" />;
  const loadFailed = Boolean(error) && assignments.length === 0;

  const filterBar = (
  <FilterBar
      testId="assignments"
      align="right"
      leading={<Typography variant="subtitle2" data-testid="assignments-total">รายการมอบหมาย {filtered.length} รายการ</Typography>}
      search={{
        value: search,
        onChange: (value) => {
          setSearch(value);
          setPage(1);
        },
        placeholder: 'ค้นหาชื่อ, วิชา, แบบฟอร์ม…',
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
        {
          key: 'sort',
          label: 'เรียงตาม',
          value: sort,
          onChange: (value) => {
            setSort(value as SortValue);
            setPage(1);
          },
          options: SORT_OPTIONS,
          minWidth: 170,
        },
      ]}
      actions={<ViewModeToggle value={viewMode} onChange={changeView} testId="assignments-view-mode" />}
      onReset={resetFilters}
      active={filtersActive}
    />
  );

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay open={busyIds.size > 0} title="กำลังลบการมอบหมาย" description="กรุณารอสักครู่ ระบบกำลังลบงานประเมินและผลคะแนนที่เกี่ยวข้อง" />
      <PageHeader
        testId="assignments-header"
        title="การมอบหมายงานประเมิน"
        description="มอบหมายแบบฟอร์มและเกณฑ์ให้ผู้ประเมิน สร้างงานประเมินอัตโนมัติ และติดตามความคืบหน้า"
        actions={
          canManage ? (
            <Button variant="solid" color="#ffffff" startIcon={AddIcon} data-testid="assignments-add-button" onClick={() => router.push('/evaluation/assignment/add')}>
              มอบหมายใหม่
            </Button>
          ) : undefined
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard testId="assignments-total-kpi" label="การมอบหมายทั้งหมด" value={summary.total} icon={AssignmentIndIcon} color={ACCENT.violet} caption="ทุกสถานะ" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard testId="assignments-active-kpi" label="กำลังดำเนินการ" value={summary.active} icon={PendingActionsIcon} color={ACCENT.blue} caption="ยังเปิดรับการประเมิน" />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard testId="assignments-tasks-kpi" label="งานที่สร้างทั้งหมด" value={summary.totalTasks} icon={PlaylistAddCheckIcon} color={ACCENT.cyan} caption={`ส่งแล้ว ${summary.submitted} งาน`} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard testId="assignments-completion-kpi" label="ความคืบหน้าโดยรวม" value={`${summary.completion}%`} icon={TaskAltIcon} color={ACCENT.green} caption="งานที่ส่งต่องานทั้งหมด" />
        </Grid>
      </Grid>

      {filterBar}

      {error && !loadFailed && (
        <Alert
          severity="error"
          action={
            <Button variant="ghost" color={ACCENT.red} size="sm" onClick={retry}>
              ลองใหม่
            </Button>
          }
        >
          โหลดการมอบหมายล่าสุดไม่สำเร็จ
        </Alert>
      )}

      {firstLoad ? (
        <Grid container spacing={2}>
          {Array.from({ length: 6 }).map((_, index) => (
            <Grid key={index} size={{ xs: 12, sm: 6, lg: 4 }}>
              <AssignmentCardSkeleton />
            </Grid>
          ))}
        </Grid>
      ) : loadFailed || filtered.length === 0 ? (
        <Card sx={[softCard, { border: '1px dashed', borderColor: 'divider' }]}>
          <CardContent>
            <Stack spacing={1.25} sx={{ py: { xs: 5, sm: 7 }, alignItems: 'center', textAlign: 'center' }}>
              <Box
                sx={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 64,
                  height: 64,
                  borderRadius: 1.5,
                  color: loadFailed ? ACCENT.red : ACCENT.violet,
                  bgcolor: alpha(loadFailed ? ACCENT.red : ACCENT.violet, 0.1),
                }}
              >
                <AssignmentIndIcon sx={{ fontSize: 32 }} />
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 600 }} data-testid="assignments-empty-title">
                {loadFailed
                  ? 'โหลดการมอบหมายไม่สำเร็จ'
                  : filtersActive
                    ? 'ไม่พบการมอบหมายที่ตรงกับตัวกรอง'
                    : 'ยังไม่มีการมอบหมายงานประเมิน'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 440 }}>
                {loadFailed
                  ? 'กรุณาลองใหม่อีกครั้ง'
                  : filtersActive
                    ? 'ลองเปลี่ยนคำค้น ประเภท หรือสถานะ แล้วค้นหาอีกครั้ง'
                    : 'เลือกแบบฟอร์ม เกณฑ์ ผู้ประเมิน และผู้ถูกประเมิน ระบบจะสร้างงานประเมินให้อัตโนมัติ'}
              </Typography>
              {loadFailed ? (
                <Button variant="soft" color={ACCENT.violet} onClick={retry}>
                  ลองใหม่
                </Button>
              ) : filtersActive ? (
                <Button variant="soft" color={ACCENT.violet} onClick={resetFilters}>
                  ล้างตัวกรอง
                </Button>
              ) : canManage ? (
                <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} onClick={() => router.push('/evaluation/assignment/add')}>
                  มอบหมายใหม่
                </Button>
              ) : null}
            </Stack>
          </CardContent>
        </Card>
      ) : viewMode === 'list' ? (
        <AssignmentListTable
          rows={paginatedAssignments}
          total={filtered.length}
          loading={loading}
          sortModel={gridSort}
          onSortModelChange={(model) => {
            setGridSort(model);
            setPage(1);
          }}
          page={currentPage}
          onPageChange={setPage}
          pageSize={listPageSize}
          onPageSizeChange={(size) => {
            setListPageSize(size);
            setPage(1);
          }}
          busyIds={busyIds}
          noRowsLabel="ไม่พบการมอบหมาย"
          onView={setDetail}
          onEdit={editAssignment}
          onDelete={removeAssignment}
        />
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
                  busy={busyIds.has(a.id)}
                />
              </Grid>
            ))}
          </Grid>

          <AppPagination page={currentPage} pageSize={CARDS_PER_PAGE} total={filtered.length} onPageChange={setPage} />
        </Stack>
      )}

      <DetailDialog a={detail} onClose={() => setDetail(null)} onViewSeries={setSeriesId} onViewResults={setResultsOf} onManage={setManageOf} />
      <AssignmentResultsDialog a={resultsOf} onClose={() => setResultsOf(null)} />
      <AssignmentLifecycleDialog a={manageOf} canManage={canManage} onClose={() => setManageOf(null)} />
      <SeriesScoresDialog seriesId={seriesId} onClose={() => setSeriesId(null)} />
    </Stack>
  );
}
