'use client';

import * as React from 'react';
import { sequenceColumn } from './sequenceColumn';
import AssignmentKpiGrid from './AssignmentKpiGrid';
import AssignmentTabSkeleton from './AssignmentTabSkeleton';
import AssignmentPanelFrame from './AssignmentPanelFrame';
import AssignmentSectionCard from './AssignmentSectionCard';
import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import CloseIcon from '@mui/icons-material/Close';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { alert } from '@/components/alert/AlertProvider';
import Button from '@/components/common/Button';
import { STATUS_META } from '@/config/theme/statuses';
import Chip from '@/components/common/Chip';
import DatePickerField from '@/components/common/DatePickerField';
import KpiCard from '@/components/common/KpiCard';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import type { EvaluatorAssignmentDto } from '@/models';
import type {
  AssignmentProgressDto,
  LifecycleEvaluatorDto,
  LifecycleTaskStatus,
  LifecycleTaskDto,
} from '@/models/lifecycle.model';
import * as lifecycle from '@/services/assignmentLifecycleService';
import { ACCENT } from '@/theme/accents';
import { formatIsoDateTime } from '@/utils/dateTime';
import { errorMessage } from '@/utils/errorMessage';
import DataTable from '@/components/common/DataTable';
import SectionHeader from '@/components/common/SectionHeader';
import LoadErrorState from '@/components/common/LoadErrorState';
import { uiPx } from '@/lib/fontScale';

const MAIN = ACCENT.indigo;

const TASK_STATUS = STATUS_META.assignmentTask;

/** API sends Thai wall-clock as ISO; turn it into a Date whose local fields match for the picker. */
function wallClockDate(iso: string | null): Date | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
}

/** Stage the assignment is in, shown as the first line of the dialog. */
function stageOf(p: AssignmentProgressDto) {
  if (p.results_released_at) return STATUS_META.assignmentStage.released;
  if (p.closed_at) return STATUS_META.assignmentStage.closed;
  return STATUS_META.assignmentStage.open;
}

