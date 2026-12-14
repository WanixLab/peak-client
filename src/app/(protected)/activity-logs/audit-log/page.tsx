'use client';

import { ToastMessage } from '@/components/common/AppToast';
import ManageSearchOutlinedIcon from '@mui/icons-material/ManageSearchOutlined';
import * as React from 'react';
import {
  Box,
  Card,
  Grid,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  DataGrid,
  GridRow,
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
  type GridRowProps,
  type GridSortModel,
} from '@mui/x-data-grid';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import KpiCard from '@/components/common/KpiCard';
import FilterBar, { type DateRangeValue } from '@/components/common/FilterBar';
import Chip from '@/components/common/Chip';
import { GRID_EMPTY_HEIGHT, gridEmptySlots, orderColumn, rowOpenColumn, rowOpenSx } from '@/components/common/DataTable';
import { ApiError } from '@/services/apiClient';
import * as auditLogService from '@/services/auditLogService';
import type {
  AuditCatalogDto,
  AuditLogDto,
  AuditLogSummary,
  AuditResult,
} from '@/models';
import { useAppSelector } from '@/redux/hooks';
import { ACCENT } from '@/theme/accents';
import AuditDetailDialog from '@/components/activity-logs/AuditDetailDialog';
import {
  ACTION_META,
  ActionIcon,
  ActorAvatar,
  RESULT_META,
  ResultChip,
  SOURCE_LABELS,
  actionMeta,
  actorTypeLabel,
  formatDateTime,
  relativeTime,
} from '@/components/activity-logs/auditLogParts';
import RetryButton from '@/components/common/RetryButton';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { dataGridSx } from '@/theme/dataGrid';
import { softCard } from '@/theme/surfaces';
import { userTypeColor } from '@/theme/userTypeColors';
import { scaleColumns, useUiScale } from '@/hooks/useFontScale';

const EMPTY_SUMMARY: AuditLogSummary = { total: 0, success: 0, warning: 0, failed: 0 };

function messageOf(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'โหลดบันทึกการใช้งานไม่สำเร็จ';
}

/** บรรทัดในเซลล์ตาราง: กัน line-height ของ DataGrid (= ความสูงแถว) ทำให้ข้อความเหลื่อม */
const cellLine = { display: 'block', lineHeight: 1.4 } as const;

