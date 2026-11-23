'use client';

import * as React from 'react';
import {
  Alert,
  Avatar,
  Box,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import {
  DataGrid,
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
  type GridSortModel,
} from '@mui/x-data-grid';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ErrorOutlineIcon from '@mui/icons-material/CancelOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import KpiCard from '@/components/common/KpiCard';
import FilterBar, { type DateRangeValue } from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { orderColumn } from '@/components/common/DataTable';
import { ApiError } from '@/services/apiClient';
import * as auditLogService from '@/services/auditLogService';
import type {
  AuditCatalogDto,
  AuditLogDetailDto,
  AuditLogDto,
  AuditLogSummary,
  AuditResult,
} from '@/models';
import { useAppSelector } from '@/redux/hooks';
import { ACCENT } from '@/theme/accents';
import { dataGridSx } from '@/theme/dataGrid';
import { softCard } from '@/theme/surfaces';
import { userTypeColor } from '@/theme/userTypeColors';
import { CATEGORY_COLORS } from '@/config';

const EMPTY_SUMMARY: AuditLogSummary = { total: 0, success: 0, warning: 0, failed: 0 };

type ActionMeta = { label: string; color: string; icon: SvgIconComponent };

const ACTION_META: Record<string, ActionMeta> = {
  CREATE: { label: 'สร้าง', color: ACCENT.green, icon: AddCircleOutlineIcon },
  UPDATE: { label: 'แก้ไข', color: ACCENT.blue, icon: EditOutlinedIcon },
  DELETE: { label: 'ลบ', color: ACCENT.red, icon: DeleteOutlineIcon },
  RESTORE: { label: 'กู้คืน', color: ACCENT.amber, icon: RestoreOutlinedIcon },
  READ: { label: 'ดูข้อมูล', color: ACCENT.cyan, icon: VisibilityOutlinedIcon },
  EXPORT: { label: 'ส่งออก', color: ACCENT.indigo, icon: FileDownloadOutlinedIcon },
  LOGIN: { label: 'เข้าสู่ระบบ', color: ACCENT.teal, icon: LoginOutlinedIcon },
  LOGOUT: { label: 'ออกจากระบบ', color: ACCENT.slate, icon: LogoutOutlinedIcon },
};

const actionMeta = (action: string): ActionMeta =>
  ACTION_META[action] ?? { label: action, color: ACCENT.slate, icon: HistoryOutlinedIcon };

/**
 * ผลลัพธ์ 3 ระดับ
 * - เตือน = ระบบปฏิเสธเพราะข้อมูลหรือสิทธิ์ของผู้ใช้ (เช่น กรอกไม่ครบ ข้อมูลซ้ำ รหัสผ่านผิด)
 * - ล้มเหลว = ระบบขัดข้องเอง
 */
const RESULT_META: Record<AuditResult, { label: string; hint: string; color: string; icon: SvgIconComponent }> = {
  SUCCESS: { label: 'สำเร็จ', hint: 'ดำเนินการเรียบร้อย', color: ACCENT.green, icon: CheckCircleOutlineIcon },
  WARNING: {
    label: 'เตือน',
    hint: 'ถูกปฏิเสธจากข้อมูลหรือสิทธิ์ของผู้ใช้',
    color: ACCENT.amber,
    icon: ReportProblemOutlinedIcon,
  },
  FAILED: { label: 'ล้มเหลว', hint: 'ระบบขัดข้อง ควรตรวจสอบ', color: ACCENT.red, icon: ErrorOutlineIcon },
};

const resultOf = (log: AuditLogDto): AuditResult => log.result ?? (log.status ? 'SUCCESS' : 'FAILED');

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
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).format(date);
}

function relativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const diff = Math.round((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return 'เมื่อสักครู่';
  if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ชั่วโมงที่แล้ว`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} วันที่แล้ว`;
  return '';
}

function initials(name: string): string {
  return name.split(/\s+/).map((part) => part[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
}

/** บรรทัดในเซลล์ตาราง: กัน line-height ของ DataGrid (= ความสูงแถว) ทำให้ข้อความเหลื่อม */
const cellLine = { display: 'block', lineHeight: 1.4 } as const;

function ResultChip({ log, testId }: { log: AuditLogDto; testId?: string }) {
  const meta = RESULT_META[resultOf(log)];
  return <Chip size="sm" variant="plain" color={meta.color} icon={meta.icon} label={meta.label} testId={testId} />;
}

function ActionIcon({ action, size = 36 }: { action: string; size?: number }) {
  const meta = actionMeta(action);
  const Icon = meta.icon;
  return (
    <Box
      sx={{
        width: size, height: size, flexShrink: 0, borderRadius: 1.25,
        display: 'grid', placeItems: 'center',
        color: meta.color, bgcolor: alpha(meta.color, 0.1),
      }}
    >
      <Icon sx={{ fontSize: size * 0.55 }} />
    </Box>
  );
}

/** ผู้ดำเนินการ: รูป/ตัวอักษรย่อ สีตามประเภทผู้ใช้ (เหมือนหน้าจัดการผู้ใช้) */
function ActorAvatar({ log, size = 36 }: { log: AuditLogDto; size?: number }) {
  if (log.actor_type === 'SYSTEM' || !log.actor_name) {
    return (
      <Avatar sx={{ width: size, height: size, bgcolor: alpha(ACCENT.slate, 0.12), color: ACCENT.slate }}>
        <SmartToyOutlinedIcon sx={{ fontSize: size * 0.55 }} />
      </Avatar>
    );
  }
  const color = userTypeColor(log.actor_user?.user_type_code);
  const url = log.actor_user?.profile_url;
  return (
    <Avatar
      src={url ?? undefined}
      alt={log.actor_name}
      sx={{
        width: size, height: size, flexShrink: 0,
        fontSize: size * 0.34, fontWeight: 700, letterSpacing: 0.4,
        ...(url
          ? { bgcolor: 'action.hover', border: '2px solid', borderColor: 'background.paper' }
          : { color, background: alpha(color, 0.12), border: `1px solid ${alpha(color, 0.24)}` }),
      }}
    >
      {initials(log.actor_name)}
    </Avatar>
  );
}

function actorTypeLabel(log: AuditLogDto): string {
  if (log.actor_type === 'SYSTEM') return 'ระบบอัตโนมัติ';
  return log.actor_user?.user_type_name ?? 'ผู้ใช้งาน';
}

// ─── Detail dialog ──────────────────────────────────────────────────────────

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <Box>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline', mb: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{title}</Typography>
        {count != null && <Typography variant="caption" color="text.secondary">{count}</Typography>}
      </Stack>
      {children}
    </Box>
  );
}

const panelSx = { border: '1px solid', borderColor: 'divider', borderRadius: 1.25 } as const;

function InfoRow({ label, children, last }: { label: string; children: React.ReactNode; last?: boolean }) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ px: 1.75, py: 1.25, alignItems: 'center', borderBottom: last ? 'none' : '1px solid', borderColor: 'divider' }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ width: 130, flexShrink: 0 }}>{label}</Typography>
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{children}</Box>
    </Stack>
  );
}

function ValueText({ value, tone }: { value: string | null; tone: 'old' | 'new' }) {
  const empty = value == null || value === '';
  const color = tone === 'old' ? ACCENT.red : ACCENT.green;
  return (
    <Typography
      variant="body2"
      sx={{
        px: 0.75,
        py: 0.25,
        borderRadius: 0.75,
        overflowWrap: 'anywhere',
        whiteSpace: 'pre-wrap',
        color: empty ? 'text.disabled' : color,
        bgcolor: empty ? 'transparent' : alpha(color, 0.08),
        fontWeight: tone === 'new' ? 600 : 400,
        fontStyle: empty ? 'italic' : 'normal',
      }}
    >
      {empty ? 'ว่าง' : value}
    </Typography>
  );
}

