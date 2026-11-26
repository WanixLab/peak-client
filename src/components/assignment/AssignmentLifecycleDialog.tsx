'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Collapse,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import CloseIcon from '@mui/icons-material/Close';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import ReplayOutlinedIcon from '@mui/icons-material/ReplayOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { alert } from '@/components/alert/AlertProvider';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import DatePickerField from '@/components/common/DatePickerField';
import KpiCard from '@/components/common/KpiCard';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import type { EvaluatorAssignmentDto } from '@/models';
import type {
  AssignmentProgressDto,
  LifecycleEvaluatorDto,
  LifecycleTaskStatus,
  ScoreAppealDto,
} from '@/models/lifecycle.model';
import * as lifecycle from '@/services/assignmentLifecycleService';
import { ACCENT } from '@/theme/accents';
import { formatIsoDateTime } from '@/utils/dateTime';
import { errorMessage } from '@/utils/errorMessage';

const MAIN = ACCENT.indigo;

const TASK_STATUS: Record<LifecycleTaskStatus, { label: string; color: string }> = {
  pending: { label: 'ยังไม่เริ่ม', color: ACCENT.slate },
  draft: { label: 'มีร่าง', color: ACCENT.amber },
  submitted: { label: 'ส่งแล้ว', color: ACCENT.green },
  resubmitting: { label: 'กำลังแก้ไข', color: ACCENT.cyan },
};

const APPEAL_STATUS: Record<ScoreAppealDto['status'], { label: string; color: string }> = {
  PENDING: { label: 'รอพิจารณา', color: ACCENT.amber },
  ACCEPTED: { label: 'รับพิจารณา', color: ACCENT.green },
  REJECTED: { label: 'ไม่รับพิจารณา', color: ACCENT.red },
};

/** API sends Thai wall-clock as ISO; turn it into a Date whose local fields match for the picker. */
function wallClockDate(iso: string | null): Date | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
}

/** Stage the assignment is in, shown as the first line of the dialog. */
function stageOf(p: AssignmentProgressDto) {
  if (p.results_released_at) return { label: 'ประกาศผลแล้ว', color: ACCENT.green };
  if (p.closed_at) return { label: 'ปิดรับการประเมินแล้ว รอประกาศผล', color: ACCENT.violet };
  return { label: 'เปิดรับการประเมิน', color: ACCENT.blue };
}

