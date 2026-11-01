'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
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
  LinearProgress,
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
import HistoryIcon from '@mui/icons-material/History';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import CloseIcon from '@mui/icons-material/Close';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import ChecklistOutlinedIcon from '@mui/icons-material/ChecklistOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import KpiCard from '@/components/common/KpiCard';
import FilterBar, { type DateRangeValue } from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import * as evaluationHistoryService from '@/services/evaluationHistoryService';
import type { EvaluationHistoryItemDto, EvaluationHistorySummary } from '@/models';
import { EVAL_TYPE_META, type EvalType } from '@/data/formManagement';
import { EVALUATIONS_PATH } from '@/data/myEvaluations';
import { initials } from '@/components/assignment/formKit';
import { useAppSelector } from '@/redux/hooks';
import { ACCENT } from '@/theme/accents';
import { dataGridSx } from '@/theme/dataGrid';
import { softCard } from '@/theme/surfaces';
import { formatIsoDateTime } from '@/utils/dateTime';
import { errorMessage } from '@/utils/errorMessage';

const EMPTY_SUMMARY: EvaluationHistorySummary = { total: 0, assignments: 0, targets: 0, evaluators: 0 };

const TYPE_OPTIONS = [
  { value: 'all', label: 'ทุกประเภท' },
  ...(Object.keys(EVAL_TYPE_META) as EvalType[]).map((type) => ({ value: type, label: EVAL_TYPE_META[type].label })),
];

const typeMetaOf = (type: string) =>
  EVAL_TYPE_META[type as EvalType] ?? { label: type, color: ACCENT.slate };

/** สีตามร้อยละของคะแนน */
function scoreColor(percent: number): string {
  if (percent >= 80) return ACCENT.green;
  if (percent >= 60) return ACCENT.blue;
  if (percent >= 40) return ACCENT.amber;
  return ACCENT.pink;
}

const targetLabel = (row: EvaluationHistoryItemDto) =>
  row.target.type === 'group' ? 'กลุ่ม' : row.target.code;

function TypeChip({ type }: { type: string }) {
  const meta = typeMetaOf(type);
  return <Chip size="sm" variant="plain" color={meta.color} label={meta.label} />;
}

