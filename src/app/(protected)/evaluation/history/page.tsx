'use client';

import { ToastMessage } from '@/components/common/AppToast';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { historyViewHref } from '@/data/evaluationHistory';
import {
  Box,
  Card,
  Grid,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
  type GridSortModel,
} from '@mui/x-data-grid';
import HistoryIcon from '@mui/icons-material/History';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';

import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import KpiCard from '@/components/common/KpiCard';
import FilterBar, { type DateRangeValue } from '@/components/common/FilterBar';
import Chip from '@/components/common/Chip';
import DataTable, { orderColumn } from '@/components/common/DataTable';
import type { EvaluationHistoryItemDto, EvaluationHistoryQuery } from '@/models';
import { EVAL_TYPE_META, type EvalType } from '@/data/formManagement';
import { percentTone } from '@/components/assignment/formKit';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  fetchEvaluationHistory,
  selectEvaluationHistory,
  selectEvaluationHistoryError,
  selectEvaluationHistoryStatus,
  selectEvaluationHistorySummary,
  selectEvaluationHistoryTotal,
} from '@/redux/slices/evaluationHistorySlice';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { formatIsoDateTime } from '@/utils/dateTime';

const TYPE_OPTIONS = [
  { value: 'all', label: 'ทุกประเภท' },
  ...(Object.keys(EVAL_TYPE_META) as EvalType[]).map((type) => ({ value: type, label: EVAL_TYPE_META[type].label })),
];

const typeMetaOf = (type: string) =>
  EVAL_TYPE_META[type as EvalType] ?? { label: type, color: ACCENT.slate };


const targetLabel = (row: EvaluationHistoryItemDto) =>
  row.target.type === 'group' ? 'กลุ่ม' : row.target.code;

function TypeChip({ type }: { type: string }) {
  const meta = typeMetaOf(type);
  return <Chip size="sm" variant="plain" color={meta.color} label={meta.label} />;
}