function EvaluatorRow({ e, locked, busy, onRemind, onExtend, onAllowResubmit }: {
  e: LifecycleEvaluatorDto; index: number; locked: boolean; busy: boolean;
  onRemind: () => void; onExtend: () => void; onAllowResubmit: (taskId: string, targetName: string) => void;
}) {
  return <Stack spacing={2.5} data-testid="lifecycle-evaluator-detail">
    <SectionHeader title={`งานของ ${e.name}`} description={e.email ? `สถานะงานและการจัดการของผู้ประเมิน • ${e.email}` : 'สถานะงานและการจัดการของผู้ประเมิน'} action={!locked && <Stack direction="row" spacing={1}>
      <Button size="sm" variant="solid" color={ACCENT.amber} startIcon={NotificationsActiveOutlinedIcon} disabled={busy || !e.pending} onClick={onRemind} data-testid="lifecycle-remind-one-button">ส่งเตือน</Button>
      <Button size="sm" variant="solid" startIcon={EditCalendarOutlinedIcon} disabled={busy} onClick={onExtend} data-testid="lifecycle-extend-button">ขยายเวลา</Button>
    </Stack>} />
    <DataTable<LifecycleTaskDto> sx={{ '& .MuiDataGrid-cell': { justifyContent: 'flex-start', textAlign: 'left' }, '& .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'flex-start' }, '& .MuiDataGrid-cell[data-field="__sequence"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="__sequence"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' }, '& .MuiDataGrid-cell[data-field="status"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="status"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' }, '& .MuiDataGrid-cell[data-field="actions"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="actions"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' } }} rows={e.tasks} getRowId={(row) => row.task_id} noRowsLabel="ยังไม่มีงานประเมิน" testId="lifecycle-tasks-grid" columns={[sequenceColumn<LifecycleTaskDto>(),
      { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'target_name', headerName: 'ผู้ถูกประเมิน', flex: 1, minWidth: 220, renderCell: ({ row }) => <span data-testid="lifecycle-task-target">{row.target_name || '-'}</span> },
      { align: 'center', headerAlign: 'center', field: 'status', headerName: 'สถานะ', width: 150, valueFormatter: (value: LifecycleTaskStatus) => TASK_STATUS[value].label, renderCell: ({ row }) => <Chip label={TASK_STATUS[row.status].label} color={TASK_STATUS[row.status].color} icon={TASK_STATUS[row.status].icon} size="sm" variant="soft" testId="lifecycle-task-status" /> },
      { align: 'left', headerAlign: 'left', field: 'last_submitted_at', headerName: 'ส่งล่าสุด', width: 210, valueFormatter: (value) => value ? formatIsoDateTime(value) : '-', renderCell: ({ row }) => <span data-testid="lifecycle-task-submitted">{row.last_submitted_at ? formatIsoDateTime(row.last_submitted_at) : '-'}</span> },
      { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'extra_attempts', headerName: 'เปิดให้แก้ไข (ครั้ง)', type: 'number', width: 160, renderCell: ({ row }) => <span data-testid="lifecycle-task-extra-attempts">{row.extra_attempts}</span> },
      { align: 'center', headerAlign: 'center', field: 'actions', headerName: 'จัดการ', width: 130, sortable: false, filterable: false, disableColumnMenu: true, resizable: false, hideable: false, renderCell: ({ row }) => !locked && row.status === 'submitted' ? <Tooltip title="เปิดให้แก้ไขการประเมิน"><span><IconButton size="small" aria-label="เปิดให้แก้ไขการประเมิน" disabled={busy} onClick={() => onAllowResubmit(row.task_id, row.target_name)} data-testid="lifecycle-allow-resubmit-button" sx={{ color: 'text.secondary' }}><ReplayOutlinedIcon fontSize="small" /></IconButton></span></Tooltip> : '-' },
    ]} />
  </Stack>;
}

/** Small dialog for picking an evaluator's new due date. */
/** Mounted with `key` per evaluator, so the picker starts from that evaluator's extension. */
function ExtendDialog({ evaluator, dueAt, onClose, onSave }: {
  evaluator: LifecycleEvaluatorDto;
  dueAt: string;
  onClose: () => void;
  onSave: (value: Date | null) => void;
}) {
  const [value, setValue] = React.useState<Date | null>(() => wallClockDate(evaluator.extended_due_at));
  const min = wallClockDate(dueAt);
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" data-testid="lifecycle-extend-dialog">
      <DialogTitle>ขยายเวลาให้ {evaluator.name}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          กำหนดส่งเดิม {formatIsoDateTime(dueAt)}
        </Typography>
        <DatePickerField value={value} onChange={setValue} withTime minDate={min} inline fullWidth testId="lifecycle-extend-date" />
        <Stack direction="row" spacing={1} sx={{ mt: 2, justifyContent: 'flex-end' }}>
          {evaluator.extended_due_at && (
            <Button variant="soft" color={ACCENT.red} onClick={() => onSave(null)} data-testid="lifecycle-extend-clear-button">ยกเลิกการขยายเวลา</Button>
          )}
          <Button variant="outlined" color={ACCENT.slate} onClick={onClose} data-testid="lifecycle-extend-cancel-button">ยกเลิก</Button>
          <Button color={ACCENT.green} disabled={!value || (min != null && value <= min)} onClick={() => onSave(value)} data-testid="lifecycle-extend-save-button">
            บันทึก
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Everything after assigning: follow up evaluators, extend due dates, reopen a submitted task,
 * close the round (locks scores), release results to the targets.
 */
export default function AssignmentLifecycleDialog({ a, onClose, onChanged, canManage = true, embedded = false }: {
  a: EvaluatorAssignmentDto | null;
  onClose: () => void;
  onChanged?: () => void;
  /** false = ดูความคืบหน้าได้อย่างเดียว ไม่มีปุ่มจัดการ */
  canManage?: boolean;
  embedded?: boolean;
}) {
  const [progress, setProgress] = React.useState<AssignmentProgressDto | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [extending, setExtending] = React.useState<LifecycleEvaluatorDto | null>(null);
  const [selectedEvaluatorId, setSelectedEvaluatorId] = React.useState<string | null>(null);
  const detailsRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (selectedEvaluatorId) detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedEvaluatorId]);
  const id = a?.id;

  /** Reload after an action. */
  const load = React.useCallback(async () => {
    if (!id) return;
    setProgress(await lifecycle.getProgress(id));
  }, [id]);

  React.useEffect(() => {
    if (!id) return;
    let alive = true;
    lifecycle.getProgress(id)
      .then((p) => alive && setProgress(p))
      .catch((reason) => alive && setError(errorMessage(reason, 'โหลดข้อมูลไม่สำเร็จ')));
    return () => {
      alive = false;
      setProgress(null);
      setError(null);
    };
  }, [id]);

  /** Run an action, then reload; shows the server message on failure. */
  const run = async (action: () => Promise<unknown>, success: string, failure: string) => {
    setBusy(true);
    try {
      await action();
      await load();
      onChanged?.();
      await alert.success(success);
    } catch (reason) {
      await alert.error(failure, errorMessage(reason, failure));
    } finally {
      setBusy(false);
    }
  };

  const confirmThen = async (title: string, text: string, action: () => Promise<unknown>, success: string, failure: string, options: { icon?: 'warning' | 'success' | 'info'; danger?: boolean; confirmText?: string } = {}) => {
    const ok = await alert.confirm(title, text, { icon: 'warning', confirmText: 'ยืนยัน', cancelText: 'ยกเลิก', ...options });
    if (ok) await run(action, success, failure);
  };

  if (!a) return null;
  const p = progress;
  const locked = !!p?.closed_at;
  const stage = p ? stageOf(p) : null;

  // เตือนผู้ประเมินที่ยังค้างส่งทุกคน — ในหน้าต่างอยู่ในการ์ดการรับประเมิน
  // ในแท็บจัดการของหน้ารายละเอียด (embedded) การ์ดนั้นถูกซ่อนเพราะปุ่มปิดรับ/ประกาศผลย้ายไปที่หัวหน้า จึงแสดงที่การ์ดติดตามผู้ประเมินแทน
  const remindAllButton = p && (
    <Button size="sm" variant="soft" color={ACCENT.amber} startIcon={NotificationsActiveOutlinedIcon} disabled={busy || p.summary.pending === 0} data-testid="lifecycle-remind-all-button"
      onClick={() => confirmThen('ส่งเตือนผู้ประเมินที่ยังไม่ครบ?', `ส่งแจ้งเตือนในระบบและอีเมลถึง ${p.summary.evaluators_pending} คน`, () => lifecycle.remind(a.id), 'ส่งเตือนแล้ว', 'ส่งเตือนไม่สำเร็จ', { icon: 'info', confirmText: 'ส่งเตือน' })}>
      เตือนทุกคนที่ค้างส่ง
    </Button>
  );

  return (
    <AssignmentPanelFrame embedded={embedded} open onClose={onClose} fullWidth maxWidth="md" scroll="paper" data-testid="lifecycle-dialog" slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}>
      <PageLoadingOverlay open={busy} title="กำลังบันทึก" description="กรุณารอสักครู่" />
      <Box sx={{ height: 4, bgcolor: MAIN }} />
      <DialogTitle sx={{ pr: 6 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(40), height: uiPx(40), borderRadius: 1.25, bgcolor: alpha(MAIN, 0.1), color: MAIN }}>
            <FactCheckOutlinedIcon />
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>ติดตามและประกาศผล</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>{a.title}</Typography>
          </Box>
          {!embedded && stage && <Chip label={stage.label} color={stage.color} icon={stage.icon} variant="soft" size="sm" testId="lifecycle-stage" />}
        </Stack>
        {!embedded && (<IconButton aria-label="ปิด" onClick={onClose} size="small" data-testid="lifecycle-close-dialog-button" sx={{ position: 'absolute', top: 18, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>)}
      </DialogTitle>

      <DialogContent dividers>
        {error ? (
          <LoadErrorState message={error} title="โหลดข้อมูลการติดตามไม่สำเร็จ" />
        ) : !p ? (
          <AssignmentTabSkeleton />
        ) : (
          <Stack spacing={3}>
            {/* แท็บในหน้ารายละเอียดซ่อนหัว dialog — แสดงขั้นของงานไว้บนสุดของเนื้อหาแทน */}
            {embedded && stage && (
              <Box>
                <Chip label={stage.label} color={stage.color} icon={stage.icon} variant="soft" size="sm" testId="lifecycle-stage" />
              </Box>
            )}
            <AssignmentKpiGrid>
              <KpiCard label="ผู้ประเมินทั้งหมด" value={p.summary.evaluators} icon={PeopleOutlinedIcon} color={MAIN} />
              <KpiCard testId="lifecycle-kpi-submitted" label="ส่งแล้ว" value={`${p.summary.submitted}/${p.summary.tasks}`} icon={FactCheckOutlinedIcon} color={ACCENT.green} />
              <KpiCard testId="lifecycle-kpi-pending" label="ค้างส่ง" value={p.summary.pending} icon={HourglassEmptyOutlinedIcon} color={ACCENT.amber} />
              <KpiCard testId="lifecycle-kpi-evaluators-pending" label="ผู้ประเมินที่ยังไม่ครบ" value={`${p.summary.evaluators_pending}/${p.summary.evaluators}`} icon={PeopleOutlinedIcon} color={MAIN} />
            </AssignmentKpiGrid>

            {/* Lifecycle steps: close → release (and their undo). */}
            {!embedded && (
            <AssignmentSectionCard>
              <SectionHeader title="การรับประเมินและประกาศผล" description="จัดการกำหนดส่ง ล็อกคะแนน และการแสดงผลให้ผู้ถูกประเมิน" />
              <Typography variant="body2" sx={{ mb: 1.25 }} data-testid="lifecycle-status-text">
                {p.results_released_at
                  ? `ประกาศผลเมื่อ ${formatIsoDateTime(p.results_released_at)} โดย ${p.results_released_by}, ผู้ถูกประเมินเห็นคะแนนได้แล้ว`
                  : p.closed_at
                    ? `ปิดรับการประเมินเมื่อ ${formatIsoDateTime(p.closed_at)} โดย ${p.closed_by}, คะแนนถูกล็อกแล้ว ผู้ถูกประเมินยังไม่เห็นคะแนนจนกว่าจะประกาศผล`
                    : `ครบกำหนด ${formatIsoDateTime(p.due_at)}, ผู้ถูกประเมินยังไม่เห็นคะแนน ปิดรับการประเมินเพื่อล็อกคะแนนก่อนประกาศผล`}
              </Typography>
              {canManage && <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                {!p.closed_at && (
                  <>
                    {remindAllButton}
                    <Button size="sm" color={ACCENT.violet} startIcon={LockOutlinedIcon} disabled={busy} data-testid="lifecycle-close-button"
                      onClick={() => confirmThen('ปิดรับการประเมิน?', p.summary.pending ? `ยังค้างส่ง ${p.summary.pending} รายการ หลังปิดรับการประเมินจะส่งหรือแก้คะแนนไม่ได้` : 'หลังปิดรับการประเมินจะส่งหรือแก้คะแนนไม่ได้', () => lifecycle.close(a.id), 'ปิดรับการประเมินแล้ว', 'ปิดรับการประเมินไม่สำเร็จ', { icon: 'warning', confirmText: 'ปิดรับ' })}>
                      ปิดรับการประเมินและล็อกคะแนน
                    </Button>
                  </>
                )}
                {p.closed_at && !p.results_released_at && (
                  <>
                    <Button size="sm" variant="soft" color={ACCENT.slate} startIcon={LockOpenOutlinedIcon} disabled={busy} data-testid="lifecycle-reopen-button"
                      onClick={() => confirmThen('เปิดรับการประเมินอีกครั้ง?', 'ผู้ประเมินจะกลับมาส่งและแก้ไขได้ตามกำหนดเวลา', () => lifecycle.reopen(a.id), 'เปิดรับการประเมินอีกครั้งแล้ว', 'เปิดรับการประเมินไม่สำเร็จ', { icon: 'success', confirmText: 'เปิดรับ' })}>
                      เปิดรับการประเมินอีกครั้ง
                    </Button>
                    <Button size="sm" color={ACCENT.green} startIcon={CampaignOutlinedIcon} disabled={busy} data-testid="lifecycle-release-button"
                      onClick={() => confirmThen('ประกาศผลคะแนน?', 'ผู้ถูกประเมินจะเห็นคะแนนและได้รับแจ้งเตือนทางระบบและอีเมล', () => lifecycle.release(a.id), 'ประกาศผลแล้ว', 'ประกาศผลไม่สำเร็จ', { icon: 'success', confirmText: 'ประกาศผล' })}>
                      ประกาศผล
                    </Button>
                  </>
                )}
                {p.results_released_at && (
                  <Button size="sm" variant="soft" color={ACCENT.red} startIcon={VisibilityOffOutlinedIcon} disabled={busy} data-testid="lifecycle-unrelease-button"
                    onClick={() => confirmThen('ยกเลิกการประกาศผล?', 'ผู้ถูกประเมินจะไม่เห็นคะแนนจนกว่าจะประกาศอีกครั้ง', () => lifecycle.unrelease(a.id), 'ยกเลิกการประกาศผลแล้ว', 'ยกเลิกการประกาศผลไม่สำเร็จ', { icon: 'warning', danger: true, confirmText: 'ยกเลิกผล' })}>
                    ยกเลิกการประกาศผล
                  </Button>
                )}
              </Stack>}
            </AssignmentSectionCard>
            )}

            <AssignmentSectionCard>
            <SectionHeader title="ติดตามผู้ประเมิน" description="เลือกผู้ประเมินเพื่อดูงาน ส่งเตือน ขยายเวลา หรือเปิดให้แก้ไข" action={embedded && canManage && p && !p.closed_at ? remindAllButton : undefined} />
            <DataTable sx={{ '& .MuiDataGrid-cell': { justifyContent: 'flex-start', textAlign: 'left' }, '& .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'flex-start' }, '& .MuiDataGrid-cell[data-field="__sequence"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="__sequence"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' }, '& .MuiDataGrid-cell[data-field="status"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="status"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' }, '& .MuiDataGrid-cell[data-field="actions"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="actions"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' } }} rows={p.evaluators} getRowId={(row) => row.assignment_evaluator_id} noRowsLabel="ยังไม่มีผู้ประเมิน" testId="lifecycle-evaluators-grid" onRowClick={({ row }) => setSelectedEvaluatorId(row.assignment_evaluator_id)} columns={[sequenceColumn(),
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'name', headerName: 'ผู้ประเมิน', flex: 1, minWidth: 200, renderCell: ({ row }) => <span data-testid="lifecycle-evaluator-name">{row.name || '-'}</span> },
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'email', headerName: 'อีเมล', flex: 1, minWidth: 220, renderCell: ({ row }) => <span data-testid="lifecycle-evaluator-email">{row.email || '-'}</span> },
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'submitted', headerName: 'ส่งแล้ว', type: 'number', width: 110, renderCell: ({ row }) => <span data-testid="lifecycle-evaluator-submitted">{row.submitted}</span> },
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'total', headerName: 'ทั้งหมด', type: 'number', width: 110, renderCell: ({ row }) => <span data-testid="lifecycle-evaluator-total">{row.total}</span> },
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'pending', headerName: 'ค้างส่ง', type: 'number', width: 110, renderCell: ({ row }) => <span data-testid="lifecycle-evaluator-pending">{row.pending}</span> },
              { align: 'left', headerAlign: 'left', field: 'extended_due_at', headerName: 'ขยายเวลาถึง', width: 210, valueFormatter: (value) => value ? formatIsoDateTime(value) : '-', renderCell: ({ row }) => <span data-testid="lifecycle-evaluator-extended">{row.extended_due_at ? formatIsoDateTime(row.extended_due_at) : '-'}</span> },
            ]} />
            </AssignmentSectionCard>
            {p.evaluators.filter((e) => e.assignment_evaluator_id === selectedEvaluatorId).map((e) => (
                    <Box key={e.assignment_evaluator_id} ref={detailsRef} sx={{ scrollMarginTop: 100 }}><AssignmentSectionCard><EvaluatorRow
                      key={e.assignment_evaluator_id}
                      e={e}
                      index={0}
                      locked={locked || !canManage}
                      busy={busy}
                      onRemind={() => run(() => lifecycle.remind(a.id, [e.assignment_evaluator_id]), `ส่งเตือน ${e.name} แล้ว`, 'ส่งเตือนไม่สำเร็จ')}
                      onExtend={() => setExtending(e)}
                      onAllowResubmit={(taskId, targetName) =>
                        confirmThen('เปิดให้แก้ไขการประเมิน?', `${e.name} จะแก้ไขการประเมิน ${targetName} และส่งใหม่ได้อีก 1 ครั้ง`, () => lifecycle.allowResubmit(a.id, taskId), 'เปิดให้แก้ไขแล้ว', 'เปิดให้แก้ไขไม่สำเร็จ', { icon: 'warning', confirmText: 'ให้แก้ไข' })}
                    /></AssignmentSectionCard></Box>
            ))}
          </Stack>
        )}
      </DialogContent>

      {extending && (
      <ExtendDialog
        key={extending.assignment_evaluator_id}
        evaluator={extending}
        dueAt={p?.due_at ?? a.due_at}
        onClose={() => setExtending(null)}
        onSave={(value) => {
          const target = extending!;
          setExtending(null);
          void run(
            () => lifecycle.extend(a.id, target.assignment_evaluator_id, value),
            value ? 'ขยายเวลาแล้ว' : 'ยกเลิกการขยายเวลาแล้ว',
            'บันทึกการขยายเวลาไม่สำเร็จ',
          );
        }}
      />
      )}
    </AssignmentPanelFrame>
  );
}