/** ป้ายข้อมูลย่อยในกล่องรายละเอียด: ไอคอน + หัวข้อ + ค่า */
function InfoTile({ icon: Icon, label, children }: { icon: typeof HistoryIcon; label: string; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start', p: 1.5, borderRadius: 1.25, bgcolor: 'action.hover', height: '100%' }}>
      <Icon sx={{ fontSize: 20, color: 'text.secondary', mt: 0.25 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{children}</Typography>
      </Box>
    </Stack>
  );
}

/** กล่องบุคคล (ผู้ประเมิน / ผู้รับการประเมิน) */
function PersonBlock({ label, avatar, name, caption, color }: {
  label: string;
  avatar: React.ReactNode;
  name: string;
  caption: string;
  color: string;
}) {
  return (
    <Box sx={{ p: 1.75, borderRadius: 2.25, border: '1px solid', borderColor: 'divider', height: '100%' }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mt: 1 }}>
        <Avatar sx={{ width: 40, height: 40, fontSize: 15, bgcolor: alpha(color, 0.12), color }}>{avatar}</Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{caption}</Typography>
        </Box>
      </Stack>
    </Box>
  );
}

function HistoryDetailDialog({
  record,
  onClose,
  onOpenAnswers,
}: {
  record: EvaluationHistoryItemDto | null;
  onClose: () => void;
  onOpenAnswers: (record: EvaluationHistoryItemDto) => void;
}) {
  const typeMeta = record ? typeMetaOf(record.evaluation_type) : null;
  const score = record?.score ?? null;
  const color = score ? scoreColor(score.percent) : ACCENT.slate;
  const isGroup = record?.target.type === 'group';

  return (
    <Dialog open={Boolean(record)} onClose={onClose} fullWidth maxWidth="sm" scroll="paper">
      {record && typeMeta && (
        <>
          {/* หัว: ประเภท + ชื่อการประเมิน + รายวิชา */}
          <DialogTitle component="div" sx={{ pr: 7, pb: 2 }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Avatar variant="rounded" sx={{ width: 44, height: 44, borderRadius: 2.25, bgcolor: alpha(typeMeta.color, 0.12), color: typeMeta.color }}>
                <FactCheckOutlinedIcon />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>{record.assignment_title}</Typography>
                <Typography variant="body2" color="text.secondary" noWrap>{record.course}</Typography>
              </Box>
            </Stack>
            <IconButton aria-label="ปิด" onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12 }}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>

          <DialogContent dividers sx={{ py: 2.5 }}>
            <Stack spacing={2.5}>
              {/* คะแนน */}
              <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: alpha(color, 0.06), border: '1px solid', borderColor: alpha(color, 0.18) }}>
                <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>คะแนนที่ได้</Typography>
                    {score ? (
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                        <Typography sx={{ fontSize: 34, fontWeight: 800, lineHeight: 1.15, color }}>{score.percent}%</Typography>
                        <Typography variant="body2" color="text.secondary">{score.raw} / {score.max} คะแนน</Typography>
                      </Stack>
                    ) : (
                      <Typography variant="body1" sx={{ fontWeight: 600, mt: 0.5 }}>ไม่มีข้อที่ให้คะแนน</Typography>
                    )}
                  </Box>
                  <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', justifyContent: 'flex-end', gap: 0.75 }}>
                    <TypeChip type={record.evaluation_type} />
                    <Chip size="sm" variant="plain" color={ACCENT.green} label="ส่งแล้ว" />
                  </Stack>
                </Stack>
                {score && (
                  <LinearProgress
                    variant="determinate"
                    value={Math.min(100, score.percent)}
                    sx={{ mt: 1.5, height: 8, borderRadius: 4, bgcolor: alpha(color, 0.12), '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 4 } }}
                  />
                )}
              </Box>

              {/* ผู้เกี่ยวข้อง */}
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <PersonBlock
                    label="ผู้ประเมิน"
                    avatar={initials(record.evaluator.name)}
                    name={record.evaluator.name}
                    caption={record.is_mine ? 'คุณ' : 'ผู้ประเมินคนอื่น'}
                    color={ACCENT.violet}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <PersonBlock
                    label={isGroup ? 'กลุ่มที่รับการประเมิน' : 'นักศึกษาที่รับการประเมิน'}
                    avatar={isGroup ? <GroupsOutlinedIcon fontSize="small" /> : <PersonOutlineIcon fontSize="small" />}
                    name={record.target.name}
                    caption={isGroup ? 'กลุ่ม' : `รหัส ${record.target.code}`}
                    color={ACCENT.cyan}
                  />
                </Grid>
              </Grid>

              {/* ข้อมูลการส่ง */}
              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoTile icon={DescriptionOutlinedIcon} label="แบบฟอร์ม">{record.form_name} · v{record.form_version_no}</InfoTile>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <InfoTile icon={EventOutlinedIcon} label="วันที่ส่ง">{formatIsoDateTime(record.submitted_at)}</InfoTile>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <InfoTile icon={ReplayOutlinedIcon} label="ครั้งที่ส่ง">ครั้งที่ {record.attempt_no}</InfoTile>
                </Grid>
                <Grid size={{ xs: 6 }}>
                  <InfoTile icon={ChecklistOutlinedIcon} label="จำนวนข้อที่ตอบ">{record.answered_count} ข้อ</InfoTile>
                </Grid>
              </Grid>
            </Stack>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button variant="solid" color="#ffffff" style={{ border: '1px solid var(--mui-palette-divider)' }} onClick={onClose}>ปิด</Button>
            <Button variant="solid" color={ACCENT.violet} startIcon={VisibilityOutlinedIcon} onClick={() => onOpenAnswers(record)}>
              ดูคำตอบที่ส่ง
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}

export default function EvaluationHistoryPage() {
  const router = useRouter();
  const userType = useAppSelector((state) => state.auth.user?.userType?.code?.toUpperCase());
  const canViewAll = userType === 'ADMIN' || userType === 'SYSTEM_MANAGER';
  const [rows, setRows] = React.useState<EvaluationHistoryItemDto[]>([]);
  const [summary, setSummary] = React.useState<EvaluationHistorySummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const [dateRange, setDateRange] = React.useState<DateRangeValue>({ from: '', to: '' });
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const [selected, setSelected] = React.useState<EvaluationHistoryItemDto | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  React.useEffect(() => {
    let current = true;
    void Promise.resolve()
      .then(() => {
        if (!current) return null;
        setLoading(true);
        setLoadError(null);
        return evaluationHistoryService.list({
          page: pagination.page,
          page_size: pagination.pageSize,
          keyword: debouncedSearch || undefined,
          evaluation_type: evaluationType === 'all' ? undefined : evaluationType,
          from: dateRange.from ? `${dateRange.from}T00:00:00+07:00` : undefined,
          to: dateRange.to ? `${dateRange.to}T23:59:59+07:00` : undefined,
        });
      })
      .then((result) => {
        if (!current || !result) return;
        setRows(result.items);
        setSummary(result.summary);
      })
      .catch((error: unknown) => { if (current) setLoadError(errorMessage(error, 'โหลดประวัติการประเมินไม่สำเร็จ')); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [dateRange.from, dateRange.to, debouncedSearch, evaluationType, pagination, reloadKey]);

  const resetPage = React.useCallback(() => {
    setPagination((current) => ({ ...current, page: 0 }));
  }, []);

  const resetFilters = React.useCallback(() => {
    setSearch('');
    setEvaluationType('all');
    setDateRange({ from: '', to: '' });
    resetPage();
  }, [resetPage]);

  const openAnswers = React.useCallback((record: EvaluationHistoryItemDto) => {
    router.push(`${EVALUATIONS_PATH}/${record.id}`);
  }, [router]);

  const columns = React.useMemo<GridColDef<EvaluationHistoryItemDto>[]>(() => [
    {
      field: 'sequence',
      headerName: 'ลำดับ',
      width: 76,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          {pagination.page * pagination.pageSize
            + params.api.getRowIndexRelativeToVisibleRows(params.id)
            + 1}
        </Box>
      ),
    },
    {
      field: 'submitted_at',
      headerName: 'วันที่ส่ง',
      minWidth: 155,
      flex: 0.75,
      sortable: false,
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
      sortable: false,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0, height: '100%', overflow: 'hidden' }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.35 }}>{params.row.assignment_title}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>{params.row.course}</Typography>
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
          <Typography variant="body2" noWrap sx={{ lineHeight: 1.35 }}>{params.row.target.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.35 }}>{targetLabel(params.row)}</Typography>
        </Box>
      ),
    },
    {
      field: 'evaluator',
      headerName: 'ผู้ประเมิน',
      minWidth: 160,
      flex: 1,
      sortable: false,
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
      sortable: false,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <TypeChip type={params.row.evaluation_type} />
        </Box>
      ),
    },
    {
      field: 'score',
      headerName: 'คะแนน',
      width: 105,
      sortable: false,
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => {
        const score = params.row.score;
        return (
          <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%' }}>
            {score ? (
              <>
                <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.35, color: scoreColor(score.percent) }}>
                  {score.percent}%
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>
                  {score.raw}/{score.max}
                </Typography>
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">—</Typography>
            )}
          </Box>
        );
      },
    },
    {
      field: 'details',
      headerName: 'รายละเอียด',
      width: 110,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      renderCell: (params: GridRenderCellParams<EvaluationHistoryItemDto>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <IconButton
            aria-label={`ดูรายละเอียด ${params.row.assignment_title}`}
            size="small"
            onClick={() => setSelected(params.row)}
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
  ], [pagination.page, pagination.pageSize]);

  const filtersActive = Boolean(search.trim() || evaluationType !== 'all' || dateRange.from || dateRange.to);

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay
        open={loading}
        title="กำลังโหลดประวัติการประเมิน"
        description="ระบบกำลังดึงการประเมินที่ส่งแล้วและสรุปผล"
      />
      <PageHeader
        title="ประวัติการประเมิน"
        description={canViewAll
          ? 'การประเมินที่ส่งแล้วทั้งหมดในระบบ (อ่านอย่างเดียว)'
          : 'การประเมินที่คุณส่งแล้ว (อ่านอย่างเดียว)'}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard variant="compact" label="การประเมินที่ส่งแล้ว" value={summary.total} icon={HistoryIcon} color={ACCENT.violet} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard variant="compact" label="การมอบหมาย" value={summary.assignments} icon={AssignmentIndOutlinedIcon} color={ACCENT.blue} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard variant="compact" label="ผู้รับการประเมิน" value={summary.targets} icon={FlagOutlinedIcon} color={ACCENT.cyan} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard variant="compact" label="ผู้ประเมิน" value={summary.evaluators} icon={SupervisorAccountOutlinedIcon} color={ACCENT.green} />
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
              <HistoryIcon color="primary" />
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>รายการประเมินที่ส่งแล้ว</Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
              {!canViewAll && <Chip size="sm" variant="plain" color={ACCENT.blue} label="แสดงเฉพาะการประเมินของคุณ" />}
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
            leading={<Typography variant="subtitle2">รายการประเมิน {summary.total.toLocaleString('th-TH')} รายการ</Typography>}
            search={{
              value: search,
              onChange: (value) => { setSearch(value); resetPage(); },
              placeholder: 'ค้นหาการประเมิน รายวิชา ผู้ประเมิน หรือผู้รับการประเมิน…',
              minWidth: 330,
            }}
            filters={[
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

          {loadError && <Alert severity="error">{loadError}</Alert>}

          {/* ตารางกว้างเต็มการ์ด (ชดเชย padding ด้านข้างของการ์ด) */}
          <Box sx={{ position: 'relative', mx: { xs: -2, sm: -3 } }}>
            <DataGrid<EvaluationHistoryItemDto>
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
              localeText={{ noRowsLabel: 'ยังไม่มีการประเมินที่ส่งแล้ว' }}
              sx={dataGridSx}
            />
          </Box>
        </Stack>
      </Card>

      <HistoryDetailDialog record={selected} onClose={() => setSelected(null)} onOpenAnswers={openAnswers} />
    </Stack>
  );
}