function EvaluatorRow({
  e,
  index,
  locked,
  busy,
  onRemind,
  onExtend,
  onAllowResubmit,
}: {
  e: LifecycleEvaluatorDto;
  index: number;
  locked: boolean;
  busy: boolean;
  onRemind: () => void;
  onExtend: () => void;
  onAllowResubmit: (taskId: string, targetName: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <Box sx={{ borderTop: index ? '1px solid' : 'none', borderColor: 'divider' }} data-testid={`lifecycle-evaluator-${e.assignment_evaluator_id}`}>
      <Stack
        direction="row"
        spacing={1.5}
        onClick={() => setOpen((v) => !v)}
        sx={{ px: 1.75, py: 1.25, alignItems: 'center', cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="lifecycle-evaluator-name">{e.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }} data-testid="lifecycle-evaluator-email">
            {e.email}
            {e.extended_due_at ? `, ขยายเวลาถึง ${formatIsoDateTime(e.extended_due_at)}` : ''}
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', width: 64, textAlign: 'right' }} data-testid="lifecycle-evaluator-progress">
          {e.submitted}/{e.total}
        </Typography>
        <Box sx={{ width: 92, textAlign: 'right' }}>
          {e.pending === 0
            ? <Chip label="ครบแล้ว" color={ACCENT.green} variant="plain" size="sm" testId="lifecycle-evaluator-status" />
            : <Chip label={`ค้าง ${e.pending}`} color={ACCENT.amber} variant="plain" size="sm" testId="lifecycle-evaluator-status" />}
        </Box>
        <ExpandMoreRoundedIcon sx={{ fontSize: 20, color: 'text.secondary', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' }} />
      </Stack>
      <Collapse in={open} unmountOnExit>
        <Box sx={{ px: 1.75, pb: 1.5 }}>
          {!locked && (
            <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', gap: 1 }}>
              <Button size="sm" variant="soft" color={ACCENT.amber} startIcon={NotificationsActiveOutlinedIcon} disabled={busy || e.pending === 0} onClick={onRemind} data-testid="lifecycle-remind-one-button">
                ส่งเตือน
              </Button>
              <Button size="sm" variant="soft" color={MAIN} startIcon={EditCalendarOutlinedIcon} disabled={busy} onClick={onExtend} data-testid="lifecycle-extend-button">
                ขยายเวลา
              </Button>
            </Stack>
          )}
          <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
            {e.tasks.map((t, i) => (
              <Stack key={t.task_id} data-testid="lifecycle-task" direction="row" spacing={1} sx={{ px: 1.5, py: 0.75, alignItems: 'center', borderTop: i ? '1px solid' : 'none', borderColor: 'divider' }}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap data-testid="lifecycle-task-target">{t.target_name}</Typography>
                  {t.last_submitted_at && (
                    <Typography variant="caption" color="text.secondary" data-testid="lifecycle-task-submitted">
                      ส่งล่าสุด {formatIsoDateTime(t.last_submitted_at)}
                      {t.extra_attempts ? `, เปิดให้แก้แล้ว ${t.extra_attempts} ครั้ง` : ''}
                    </Typography>
                  )}
                </Box>
                <Chip label={TASK_STATUS[t.status].label} color={TASK_STATUS[t.status].color} variant="plain" size="sm" testId="lifecycle-task-status" />
                {!locked && t.status === 'submitted' && (
                  <Tooltip title="เปิดให้ผู้ประเมินแก้ไขและส่งใหม่ได้อีก 1 ครั้ง">
                    <span>
                      <IconButton size="small" disabled={busy} aria-label="เปิดให้แก้ไข" onClick={() => onAllowResubmit(t.task_id, t.target_name)} data-testid="lifecycle-allow-resubmit-button">
                        <ReplayOutlinedIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
              </Stack>
            ))}
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}

function AppealCard({ appeal, busy, onRespond }: {
  appeal: ScoreAppealDto;
  busy: boolean;
  /** ไม่ส่งมา = ดูอย่างเดียว (ไม่มีสิทธิ์ MANAGE) */
  onRespond?: (status: 'ACCEPTED' | 'REJECTED', response: string) => void;
}) {
  const [response, setResponse] = React.useState('');
  const meta = APPEAL_STATUS[appeal.status];
  return (
    <Box sx={{ p: 1.75, border: '1px solid', borderColor: 'divider', borderRadius: 1.25 }} data-testid={`lifecycle-appeal-${appeal.id}`}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid="lifecycle-appeal-requester">{appeal.requester.name}</Typography>
          <Typography variant="caption" color="text.secondary">
            ผู้ถูกประเมิน {appeal.target_name}, ยื่นเมื่อ {formatIsoDateTime(appeal.created_at)}
          </Typography>
        </Box>
        <Chip label={meta.label} color={meta.color} variant="plain" size="sm" testId="lifecycle-appeal-status" />
      </Stack>
      <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-line' }} data-testid="lifecycle-appeal-reason">{appeal.reason}</Typography>
      {appeal.status === 'PENDING' && !onRespond ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>รอผู้มีสิทธิ์จัดการพิจารณา</Typography>
      ) : appeal.status === 'PENDING' && onRespond ? (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          <TextField
            size="small"
            multiline
            minRows={2}
            placeholder="คำตอบถึงผู้ยื่นคำร้อง"
            value={response}
            onChange={(ev) => setResponse(ev.target.value)}
            slotProps={{ htmlInput: { maxLength: 2000, 'data-testid': 'lifecycle-appeal-response-input' } }}
          />
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button size="sm" variant="soft" color={ACCENT.red} disabled={busy || !response.trim()} onClick={() => onRespond('REJECTED', response)} data-testid="lifecycle-appeal-reject-button">
              ไม่รับพิจารณา
            </Button>
            <Button size="sm" color={ACCENT.green} disabled={busy || !response.trim()} onClick={() => onRespond('ACCEPTED', response)} data-testid="lifecycle-appeal-accept-button">
              รับพิจารณา
            </Button>
          </Stack>
        </Stack>
      ) : (
        <Box sx={{ mt: 1.25, p: 1.25, borderRadius: 1, bgcolor: 'action.hover' }}>
          <Typography variant="caption" color="text.secondary">
            ตอบโดย {appeal.responded_by} เมื่อ {formatIsoDateTime(appeal.responded_at)}
          </Typography>
          <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }} data-testid="lifecycle-appeal-response">{appeal.response}</Typography>
        </Box>
      )}
    </Box>
  );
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
          <Button color={MAIN} disabled={!value || (min != null && value <= min)} onClick={() => onSave(value)} data-testid="lifecycle-extend-save-button">
            บันทึก
          </Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Everything after assigning: follow up evaluators, extend due dates, reopen a submitted task,
 * close the round (locks scores), release results to the targets, answer score appeals.
 */
export default function AssignmentLifecycleDialog({ a, onClose, onChanged, canManage = true }: {
  a: EvaluatorAssignmentDto | null;
  onClose: () => void;
  onChanged?: () => void;
  /** false = ดูความคืบหน้าและคำร้องได้อย่างเดียว ไม่มีปุ่มจัดการ */
  canManage?: boolean;
}) {
  const [progress, setProgress] = React.useState<AssignmentProgressDto | null>(null);
  const [appeals, setAppeals] = React.useState<ScoreAppealDto[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [tab, setTab] = React.useState(0);
  const [extending, setExtending] = React.useState<LifecycleEvaluatorDto | null>(null);
  const id = a?.id;

  const fetchAll = React.useCallback(
    (assignmentId: string) => Promise.all([lifecycle.getProgress(assignmentId), lifecycle.listAppeals(assignmentId)]),
    [],
  );

  /** Reload after an action. */
  const load = React.useCallback(async () => {
    if (!id) return;
    const [p, ap] = await fetchAll(id);
    setProgress(p);
    setAppeals(ap);
  }, [fetchAll, id]);

  React.useEffect(() => {
    if (!id) return;
    let alive = true;
    fetchAll(id)
      .then(([p, ap]) => {
        if (!alive) return;
        setProgress(p);
        setAppeals(ap);
      })
      .catch((reason) => alive && setError(errorMessage(reason, 'โหลดข้อมูลไม่สำเร็จ')));
    return () => {
      alive = false;
      setProgress(null);
      setAppeals(null);
      setError(null);
      setTab(0);
    };
  }, [fetchAll, id]);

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

  const confirmThen = async (title: string, text: string, action: () => Promise<unknown>, success: string, failure: string) => {
    const ok = await alert.confirm(title, text);
    if (ok) await run(action, success, failure);
  };

  if (!a) return null;
  const p = progress;
  const locked = !!p?.closed_at;
  const stage = p ? stageOf(p) : null;
  const pendingAppeals = appeals?.filter((x) => x.status === 'PENDING').length ?? 0;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper" data-testid="lifecycle-dialog" slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}>
      <PageLoadingOverlay open={busy} title="กำลังบันทึก" description="กรุณารอสักครู่" />
      <Box sx={{ height: 4, bgcolor: MAIN }} />
      <DialogTitle sx={{ pr: 6 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 1.25, bgcolor: alpha(MAIN, 0.1), color: MAIN }}>
            <FactCheckOutlinedIcon />
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>ติดตามและประกาศผล</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>{a.title}</Typography>
          </Box>
          {stage && <Chip label={stage.label} color={stage.color} variant="soft" size="sm" testId="lifecycle-stage" />}
        </Stack>
        <IconButton aria-label="ปิด" onClick={onClose} size="small" data-testid="lifecycle-close-dialog-button" sx={{ position: 'absolute', top: 18, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : !p ? (
          <Stack spacing={1}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={64} />)}</Stack>
        ) : (
          <Stack spacing={2}>
            <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' } }}>
              <KpiCard variant="compact" testId="lifecycle-kpi-submitted" label="ส่งแล้ว" value={`${p.summary.submitted}/${p.summary.tasks}`} icon={FactCheckOutlinedIcon} color={ACCENT.green} />
              <KpiCard variant="compact" testId="lifecycle-kpi-pending" label="ค้างส่ง" value={p.summary.pending} icon={HourglassEmptyOutlinedIcon} color={ACCENT.amber} />
              <KpiCard variant="compact" testId="lifecycle-kpi-evaluators-pending" label="ผู้ประเมินที่ยังไม่ครบ" value={`${p.summary.evaluators_pending}/${p.summary.evaluators}`} icon={PeopleOutlinedIcon} color={MAIN} />
              <KpiCard variant="compact" testId="lifecycle-kpi-appeals-pending" label="คำร้องรอพิจารณา" value={p.summary.appeals_pending} icon={GavelOutlinedIcon} color={ACCENT.red} />
            </Box>

            {/* Lifecycle steps: close → release (and their undo). */}
            <Box sx={{ p: 1.75, borderRadius: 1.25, bgcolor: alpha(MAIN, 0.05), border: '1px solid', borderColor: alpha(MAIN, 0.2) }}>
              <Typography variant="body2" sx={{ mb: 1.25 }} data-testid="lifecycle-status-text">
                {p.results_released_at
                  ? `ประกาศผลเมื่อ ${formatIsoDateTime(p.results_released_at)} โดย ${p.results_released_by}, ผู้ถูกประเมินเห็นคะแนนและยื่นคำร้องได้แล้ว`
                  : p.closed_at
                    ? `ปิดรับการประเมินเมื่อ ${formatIsoDateTime(p.closed_at)} โดย ${p.closed_by}, คะแนนถูกล็อกแล้ว ผู้ถูกประเมินยังไม่เห็นคะแนนจนกว่าจะประกาศผล`
                    : `ครบกำหนด ${formatIsoDateTime(p.due_at)}, ผู้ถูกประเมินยังไม่เห็นคะแนน ปิดรับการประเมินเพื่อล็อกคะแนนก่อนประกาศผล`}
              </Typography>
              {canManage && <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                {!p.closed_at && (
                  <>
                    <Button size="sm" variant="soft" color={ACCENT.amber} startIcon={NotificationsActiveOutlinedIcon} disabled={busy || p.summary.pending === 0} data-testid="lifecycle-remind-all-button"
                      onClick={() => confirmThen('ส่งเตือนผู้ประเมินที่ยังไม่ครบ?', `ส่งแจ้งเตือนในระบบและอีเมลถึง ${p.summary.evaluators_pending} คน`, () => lifecycle.remind(a.id), 'ส่งเตือนแล้ว', 'ส่งเตือนไม่สำเร็จ')}>
                      เตือนทุกคนที่ค้างส่ง
                    </Button>
                    <Button size="sm" color={ACCENT.violet} startIcon={LockOutlinedIcon} disabled={busy} data-testid="lifecycle-close-button"
                      onClick={() => confirmThen('ปิดรับการประเมิน?', p.summary.pending ? `ยังค้างส่ง ${p.summary.pending} รายการ หลังปิดรับการประเมินจะส่งหรือแก้คะแนนไม่ได้` : 'หลังปิดรับการประเมินจะส่งหรือแก้คะแนนไม่ได้', () => lifecycle.close(a.id), 'ปิดรับการประเมินแล้ว', 'ปิดรับการประเมินไม่สำเร็จ')}>
                      ปิดรับการประเมินและล็อกคะแนน
                    </Button>
                  </>
                )}
                {p.closed_at && !p.results_released_at && (
                  <>
                    <Button size="sm" variant="soft" color={ACCENT.slate} startIcon={LockOpenOutlinedIcon} disabled={busy} data-testid="lifecycle-reopen-button"
                      onClick={() => confirmThen('เปิดรับการประเมินอีกครั้ง?', 'ผู้ประเมินจะกลับมาส่งและแก้ไขได้ตามกำหนดเวลา', () => lifecycle.reopen(a.id), 'เปิดรับการประเมินอีกครั้งแล้ว', 'เปิดรับการประเมินไม่สำเร็จ')}>
                      เปิดรับการประเมินอีกครั้ง
                    </Button>
                    <Button size="sm" color={ACCENT.green} startIcon={CampaignOutlinedIcon} disabled={busy} data-testid="lifecycle-release-button"
                      onClick={() => confirmThen('ประกาศผลคะแนน?', 'ผู้ถูกประเมินจะเห็นคะแนนและได้รับแจ้งเตือนทางระบบและอีเมล', () => lifecycle.release(a.id), 'ประกาศผลแล้ว', 'ประกาศผลไม่สำเร็จ')}>
                      ประกาศผล
                    </Button>
                  </>
                )}
                {p.results_released_at && (
                  <Button size="sm" variant="soft" color={ACCENT.red} startIcon={VisibilityOffOutlinedIcon} disabled={busy} data-testid="lifecycle-unrelease-button"
                    onClick={() => confirmThen('ยกเลิกการประกาศผล?', 'ผู้ถูกประเมินจะไม่เห็นคะแนนจนกว่าจะประกาศอีกครั้ง', () => lifecycle.unrelease(a.id), 'ยกเลิกการประกาศผลแล้ว', 'ยกเลิกการประกาศผลไม่สำเร็จ')}>
                    ยกเลิกการประกาศผล
                  </Button>
                )}
              </Stack>}
            </Box>

            <Tabs value={tab} onChange={(_, v: number) => setTab(v)} sx={{ minHeight: 40, '& .MuiTab-root': { minHeight: 40 } }}>
              <Tab label={`ผู้ประเมิน (${p.evaluators.length})`} data-testid="lifecycle-evaluators-tab" />
              <Tab label={`คำร้องขอทบทวน${pendingAppeals ? ` (${pendingAppeals})` : ''}`} data-testid="lifecycle-appeals-tab" />
            </Tabs>

            {tab === 0 ? (
              <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.25, overflow: 'hidden' }}>
                {p.evaluators.length === 0 ? (
                  <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }} data-testid="lifecycle-evaluators-empty">ยังไม่มีผู้ประเมิน</Typography>
                ) : (
                  p.evaluators.map((e, index) => (
                    <EvaluatorRow
                      key={e.assignment_evaluator_id}
                      e={e}
                      index={index}
                      locked={locked || !canManage}
                      busy={busy}
                      onRemind={() => run(() => lifecycle.remind(a.id, [e.assignment_evaluator_id]), `ส่งเตือน ${e.name} แล้ว`, 'ส่งเตือนไม่สำเร็จ')}
                      onExtend={() => setExtending(e)}
                      onAllowResubmit={(taskId, targetName) =>
                        confirmThen('เปิดให้แก้ไขการประเมิน?', `${e.name} จะแก้ไขการประเมิน ${targetName} และส่งใหม่ได้อีก 1 ครั้ง`, () => lifecycle.allowResubmit(a.id, taskId), 'เปิดให้แก้ไขแล้ว', 'เปิดให้แก้ไขไม่สำเร็จ')}
                    />
                  ))
                )}
              </Box>
            ) : (
              <Stack spacing={1.25}>
                {!appeals?.length ? (
                  <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }} data-testid="lifecycle-appeals-empty">ยังไม่มีคำร้อง</Typography>
                ) : (
                  appeals.map((appeal) => (
                    <AppealCard
                      key={appeal.id}
                      appeal={appeal}
                      busy={busy}
                      onRespond={canManage ? (status, response) =>
                        run(() => lifecycle.respondAppeal(appeal.id, status, response), 'บันทึกผลการพิจารณาแล้ว', 'บันทึกผลการพิจารณาไม่สำเร็จ') : undefined}
                    />
                  ))
                )}
                {canManage && pendingAppeals > 0 && (
                  <Typography variant="caption" color="text.secondary">
                    หากต้องแก้คะแนน ให้ยกเลิกการประกาศผล เปิดรับการประเมินอีกครั้ง แล้วใช้ปุ่มเปิดให้แก้ไขที่งานของผู้ประเมินคนนั้น
                  </Typography>
                )}
              </Stack>
            )}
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
    </Dialog>
  );
}
