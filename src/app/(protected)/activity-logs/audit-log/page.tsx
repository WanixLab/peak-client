'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Card,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
} from '@mui/x-data-grid';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import CloseIcon from '@mui/icons-material/Close';
import ErrorOutlineIcon from '@mui/icons-material/CancelOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import KpiCard from '@/components/common/KpiCard';
import FilterBar, { type DateRangeValue } from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ApiError } from '@/services/apiClient';
import * as auditLogService from '@/services/auditLogService';
import type {
  AuditCatalogDto,
  AuditLogDetailDto,
  AuditLogDto,
  AuditLogSummary,
} from '@/models';
import { useAppSelector } from '@/redux/hooks';
import { ACCENT } from '@/theme/accents';
import { dataGridSx } from '@/theme/dataGrid';
import { softCard } from '@/theme/surfaces';

const EMPTY_SUMMARY: AuditLogSummary = {
  total: 0,
  success: 0,
  failed: 0,
  module_count: 0,
};

const ACTION_META: Record<string, { label: string; color: string }> = {
  CREATE: { label: 'สร้าง', color: ACCENT.green },
  UPDATE: { label: 'แก้ไข', color: ACCENT.cyan },
  DELETE: { label: 'ลบ', color: ACCENT.red },
  RESTORE: { label: 'กู้คืน', color: ACCENT.amber },
  READ: { label: 'ดูข้อมูล', color: ACCENT.blue },
  LOGIN: { label: 'เข้าสู่ระบบ', color: ACCENT.green },
  LOGOUT: { label: 'ออกจากระบบ', color: ACCENT.slate },
};

const SOURCE_LABELS: Record<string, string> = {
  WEB: 'เว็บไซต์',
  API: 'API',
  SYSTEM: 'ระบบภายใน',
};

function messageOf(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'โหลดบันทึกการใช้งานไม่สำเร็จ';
}