export default function EvaluationHistoryPage() {
  const router = useRouter();
  const userType = useAppSelector((state) => state.auth.user?.userType?.code?.toUpperCase());
  const canViewAll = userType === 'ADMIN' || userType === 'SYSTEM_MANAGER';
  const dispatch = useAppDispatch();
  const rows = useAppSelector(selectEvaluationHistory);
  const totalCount = useAppSelector(selectEvaluationHistoryTotal);
  const summary = useAppSelector(selectEvaluationHistorySummary);
  const status = useAppSelector(selectEvaluationHistoryStatus);
  const loadError = useAppSelector(selectEvaluationHistoryError);
  const loading = status === 'loading';
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ from: '', to: '' });
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const [sortModel, setSortModel] = React.useState<GridSortModel>([]);
  // ค่าเริ่มต้นเห็นเฉพาะของตัวเอง — ผู้ดูแลระบบสลับดูของทุกคนได้
  const [scope, setScope] = React.useState<'mine' | 'all'>('mine');

  React.useEffect(() => {
    // A new search starts again from the first page.
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const listFilters = React.useMemo<Omit<EvaluationHistoryQuery, 'page' | 'page_size'>>(() => ({
    keyword: debouncedSearch || undefined,
      evaluation_type: evaluationType === 'all' ? undefined : evaluationType,
      from: dateRange.from ? `${dateRange.from}T00:00:00+07:00` : undefined,
      to: dateRange.to ? `${dateRange.to}T23:59:59+07:00` : undefined,
      sort_by: sortModel[0]?.field as EvaluationHistoryQuery['sort_by'],
      sort_order: sortModel[0]?.sort ?? undefined,
      scope: canViewAll ? scope : undefined,
  }), [canViewAll, scope, dateRange.from, dateRange.to, debouncedSearch, evaluationType, sortModel]);

  const reload = React.useCallback(() => {
    void dispatch(fetchEvaluationHistory({ ...listFilters, page: pagination.page, page_size: pagination.pageSize }));
  }, [dispatch, listFilters, pagination]);

  React.useEffect(() => {
    reload();
  }, [reload]);

  const resetPage = React.useCallback(() => {
    setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
  }, []);

  const resetFilters = React.useCallback(() => {
    setSearch('');
    setEvaluationType('all');
    setDateRange({ from: '', to: '' });
    setScope('mine');
    resetPage();
  }, [resetPage]);

  const columns = React.useMemo<GridColDef<EvaluationHistoryItemDto>[]>(() => [
    orderColumn<EvaluationHistoryItemDto>(pagination.page * pagination.pageSize),
    {
      field: 'submitted_at',
      headerName: 'วันที่ส่ง',
      width: 170,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatIsoDateTime(params.row.submitted_at)}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'assignment_title',
      headerName: 'การประเมิน',
      minWidth: 220,
      flex: 1.4,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, height: '100%', overflow: 'hidden' }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }} data-testid="evaluation-history-row-title">{params.row.assignment_title}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }} data-testid="evaluation-history-row-course">{params.row.course}</Typography>
        </Box>
      ),
    },
    {
      field: 'target',
      headerName: 'ผู้รับการประเมิน',
      minWidth: 165,
      flex: 1,
      sortable: false,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, height: '100%', overflow: 'hidden' }}>
          <Typography variant="body2" noWrap sx={{ lineHeight: 1.35 }} data-testid="evaluation-history-row-target">{params.row.target.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>{targetLabel(params.row)}</Typography>
        </Box>
      ),
    },
    {
      field: 'evaluator',
      headerName: 'ผู้ประเมิน',
      minWidth: 160,
      flex: 1,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, height: '100%', overflow: 'hidden' }}>
          <Typography variant="body2" noWrap sx={{ lineHeight: 1.35 }}>{params.row.evaluator.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>
            {params.row.is_mine ? 'คุณ' : 'ผู้ประเมินคนอื่น'}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'evaluation_type',
      headerName: 'ประเภท',
      width: 120,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <TypeChip type={params.row.evaluation_type} />
        </Box>
      ),
    },
    {
      field: 'score',
      headerName: 'คะแนน',
      width: 150,
      sortable: false,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => {
        const score = params.row.score;
        if (!score) {
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
              <Typography variant="body2" color="text.secondary">ไม่มีคะแนน</Typography>
            </Box>
          );
        }
        const color = percentTone(score.percent);
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 0.5, height: '100%', width: '100%' }}>
            <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums' }}>
              <Typography variant="subtitle2" sx={{ color }} data-testid="evaluation-history-row-score">{score.percent}%</Typography>
              <Typography variant="caption" color="text.secondary" data-testid="evaluation-history-row-raw-score">{score.raw} / {score.max}</Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={Math.min(100, score.percent)}
              sx={{ height: 5, borderRadius: 3, bgcolor: alpha(color, 0.14), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 3 } }}
            />
          </Box>
        );
      },
    },
  ], [pagination.page, pagination.pageSize]);

  const filtersActive = Boolean(search.trim() || evaluationType !== 'all' || dateRange.from || dateRange.to || scope !== 'mine');

  if (status === 'idle' || (loading && rows.length === 0)) return <PageSkeleton filter={{ fields: 2 }} variant="list" kpis={4} />;

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="evaluation-history-header"
        eyebrow="การประเมิน"
        icon={HistoryOutlinedIcon}
        title="ประวัติการประเมิน"
        description={canViewAll && scope === 'all'
          ? 'การประเมินที่ส่งแล้วทั้งหมดในระบบ (อ่านอย่างเดียว)'
          : 'การประเมินที่คุณส่งแล้ว (อ่านอย่างเดียว)'}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="evaluation-history-total-kpi" label="การประเมินที่ส่งแล้ว" value={summary.total} caption="จำนวนแบบประเมินที่ส่งแล้ว" icon={HistoryIcon} color={ACCENT.violet} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="evaluation-history-assignments-kpi" label="การมอบหมาย" value={summary.assignments} caption="งานมอบหมายที่มีการส่ง" icon={AssignmentIndOutlinedIcon} color={ACCENT.blue} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="evaluation-history-targets-kpi" label="ผู้รับการประเมิน" value={summary.targets} caption="นักศึกษาและกลุ่มที่ได้รับการประเมิน" icon={FlagOutlinedIcon} color={ACCENT.violet} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard testId="evaluation-history-evaluators-kpi" label="ผู้ประเมิน" value={summary.evaluators} caption="ผู้ที่ส่งการประเมินแล้ว" icon={SupervisorAccountOutlinedIcon} color={ACCENT.green} />
        </Grid>
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
          <FilterBar
            testId="evaluation-history"
            disableCard
            search={{
              value: search,
              onChange: setSearch,
              placeholder: 'ค้นหาการประเมิน รายวิชา ผู้ประเมิน หรือผู้รับการประเมิน…',
              minWidth: 330,
            }}
            filters={[
              ...(canViewAll ? [{
                key: 'scope',
                label: 'แสดงงาน',
                value: scope,
                onChange: (value: string) => { setScope(value === 'all' ? 'all' : 'mine'); resetPage(); },
                minWidth: 150,
                options: [{ value: 'mine', label: 'ของฉัน' }, { value: 'all', label: 'ของทุกคน' }],
              }] : []),
              {
                key: 'type',
                label: 'ประเภท',
                value: evaluationType,
                onChange: (value) => { setEvaluationType(value); resetPage(); },
                minWidth: 160,
                options: TYPE_OPTIONS,
              },
              {
                key: 'date',
                type: 'daterange',
                label: 'วันที่ส่ง',
                value: dateRange,
                onChange: (value) => { setDateRange(value); resetPage(); },
                minWidth: 210,
              },
            ]}
            onReset={resetFilters}
            active={filtersActive}
          />
      </Card>

      {loadError && <ToastMessage message={loadError} />}

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
          <Box sx={{ position: 'relative' }}>
            <DataTable<EvaluationHistoryItemDto>
              loadError={loadError} onRetry={reload}
              testId="evaluation-history-table"
              rows={rows}
              columns={columns}
              getRowId={(row) => row.id}
              loading={loading}
              rowCount={totalCount}
              paginationMode="server"
              paginationModel={pagination}
              sortingMode="server"
              sortModel={sortModel}
              onSortModelChange={(model) => { setSortModel(model); setPagination((current) => ({ ...current, page: 0 })); }}
              onPaginationModelChange={setPagination}
              columnHeaderHeight={58}
              rowHeight={64}
              pageSizeOptions={[10, 25, 50, 100]}
              noRowsLabel="ยังไม่มีการประเมินที่ส่งแล้ว"
              onRowClick={(params) => router.push(historyViewHref(String(params.row.id)))}
              sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
            />
          </Box>
      </Card>

    </Stack>
  );
}