/** ค่าเดิม → ค่าใหม่ ทุก field (เหตุการณ์แก้ไขแสดงค่าเดิมเสมอ แม้เดิมจะว่าง) */
function ChangeList({ changes, showOld }: { changes: AuditLogDetailDto[]; showOld: boolean }) {
  return (
    <Box sx={panelSx}>
      {changes.map((change, index) => {
        const withOld = showOld || (change.old_value != null && change.old_value !== '');
        return (
          <Box key={change.id} sx={{ px: 1.75, py: 1.25, borderTop: index ? '1px solid' : 'none', borderColor: 'divider' }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {change.field_name}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
              {withOld && (
                <>
                  <ValueText value={change.old_value} tone="old" />
                  <Typography variant="body2" color="text.disabled">→</Typography>
                </>
              )}
              <ValueText value={change.new_value} tone="new" />
            </Stack>
          </Box>
        );
      })}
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
  const action = log ? actionMeta(log.action_type) : null;
  const result = log ? RESULT_META[resultOf(log)] : null;
  const changes = log?.details ?? [];
  const accent = result && log && resultOf(log) !== 'SUCCESS' ? result.color : action?.color ?? ACCENT.blue;
  const rel = log ? relativeTime(log.created_at) : '';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      data-testid="audit-log-detail-dialog"
      fullWidth
      maxWidth="sm"
      scroll="paper"
      slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}
    >
      <Box sx={{ height: 4, bgcolor: accent }} />
      <DialogTitle sx={{ pb: 1.5, pr: 6 }}>
        {log ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <ActionIcon action={log.action_type} size={44} />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3, overflowWrap: 'anywhere' }} data-testid="audit-log-detail-event">{log.event_name}</Typography>
              <Typography variant="body2" color="text.secondary" data-testid="audit-log-detail-module">
                {log.module_name ?? log.module_code}
              </Typography>
              <Stack direction="row" sx={{ mt: 1, gap: 0.5, flexWrap: 'wrap' }}>
                <ResultChip log={log} testId="audit-log-detail-result" />
                <Chip size="sm" variant="plain" color={action!.color} label={action!.label} testId="audit-log-detail-action" />
              </Stack>
            </Box>
          </Stack>
        ) : (
          <Typography variant="h6" sx={{ fontWeight: 700 }}>รายละเอียดบันทึก</Typography>
        )}
        <IconButton aria-label="ปิด" onClick={onClose} size="small" sx={{ position: 'absolute', top: 16, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {loading && (
          <Stack spacing={1.25}>
            {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} variant="rounded" height={40} />)}
          </Stack>
        )}
        {!loading && error && <Alert severity="error">{error}</Alert>}
        {!loading && !error && log && result && (
          <Stack spacing={2.5}>
            {resultOf(log) !== 'SUCCESS' && (
              <Alert
                severity={resultOf(log) === 'WARNING' ? 'warning' : 'error'}
                variant="outlined"
                sx={{ borderRadius: 1.25 }}
              >
                <Typography variant="body2" sx={{ fontWeight: 600 }}>{result.hint}</Typography>
                {log.description && (
                  <Typography variant="body2" sx={{ mt: 0.25, overflowWrap: 'anywhere' }} data-testid="audit-log-detail-description">{log.description}</Typography>
                )}
              </Alert>
            )}
            {resultOf(log) === 'SUCCESS' && log.description && (
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, overflowWrap: 'anywhere' }} data-testid="audit-log-detail-description">
                {log.description}
              </Typography>
            )}

            <Section title="ผู้ดำเนินการ">
              <Stack direction="row" spacing={1.5} sx={[panelSx, { p: 1.75, alignItems: 'center' }]}>
                <ActorAvatar log={log} size={40} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap data-testid="audit-log-detail-actor">{log.actor_name ?? 'ระบบ'}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                    {log.actor_user?.email ?? (log.actor_type === 'SYSTEM' ? 'งานอัตโนมัติของระบบ' : '—')}
                  </Typography>
                </Box>
                <Chip
                  size="sm"
                  variant="plain"
                  color={log.actor_type === 'SYSTEM' ? CATEGORY_COLORS.userType.SYSTEM : userTypeColor(log.actor_user?.user_type_code)}
                  label={actorTypeLabel(log)}
                  testId="audit-log-detail-actor-type"
                />
              </Stack>
            </Section>

            <Section title="ข้อมูลเหตุการณ์">
              <Box sx={panelSx}>
                <InfoRow label="เวลา">
                  <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {formatDateTime(log.created_at)}
                    {rel && <Typography component="span" variant="body2" color="text.secondary">{` (${rel})`}</Typography>}
                  </Typography>
                </InfoRow>
                <InfoRow label="ช่องทาง">
                  <Typography variant="body2">{SOURCE_LABELS[log.source_type] ?? log.source_type}</Typography>
                </InfoRow>
                <InfoRow label="รายการที่เกี่ยวข้อง">
                  <Typography variant="body2">{log.entity_type ?? '—'}</Typography>
                  {log.entity_id && (
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }} data-testid="audit-log-detail-entity-id">{log.entity_id}</Typography>
                  )}
                </InfoRow>
                <InfoRow label="รหัสเหตุการณ์" last>
                  <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: 13 }} data-testid="audit-log-detail-event-code">{log.event_code}</Typography>
                </InfoRow>
              </Box>
            </Section>

            {changes.length > 0 && (
              <Section title="ข้อมูลที่เปลี่ยนแปลง" count={changes.length}>
                <ChangeList changes={changes} showOld={log.action_type === 'UPDATE' && changes.some((c) => c.old_value != null)} />
              </Section>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Typography variant="caption" color="text.disabled" sx={{ flex: 1, fontFamily: 'monospace' }}>
          {log ? `#${log.id}` : ''}
        </Typography>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} data-testid="audit-log-detail-close-button">ปิด</Button>
      </DialogActions>
    </Dialog>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function AuditLogPage() {
  const userType = useAppSelector((state) => state.auth.user?.userType?.code?.toUpperCase());
  const canViewAll = userType === 'ADMIN' || userType === 'SYSTEM_MANAGER';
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
        <Tooltip title={RESULT_META[resultOf(params.row)].hint} placement="top">
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Box><ResultChip log={params.row} testId="audit-log-row-result" /></Box>
          </Stack>
        </Tooltip>
      ),
    },
    {
      field: 'open',
      headerName: '',
      width: 56,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: 'center',
      renderCell: () => (
        <Stack sx={{ justifyContent: 'center', alignItems: 'center', height: '100%', color: 'text.disabled' }}>
          <ChevronRightIcon fontSize="small" />
        </Stack>
      ),
    },
  ], [pagination.page, pagination.pageSize]);

  const filtersActive = Boolean(
    search.trim() || moduleCode !== 'all' || actionType !== 'all' || result !== 'all' || dateRange.from || dateRange.to,
  );

  const kpiSx = (value: AuditResult) => ({
    height: '100%',
    outline: result === value ? `2px solid ${RESULT_META[value].color}` : 'none',
    borderRadius: 2,
  });

  if (!loaded) return <PageSkeleton variant="list" />;

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="audit-log-header"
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
          align="right"
          leading={(
            <Stack spacing={0.25}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Typography variant="subtitle2" data-testid="audit-log-total">พบ {summary.total.toLocaleString('th-TH')} รายการ</Typography>
                {!canViewAll && <Chip size="sm" variant="plain" color={ACCENT.blue} label="เฉพาะบันทึกของคุณ" testId="audit-log-only-mine" />}
              </Stack>
              <Typography variant="caption" color="text.secondary">คลิกที่แถวเพื่อดูรายละเอียด</Typography>
            </Stack>
          )}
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

      {loadError && <Alert severity="error" data-testid="audit-log-error">{loadError}</Alert>}

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
        <DataGrid<AuditLogDto>
          slotProps={{ root: { 'data-testid': 'audit-log-table' } as Record<`data-${string}`, string>, row: { 'data-testid': 'audit-log-table-row' } as Record<`data-${string}`, string> }}
          rows={rows}
          columns={columns}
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
          columnHeaderHeight={58}
          rowHeight={64}
          sx={[dataGridSx, { '& .MuiDataGrid-row': { cursor: 'pointer' } }] as never}
        />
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