function formatDateTime(value: string): string {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  if (match) return `${match[1]} ${match[2]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

function ActionChip({ action }: { action: string }) {
  const meta = ACTION_META[action] ?? { label: action, color: ACCENT.slate };
  return <Chip size="sm" variant="plain" color={meta.color} label={meta.label} />;
}

function DetailLine({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Grid container spacing={1} sx={{ py: 0.5 }}>
      <Grid size={{ xs: 12, sm: 4 }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
      </Grid>
      <Grid size={{ xs: 12, sm: 8 }}>
        <Typography component="div" variant="body2" sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
          {children}
        </Typography>
      </Grid>
    </Grid>
  );
}

function ChangeRow({ change }: { change: AuditLogDetailDto }) {
  return (
    <Box
      sx={(theme) => ({
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(130px, .65fr) 1fr auto 1fr' },
        gap: 1.25,
        alignItems: 'center',
        p: 1.5,
        borderRadius: 1.5,
        bgcolor: alpha(theme.palette.primary.main, 0.035),
      })}
    >
      <Typography variant="body2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
        {change.field_name}
      </Typography>
      <Typography variant="body2" color="error.main" sx={{ overflowWrap: 'anywhere' }}>
        {change.old_value ?? '—'}
      </Typography>
      <Typography color="text.disabled" sx={{ display: { xs: 'none', md: 'block' } }}>→</Typography>
      <Typography variant="body2" color="success.main" sx={{ overflowWrap: 'anywhere' }}>
        {change.new_value ?? '—'}
      </Typography>
    </Box>
  );
}

function AuditDetailDialog({
  open,
  log,
  loading,
  error,
  onClose,
}: {
  open: boolean;
  log: AuditLogDto | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle component="div" sx={{ pr: 7, pb: 1.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>รายละเอียดบันทึกการตรวจสอบ</Typography>
        {log && (
          <Typography variant="body2" color="text.secondary">
            {log.event_name} · {formatDateTime(log.created_at)}
          </Typography>
        )}
        <IconButton aria-label="ปิด" onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        {loading && (
          <Stack spacing={1.25}>
            {Array.from({ length: 7 }, (_, index) => <Skeleton key={index} height={32} />)}
          </Stack>
        )}
        {!loading && error && <Alert severity="error">{error}</Alert>}
        {!loading && !error && log && (
          <Stack spacing={2.5}>
            <Box>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mb: 1.5 }}>
                <ActionChip action={log.action_type} />
                <Chip size="sm" variant="plain" color={ACCENT.violet} label={log.module_name ?? log.module_code} />
                <Chip
                  size="sm"
                  variant="plain"
                  color={log.status ? ACCENT.green : ACCENT.red}
                  label={log.status ? 'สำเร็จ' : 'ล้มเหลว'}
                />
              </Stack>
              {log.description && (
                <Typography
                  variant="body2"
                  sx={(theme) => ({
                    p: 1.5,
                    borderRadius: 1.5,
                    bgcolor: alpha(theme.palette.primary.main, 0.05),
                    overflowWrap: 'anywhere',
                  })}
                >
                  {log.description}
                </Typography>
              )}
            </Box>

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.75 }}>ข้อมูลเหตุการณ์</Typography>
              <DetailLine label="เวลาที่เกิดเหตุการณ์">{formatDateTime(log.created_at)}</DetailLine>
              <DetailLine label="ชื่อเหตุการณ์">{log.event_name}</DetailLine>
              <DetailLine label="รหัสเหตุการณ์">{log.event_code}</DetailLine>
              <DetailLine label="รายการที่เกี่ยวข้อง">
                {log.entity_type ?? '—'}{log.entity_id ? ` · ${log.entity_id}` : ''}
              </DetailLine>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 0.75 }}>ผู้ดำเนินการและที่มา</Typography>
              <DetailLine label="ผู้ดำเนินการ">{log.actor_name ?? 'ระบบ'}</DetailLine>
              <DetailLine label="รหัสผู้ดำเนินการ">{log.actor_id ?? '—'}</DetailLine>
              <DetailLine label="ประเภทผู้ดำเนินการ">{log.actor_type}</DetailLine>
              <DetailLine label="ช่องทาง">{SOURCE_LABELS[log.source_type] ?? log.source_type}</DetailLine>
              <DetailLine label="Audit Log ID">{log.id}</DetailLine>
            </Box>

            <Divider />

            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                การเปลี่ยนแปลงข้อมูล ({log.details?.length ?? 0} รายการ)
              </Typography>
              {log.details?.length ? (
                <Stack spacing={1}>
                  {log.details.map((change) => <ChangeRow key={change.id} change={change} />)}
                </Stack>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  เหตุการณ์นี้ไม่มีรายละเอียดการเปลี่ยนแปลงระดับฟิลด์
                </Typography>
              )}
            </Box>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AuditLogPage() {
  const userType = useAppSelector((state) => state.auth.user?.userType?.code?.toUpperCase());
  const canViewAll = userType === 'ADMIN' || userType === 'SYSTEM_MANAGER';
  const [rows, setRows] = React.useState<AuditLogDto[]>([]);
  const [summary, setSummary] = React.useState<AuditLogSummary>(EMPTY_SUMMARY);
  const [catalog, setCatalog] = React.useState<AuditCatalogDto>({ modules: {}, events: [] });
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [moduleCode, setModuleCode] = React.useState('all');
  const [actionType, setActionType] = React.useState('all');
  const [status, setStatus] = React.useState('all');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ from: '', to: '' });
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const [selected, setSelected] = React.useState<AuditLogDto | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  React.useEffect(() => {
    let current = true;
    void auditLogService.catalog()
      .then((result) => { if (current) setCatalog(result); })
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
          search: debouncedSearch || undefined,
          module_code: moduleCode === 'all' ? undefined : moduleCode,
          action_type: actionType === 'all' ? undefined : actionType,
          status: status === 'all' ? undefined : status === 'success',
          from: dateRange.from ? `${dateRange.from}T00:00:00+07:00` : undefined,
          to: dateRange.to ? `${dateRange.to}T23:59:59+07:00` : undefined,
        });
      })
      .then((result) => {
        if (!current || !result) return;
        setRows(result.items);
        setSummary(result.summary);
      })
      .catch((error: unknown) => { if (current) setLoadError(messageOf(error)); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [actionType, dateRange.from, dateRange.to, debouncedSearch, moduleCode, pagination, reloadKey, status]);

  const resetPage = React.useCallback(() => {
    setPagination((current) => ({ ...current, page: 0 }));
  }, []);

  const resetFilters = React.useCallback(() => {
    setSearch('');
    setModuleCode('all');
    setActionType('all');
    setStatus('all');
    setDateRange({ from: '', to: '' });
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
    {
      field: 'sequence',
      headerName: 'ลำดับ',
      width: 76,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          {pagination.page * pagination.pageSize
            + params.api.getRowIndexRelativeToVisibleRows(params.id)
            + 1}
        </Box>
      ),
    },
    {
      field: 'created_at',
      headerName: 'เวลา',
      minWidth: 170,
      flex: 0.85,
      sortable: false,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatDateTime(params.row.created_at)}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'event_name',
      headerName: 'เหตุการณ์',
      minWidth: 250,
      flex: 1.4,
      sortable: false,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, height: '100%', overflow: 'hidden' }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.35 }}>{params.row.event_name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>
            {params.row.module_name ?? params.row.module_code}
            {params.row.entity_id ? ` · ${params.row.entity_id}` : ''}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'action_type',
      headerName: 'การกระทำ',
      width: 110,
      sortable: false,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <ActionChip action={params.row.action_type} />
        </Box>
      ),
    },
    {
      field: 'actor_name',
      headerName: 'ผู้ดำเนินการ',
      minWidth: 180,
      flex: 1,
      sortable: false,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, height: '100%', overflow: 'hidden' }}>
          <Typography variant="body2" noWrap sx={{ lineHeight: 1.35 }}>{params.row.actor_name ?? 'ระบบ'}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>
            {params.row.actor_type === 'SYSTEM' ? 'ระบบ' : params.row.actor_id ?? '—'}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'source_type',
      headerName: 'ช่องทาง',
      width: 120,
      sortable: false,
      valueGetter: (_, row) => SOURCE_LABELS[row.source_type] ?? row.source_type,
    },
    {
      field: 'status',
      headerName: 'สถานะ',
      width: 105,
      sortable: false,
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <Chip
            size="sm"
            variant="plain"
            color={params.row.status ? ACCENT.green : ACCENT.red}
            label={params.row.status ? 'สำเร็จ' : 'ล้มเหลว'}
          />
        </Box>
      ),
    },
    {
      field: 'details',
      headerName: 'รายละเอียด',
      width: 92,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params: GridRenderCellParams<AuditLogDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <IconButton
            aria-label={`ดูรายละเอียด ${params.row.event_name}`}
            size="small"
            onClick={() => void openDetails(params.row)}
            sx={(theme) => ({
              color: 'text.secondary',
              '&:hover': { color: 'primary.main', bgcolor: alpha(theme.palette.primary.main, 0.08) },
            })}
          >
            <VisibilityOutlinedIcon fontSize="small" />
          </IconButton>
        </Box>
      ),
    },
  ], [openDetails, pagination.page, pagination.pageSize]);

  const filtersActive = Boolean(
    search.trim()
      || moduleCode !== 'all'
      || actionType !== 'all'
      || status !== 'all'
      || dateRange.from
      || dateRange.to,
  );

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay
        open={loading}
        title="กำลังโหลดบันทึกการตรวจสอบ"
        description="ระบบกำลังดึงข้อมูลเหตุการณ์ สถานะ และสรุปการใช้งาน"
      />
      <PageHeader
        title="บันทึกการตรวจสอบ (Audit Log)"
        description={canViewAll
          ? 'ติดตามกิจกรรมทั้งหมดที่เกิดขึ้นภายในระบบ'
          : 'ติดตามกิจกรรมที่เกิดจากบัญชีของคุณ'}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard variant="compact" label="ทั้งหมด" value={summary.total} icon={FactCheckOutlinedIcon} color={ACCENT.blue} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard variant="compact" label="สำเร็จ" value={summary.success} icon={CheckCircleOutlineIcon} color={ACCENT.green} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard variant="compact" label="ล้มเหลว" value={summary.failed} icon={ErrorOutlineIcon} color={ACCENT.red} />
        </Grid>
        <Grid size={{ xs: 6, lg: 3 }}>
          <KpiCard variant="compact" label="โมดูลที่เกี่ยวข้อง" value={summary.module_count} icon={Inventory2OutlinedIcon} color={ACCENT.violet} />
        </Grid>
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', lg: 'row' }}
            spacing={1.5}
            sx={{ justifyContent: 'space-between', alignItems: { lg: 'center' } }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <AssignmentTurnedInOutlinedIcon color="primary" />
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>รายการเหตุการณ์</Typography>
                <Typography variant="caption" color="text.secondary">
                  พบ {summary.total.toLocaleString('th-TH')} รายการตามตัวกรอง
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
              {!canViewAll && <Chip size="sm" variant="plain" color={ACCENT.blue} label="แสดงเฉพาะบันทึกของคุณ" />}
              <Button
                size="sm"
                variant="soft"
                startIcon={RefreshOutlinedIcon}
                loading={loading}
                onClick={() => setReloadKey((current) => current + 1)}
              >
                รีเฟรชข้อมูล
              </Button>
            </Stack>
          </Stack>

          <FilterBar
            disableCard
            align="right"
            search={{
              value: search,
              onChange: (value) => { setSearch(value); resetPage(); },
              placeholder: 'ค้นหาเหตุการณ์ รายละเอียด หรือผู้ดำเนินการ…',
              minWidth: 330,
            }}
            filters={[
              {
                key: 'module',
                label: 'โมดูล',
                value: moduleCode,
                onChange: (value) => { setModuleCode(value); resetPage(); },
                minWidth: 180,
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
                minWidth: 150,
                options: [
                  { value: 'all', label: 'ทุกการกระทำ' },
                  ...Object.entries(ACTION_META).map(([value, meta]) => ({ value, label: meta.label })),
                ],
              },
              {
                key: 'status',
                label: 'สถานะ',
                value: status,
                onChange: (value) => { setStatus(value); resetPage(); },
                minWidth: 140,
                options: [
                  { value: 'all', label: 'ทุกสถานะ' },
                  { value: 'success', label: 'สำเร็จ' },
                  { value: 'failed', label: 'ล้มเหลว' },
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

          {loadError && <Alert severity="error">{loadError}</Alert>}

          <Box sx={{ position: 'relative' }}>
            <DataGrid<AuditLogDto>
              rows={rows}
              columns={columns}
              getRowId={(row) => row.id}
              loading={loading}
              rowCount={summary.total}
              paginationMode="server"
              paginationModel={pagination}
              onPaginationModelChange={setPagination}
              pageSizeOptions={[10, 25, 50]}
              disableRowSelectionOnClick
              columnHeaderHeight={58}
              rowHeight={64}
              sx={dataGridSx}
            />
          </Box>
        </Stack>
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