/** แถวของตาราง: ชี้ที่แถวแล้วแสดงสรุปเหตุการณ์ตามตำแหน่งเมาส์ */
function SummaryRow(props: GridRowProps) {
  const summary = (props.row as AuditLogDto | undefined)?.summary;
  return (
    <Tooltip
      title={summary ? <span data-testid="audit-log-row-summary">{summary}</span> : ''}
      followCursor
      describeChild
      disableInteractive
      enterDelay={250}
      enterNextDelay={250}
      slotProps={{ tooltip: { sx: { maxWidth: 420, px: 1.5, py: 1, typography: 'body2', lineHeight: 1.6, overflowWrap: 'anywhere' } } }}
    >
      <GridRow {...props} />
    </Tooltip>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function AuditLogPage() {
  const userType = useAppSelector((state) => state.auth.user?.userType?.code?.toUpperCase());
  const canViewAll = userType === 'ADMIN' || userType === 'SYSTEM_MANAGER';
  const uiScale = useUiScale();
  const [rows, setRows] = React.useState<AuditLogDto[]>([]);
  const [summary, setSummary] = React.useState<AuditLogSummary>(EMPTY_SUMMARY);
  const [catalog, setCatalog] = React.useState<AuditCatalogDto>({ modules: {}, events: [] });
  const [loading, setLoading] = React.useState(true);
  // โหลดครั้งแรกแสดง PageSkeleton ครั้งต่อไปใช้ loading ของตาราง
  const [loaded, setLoaded] = React.useState(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [moduleCode, setModuleCode] = React.useState('all');
  const [actionType, setActionType] = React.useState('all');
  const [result, setResult] = React.useState<'all' | AuditResult>('all');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ from: '', to: '' });
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  // เรียงที่ server ตามหัวคอลัมน์ที่กด
  const [sortModel, setSortModel] = React.useState<GridSortModel>([]);
  const [selected, setSelected] = React.useState<AuditLogDto | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  React.useEffect(() => {
    let current = true;
    void auditLogService.catalog()
      .then((value) => { if (current) setCatalog(value); })
      .catch(() => { /* The list remains usable if the catalog is unavailable. */ });
    return () => { current = false; };
  }, []);

  React.useEffect(() => {
    let current = true;
    void Promise.resolve()
      .then(() => {
        if (!current) return null;
        setLoading(true);
        setLoadError(null);
        return auditLogService.list({
          page: pagination.page,
          page_size: pagination.pageSize,
          sort_field: sortModel[0]?.field,
          sort_dir: sortModel[0]?.sort ?? undefined,
          search: debouncedSearch || undefined,
          module_code: moduleCode === 'all' ? undefined : moduleCode,
          action_type: actionType === 'all' ? undefined : actionType,
          result: result === 'all' ? undefined : result,
          from: dateRange.from ? `${dateRange.from}T00:00:00+07:00` : undefined,
          to: dateRange.to ? `${dateRange.to}T23:59:59+07:00` : undefined,
        });
      })
      .then((value) => {
        if (!current || !value) return;
        setRows(value.items);
        setSummary(value.summary);
      })
      .catch((error: unknown) => { if (current) setLoadError(messageOf(error)); })
      .finally(() => { if (current) { setLoading(false); setLoaded(true); } });
    return () => { current = false; };
  }, [actionType, dateRange.from, dateRange.to, debouncedSearch, moduleCode, pagination, result, sortModel]);

  const auditEmptySlots = loadError && !rows.length
            ? gridEmptySlots('โหลดบันทึกกิจกรรมไม่สำเร็จ', 'กรุณาลองใหม่อีกครั้ง', ErrorOutlineRoundedIcon, 'audit-log-table', { color: ACCENT.red, testId: 'audit-log-table-load-error', actions: <RetryButton onClick={() => setPagination((current) => ({ ...current }))} /> })
            : gridEmptySlots('ไม่พบบันทึกกิจกรรม', 'ยังไม่มีกิจกรรมในช่วงหรือตัวกรองที่เลือก', undefined, 'audit-log-table');

  const resetPage = React.useCallback(() => {
    setPagination((current) => ({ ...current, page: 0 }));
  }, []);

  const resetFilters = React.useCallback(() => {
    setSearch('');
    setModuleCode('all');
    setActionType('all');
    setResult('all');
    setDateRange({ from: '', to: '' });
    resetPage();
  }, [resetPage]);

  /** กด KPI เพื่อกรองตามผลลัพธ์ กดซ้ำเพื่อยกเลิก */
  const toggleResult = React.useCallback((value: 'all' | AuditResult) => {
    setResult((current) => (current === value ? 'all' : value));
    resetPage();
  }, [resetPage]);

  const openDetails = React.useCallback(async (row: AuditLogDto) => {
    setSelected(row);
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    try {
      setSelected(await auditLogService.get(row.id));
    } catch (error) {
      setDetailError(messageOf(error));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const columns = React.useMemo<GridColDef<AuditLogDto>[]>(() => [
    orderColumn<AuditLogDto>(pagination.page * pagination.pageSize),
    {
      field: 'created_at',
      headerName: 'เวลา',
      width: 170,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Stack sx={{ justifyContent: 'center', height: '100%', minWidth: 0 }}>
          <Typography variant="body2" sx={{ ...cellLine, fontVariantNumeric: 'tabular-nums' }}>
            {formatDateTime(params.row.created_at)}
          </Typography>
          {relativeTime(params.row.created_at) && (
            <Typography variant="caption" color="text.secondary" sx={cellLine}>
              {relativeTime(params.row.created_at)}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      field: 'event_name',
      headerName: 'เหตุการณ์',
      minWidth: 240,
      flex: 1.4,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', height: '100%', minWidth: 0 }}>
          <ActionIcon action={params.row.action_type} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ ...cellLine, fontWeight: 600 }} data-testid="audit-log-row-event">{params.row.event_name}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={cellLine} data-testid="audit-log-row-module">
              {params.row.module_name ?? params.row.module_code}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      field: 'action_type',
      headerName: 'การกระทำ',
      width: 120,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => {
        const meta = actionMeta(params.row.action_type);
        return (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Box><Chip size="sm" variant="plain" color={meta.color} label={meta.label} testId="audit-log-row-action" /></Box>
          </Stack>
        );
      },
    },
    {
      field: 'actor_name',
      headerName: 'ผู้ดำเนินการ',
      minWidth: 220,
      flex: 1,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', height: '100%', minWidth: 0 }}>
          <ActorAvatar log={params.row} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" noWrap sx={{ ...cellLine, fontWeight: 600 }} data-testid="audit-log-row-actor">{params.row.actor_name ?? 'ระบบ'}</Typography>
            <Typography
              variant="caption"
              noWrap
              data-testid="audit-log-row-actor-type"
              sx={{
                ...cellLine,
                fontWeight: 600,
                color: params.row.actor_type === 'SYSTEM' ? ACCENT.slate : userTypeColor(params.row.actor_user?.user_type_code),
              }}
            >
              {actorTypeLabel(params.row)}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      field: 'source_type',
      headerName: 'ช่องทาง',
      width: 110,
      valueGetter: (_, row) => SOURCE_LABELS[row.source_type] ?? row.source_type,
    },
    {
      field: 'result',
      headerName: 'สถานะ',
      width: 120,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Stack sx={{ justifyContent: 'center', height: '100%' }}>
          <Box><ResultChip log={params.row} testId="audit-log-row-result" /></Box>
        </Stack>
      ),
    },
    rowOpenColumn<AuditLogDto>(),
  ], [pagination.page, pagination.pageSize]);

  const filtersActive = Boolean(
    search.trim() || moduleCode !== 'all' || actionType !== 'all' || result !== 'all' || dateRange.from || dateRange.to,
  );

  const kpiSx = (value: AuditResult) => ({
    height: '100%',
    outline: result === value ? `2px solid ${RESULT_META[value].color}` : 'none',
    borderRadius: 2,
  });

  if (!loaded) return <PageSkeleton filter={{ fields: 4 }} variant="list" kpis={4} />;

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="audit-log-header"
        eyebrow="บันทึกกิจกรรม"
        icon={ManageSearchOutlinedIcon}
        title="บันทึกการตรวจสอบ (Audit Log)"
        description={canViewAll ? 'ติดตามกิจกรรมทั้งหมดที่เกิดขึ้นภายในระบบ' : 'ติดตามกิจกรรมที่เกิดจากบัญชีของคุณ'}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            testId="audit-log-total-kpi"
            label="ทั้งหมด"
            value={summary.total.toLocaleString('th-TH')}
            caption="เหตุการณ์ตามตัวกรอง"
            icon={FactCheckOutlinedIcon}
            color={ACCENT.blue}
            onClick={() => toggleResult('all')}
          />
        </Grid>
        {(['SUCCESS', 'WARNING', 'FAILED'] as const).map((key) => {
          const meta = RESULT_META[key];
          const value = key === 'SUCCESS' ? summary.success : key === 'WARNING' ? summary.warning ?? 0 : summary.failed;
          return (
            <Grid key={key} size={{ xs: 12, sm: 6, lg: 3 }}>
              <Box sx={kpiSx(key)}>
                <KpiCard
                  testId={`audit-log-${key.toLowerCase()}-kpi`}
                  label={meta.label}
                  value={value.toLocaleString('th-TH')}
                  caption={meta.hint}
                  icon={meta.icon}
                  color={meta.color}
                  onClick={() => toggleResult(key)}
                />
              </Box>
            </Grid>
          );
        })}
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
        <FilterBar
          testId="audit-log"
          disableCard
          search={{
            value: search,
            onChange: (value) => { setSearch(value); resetPage(); },
            placeholder: 'ค้นหาเหตุการณ์ รายละเอียด หรือผู้ดำเนินการ…',
            minWidth: 300,
          }}
          filters={[
            {
              key: 'module',
              label: 'โมดูล',
              value: moduleCode,
              onChange: (value) => { setModuleCode(value); resetPage(); },
              minWidth: 170,
              options: [
                { value: 'all', label: 'ทุกโมดูล' },
                ...Object.entries(catalog.modules).map(([value, label]) => ({ value, label })),
              ],
            },
            {
              key: 'action',
              label: 'การกระทำ',
              value: actionType,
              onChange: (value) => { setActionType(value); resetPage(); },
              minWidth: 140,
              options: [
                { value: 'all', label: 'ทุกการกระทำ' },
                ...Object.entries(ACTION_META).map(([value, meta]) => ({ value, label: meta.label })),
              ],
            },
            {
              key: 'result',
              label: 'สถานะ',
              value: result,
              onChange: (value) => { setResult(value as 'all' | AuditResult); resetPage(); },
              minWidth: 130,
              options: [
                { value: 'all', label: 'ทุกสถานะ' },
                ...(['SUCCESS', 'WARNING', 'FAILED'] as const).map((value) => ({ value, label: RESULT_META[value].label })),
              ],
            },
            {
              key: 'date',
              type: 'daterange',
              label: 'ช่วงวันที่',
              value: dateRange,
              onChange: (value) => { setDateRange(value); resetPage(); },
              minWidth: 210,
            },
          ]}
          onReset={resetFilters}
          active={filtersActive}
        />
      </Card>

      {loadError && <ToastMessage message={loadError} testId="audit-log-error" />}

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        {!loading && !rows.length ? (() => {
          // empty / failed load: EmptyState only, no column header or pagination (same as DataTable)
          const NoRows = auditEmptySlots.noRowsOverlay;
          return <Box data-testid="audit-log-table" sx={{ minHeight: GRID_EMPTY_HEIGHT, display: 'flex', width: '100%' }}><NoRows /></Box>;
        })() : (
        <DataGrid<AuditLogDto>
          slotProps={{ root: { 'data-testid': 'audit-log-table' } as Record<`data-${string}`, string>, row: { 'data-testid': 'audit-log-table-row' } as Record<`data-${string}`, string> }}
          rows={rows}
          columns={scaleColumns(columns, uiScale)}
          getRowId={(row) => row.id}
          loading={loading}
          rowCount={summary.total}
          paginationMode="server"
          paginationModel={pagination}
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={(model) => { setSortModel(model); resetPage(); }}
          onPaginationModelChange={setPagination}
          pageSizeOptions={[10, 25, 50]}
          disableRowSelectionOnClick
          onRowClick={(params) => void openDetails(params.row)}
          columnHeaderHeight={Math.round(58 * uiScale)}
          rowHeight={Math.round(64 * uiScale)}
          slots={{ ...auditEmptySlots, row: SummaryRow }}
          sx={[dataGridSx, rowOpenSx, { '--DataGrid-overlayHeight': `${GRID_EMPTY_HEIGHT}px` }] as never}
        />
        )}
      </Card>

      <AuditDetailDialog
        open={detailOpen}
        log={selected}
        loading={detailLoading}
        error={detailError}
        onClose={() => setDetailOpen(false)}
      />
    </Stack>
  );
}
