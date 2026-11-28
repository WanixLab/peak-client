'use client';

import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import { percentTone } from '@/components/assignment/formKit';
import { useRouter } from 'next/navigation';
import {
  Alert, Avatar, Box, Card, Dialog, DialogActions,
  DialogContent, DialogTitle, LinearProgress, Snackbar, Stack, Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import type { SvgIconComponent } from '@mui/icons-material';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import FormRenderer from '@/components/form-management/renderer/FormRenderer';
import {
  answerProgress, canResubmit, evaluationDate, EVALUATIONS_PATH, hasAnswer, progressPercent, resubmitsLeft, scheduleOf, unscoredFields,
  sectionAnswers, type EvaluationTask,
} from '@/data/myEvaluations';
import { validatePreviewAnswers } from './evaluationAnswers';
import LevelScoring from './LevelScoring';
import TeamMembers from './TeamMembers';
import { softCard, RADIUS } from '@/theme/surfaces';
import { ACCENT } from '@/theme/accents';

type Response = EvaluationTask['response'];
interface Props {
  task: EvaluationTask;
  now: number;
  canManage: boolean;
  loadError: string;
  onSave: (id: string, answers: Record<string, unknown>, submit: boolean, levelScores: Record<string, string>) => Promise<Response>;
  /** หน้ารายการที่ปุ่ม "กลับ" พาไป (หน้าประเมินทีมใช้ของตัวเอง) */
  backPath?: string;
  backLabel?: string;
}

export default function EvaluationWorkspace({ task, now, canManage, loadError, onSave, backPath = EVALUATIONS_PATH, backLabel = 'กลับไปงานประเมินของฉัน' }: Props) {
  const router = useRouter();
  const draft = task.assignment.form_version.draft;
  const [answers, setAnswers] = React.useState(task.response.answers);
  const [savedAnswers, setSavedAnswers] = React.useState(task.response.answers);
  // ระดับที่เลือกของเกณฑ์แบบ "ผู้ประเมินเลือกระดับ" (criteria id -> level id)
  const [levels, setLevels] = React.useState(task.response.level_scores);
  const [savedLevels, setSavedLevels] = React.useState(task.response.level_scores);
  const [showErrors, setShowErrors] = React.useState(false);
  const [confirmSubmit, setConfirmSubmit] = React.useState(false);
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [saveError, setSaveError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  // บันทึกร่าง/ส่ง: ผู้ใช้แค่รอ จึงแสดง overlay ทั้งหน้า
  const [savingKind, setSavingKind] = React.useState<'draft' | 'submit'>('draft');
  const formRef = React.useRef<HTMLDivElement>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  // ส่งซ้ำ: กด "แก้ไขและส่งใหม่" แล้วแก้คำตอบชุดเดิมได้ — บันทึกครั้งแรกจะสร้าง attempt ใหม่ที่ server
  const [editing, setEditing] = React.useState(false);
  const [confirmResubmit, setConfirmResubmit] = React.useState(false);
  const submitted = Boolean(task.response.submitted_at);
  const locked = submitted && !editing;
  const schedule = scheduleOf(task, now);
  const readOnly = !canManage || !task.is_mine || locked || schedule !== 'open';
  const left = resubmitsLeft(task);
  const resubmittable = canManage && canResubmit(task, now);
  // ร่างของการส่งซ้ำ (บันทึกไว้แล้ว หรือกำลังแก้อยู่) — คำตอบครั้งก่อนยังใช้คิดคะแนนจนกว่าจะส่ง
  const resubmitDraft = (!submitted && task.submitted_count > 0) || editing;
  const nextAttempt = submitted ? task.response.attempt_no + 1 : task.response.attempt_no;
  const progress = answerProgress(draft, answers);
  const percent = progressPercent(progress, locked);
  const fingerprint = (data: Record<string, unknown>) => JSON.stringify(draft.sections.map((part, index) => {
    const values = sectionAnswers(data, index);
    return part.fields.map((field) => hasAnswer(values[field.field_code]) ? values[field.field_code] : null);
  }));
  const levelFingerprint = (data: Record<string, string>) => JSON.stringify(task.level_criteria.map((criterion) => data[criterion.id] ?? null));
  const dirty = fingerprint(answers) !== fingerprint(savedAnswers) || levelFingerprint(levels) !== levelFingerprint(savedLevels);
  const missingLevels = task.level_criteria.filter((criterion) => !levels[criterion.id]);
  const issues = validatePreviewAnswers(draft, answers);
  const blocked = issues.length > 0 || missingLevels.length > 0;
  const levelRef = React.useRef<HTMLDivElement>(null);
  // สถานะ + ข้อความแนะนำในการ์ดข้อมูล (แทนกล่องแจ้งเตือนด้านบน) — เรียงตามลำดับความสำคัญ
  const viewOnly = !task.is_mine || !canManage;
  const status: [string, string, SvgIconComponent] = viewOnly ? ['ดูอย่างเดียว', ACCENT.slate, LockOutlinedIcon]
    : locked ? ['ส่งแล้ว', ACCENT.green, CheckCircleRoundedIcon]
      : schedule === 'upcoming' ? ['ยังไม่เปิด', ACCENT.amber, ScheduleRoundedIcon]
        : schedule === 'closed' ? ['เลยกำหนดส่ง', ACCENT.red, EventBusyOutlinedIcon]
          : resubmitDraft ? [`กำลังแก้ไข ครั้งที่ ${nextAttempt}`, ACCENT.blue, EditNoteRoundedIcon]
            : ['กำลังประเมิน', ACCENT.blue, AutoStoriesOutlinedIcon];
  const note: { text: string; color: string; icon: SvgIconComponent; action?: React.ReactNode } | null = !task.is_mine
    ? { text: `งานนี้เป็นของ ${task.evaluator_name} คุณดูคำตอบได้ แต่แก้ไขหรือส่งแทนไม่ได้`, color: ACCENT.slate, icon: LockOutlinedIcon }
    : !canManage
      ? { text: 'บัญชีของคุณมีสิทธิ์ดูข้อมูลอย่างเดียว', color: ACCENT.slate, icon: LockOutlinedIcon }
      : resubmitDraft && !readOnly
        ? {
          text: `กำลังแก้ไขเพื่อส่งครั้งที่ ${nextAttempt} จาก ${task.assignment.max_attempts} ครั้ง คะแนนยังใช้คำตอบที่ส่งล่าสุดจนกว่าจะกดส่งอีกครั้ง`,
          color: ACCENT.blue,
          icon: EditNoteRoundedIcon,
          action: editing ? <Button size="sm" variant="soft" color={ACCENT.slate} disabled={saving} onClick={() => { setAnswers(savedAnswers); setLevels(savedLevels); setEditing(false); }}>ยกเลิกการแก้ไข</Button> : undefined,
        }
        : locked && resubmittable
          ? { text: `ต้องการปรับคำตอบ? ส่งใหม่ได้อีก ${left} ครั้ง ภายใน ${evaluationDate(task.assignment.due_at)}`, color: task.color, icon: EditNoteRoundedIcon, action: <Button variant="soft" color={task.color} startIcon={EditNoteRoundedIcon} onClick={() => setConfirmResubmit(true)}>แก้ไขและส่งใหม่</Button> }
          : locked && task.assignment.can_resubmit && left === 0
            ? { text: `ส่งครบ ${task.assignment.max_attempts} ครั้งแล้ว ส่งใหม่ไม่ได้อีก`, color: ACCENT.slate, icon: CheckCircleRoundedIcon }
            : locked && task.assignment.can_resubmit && schedule === 'closed'
              ? { text: 'พ้นกำหนดส่งแล้ว คำตอบนี้เป็นฉบับสุดท้าย', color: ACCENT.slate, icon: EventBusyOutlinedIcon }
              : !locked && schedule === 'upcoming'
                ? { text: `ยังไม่เปิดให้ประเมิน เริ่มทำได้วันที่ ${evaluationDate(task.assignment.start_at)}`, color: ACCENT.amber, icon: ScheduleRoundedIcon }
                : !locked && schedule === 'closed'
                  ? { text: 'พ้นกำหนดส่งแล้ว ไม่สามารถทำหรือส่งการประเมินนี้ได้', color: ACCENT.red, icon: EventBusyOutlinedIcon }
                  : null;
  const facts: [string, string, SvgIconComponent, string][] = [
    ['รายวิชา', task.assignment.course, MenuBookOutlinedIcon, ACCENT.indigo],
    ['กำหนดส่ง', evaluationDate(task.assignment.due_at), EventOutlinedIcon, ACCENT.amber],
    locked ? ['ส่งเมื่อ', evaluationDate(task.response.submitted_at!), TaskAltRoundedIcon, ACCENT.green] : ['ความคืบหน้า', `${percent}%`, TaskAltRoundedIcon, percentTone(percent)],
    ['จำนวนครั้งที่ส่ง', `${task.submitted_count} จาก ${task.assignment.max_attempts} ครั้ง`, ReplayRoundedIcon, ACCENT.violet],
    ...(!task.is_mine ? [['ผู้ประเมิน', task.evaluator_name, PersonOutlinedIcon, ACCENT.slate] as [string, string, SvgIconComponent, string]] : []),
  ];
  const hasMembers = task.target.type === 'group' && Boolean(task.target.members?.length);
  // เลือกระดับ: คะแนนมาจากระดับที่เลือก ไม่ใช่คำตอบในฟอร์ม จึงไม่เตือนข้อที่ยังไม่ให้คะแนน
  const unscored = task.level_criteria.length ? [] : unscoredFields(draft, answers);

  React.useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const goBack = () => { if (dirty) setConfirmLeave(true); else router.push(backPath); };
  const jumpToSection = (index: number) => {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-form-section="section_${index + 1}"]`);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    section?.focus({ preventScroll: true });
  };
  const requestSubmit = () => {
    setShowErrors(true);
    if (blocked) {
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    setConfirmSubmit(true);
  };
  const save = async (submit: boolean) => {
    if (readOnly || saving) return;
    if (submit && blocked) {
      setConfirmSubmit(false);
      requestSubmit();
      return;
    }
    setSaving(true);
    setSavingKind(submit ? 'submit' : 'draft');
    try {
      await onSave(task.id, answers, submit, levels);
      setSavedAnswers(answers);
      setSavedLevels(levels);
      setSaveError('');
      setConfirmSubmit(false);
      setNotice(submit ? 'ส่งการประเมินเรียบร้อยแล้ว' : 'บันทึกร่างเรียบร้อยแล้ว');
      setEditing(false);
      if (submit) { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    } catch (error) {
      setConfirmSubmit(false);
      setSaveError(error instanceof Error ? error.message : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return (
    // ทั้งหน้าเป็นคอลัมน์เดียวเต็มความกว้างของพื้นที่เนื้อหา
    <Stack spacing={3} sx={{ pb: 3, width: '100%' }}>
      <PageLoadingOverlay
        open={saving}
        title={savingKind === 'submit' ? 'กำลังส่งการประเมิน' : 'กำลังบันทึกร่าง'}
        description="กรุณารอสักครู่ และอย่าปิดหรือออกจากหน้านี้"
      />
      <PageHeader
        testId="evaluation-workspace"
        title={task.assignment.title}
        eyebrow={task.is_mine ? 'การประเมินของฉัน' : 'รายละเอียดการประเมิน'}
        icon={AssignmentTurnedInOutlinedIcon}
        description={locked
          ? 'คำตอบที่คุณส่งไปแล้ว ตรวจสอบคะแนนและความคิดเห็นได้ทุกข้อ'
          : readOnly
            ? 'ดูรายละเอียดแบบประเมินและคำตอบที่บันทึกไว้'
            : 'ให้คะแนนตามเกณฑ์ บันทึกร่างไว้ทำต่อได้ และกดส่งเมื่อตอบครบแล้ว'}
        actions={<Button variant="solid" color="#ffffff" startIcon={ArrowBackRoundedIcon} onClick={goBack} data-testid="evaluation-workspace-back-button">{backLabel}</Button>}
      />

      {(loadError || saveError) && <ToastMessage message={saveError || loadError} testId="evaluation-workspace-error" />}

      {/* ระหว่างทำ: แค่เส้นความคืบหน้าบาง ๆ ติดด้านบน — ปุ่มบันทึก/ส่งอยู่ท้ายฟอร์ม */}
      {!locked && <Box sx={{ position: 'sticky', top: { xs: 64, md: 76 }, zIndex: 5, py: 0.75, bgcolor: 'background.default' }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5, gap: 1 }}>
          <Typography variant="caption" color="text.secondary">ความคืบหน้าการกรอกแบบประเมิน</Typography>
          <Typography variant="caption" sx={{ fontWeight: 600 }}>{percent}%</Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={percent}
          aria-label={`ความคืบหน้า ${percent}%`}
          sx={{ height: 6, borderRadius: 8, bgcolor: alpha(percentTone(percent), 0.14), '& .MuiLinearProgress-bar': { bgcolor: percentTone(percent), borderRadius: 8 } }}
        />
      </Box>}

      <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          {/* การ์ดข้อมูล: ผู้รับการประเมิน, รายละเอียดงาน, สมาชิกทีม และการส่งใหม่ */}
          <Card sx={softCard}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: { xs: 2.5, sm: 3 }, justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
              <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: RADIUS.card, bgcolor: alpha(task.color, 0.1), color: task.color }}>
                  {task.target.type === 'group' ? <GroupsOutlinedIcon /> : <PersonOutlinedIcon />}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary">{task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'ผู้รับการประเมิน'}</Typography>
                  <Typography variant="h6" sx={{ lineHeight: 1.3, overflowWrap: 'anywhere' }} data-testid="evaluation-workspace-target">{task.target.name}</Typography>
                  {task.target.code && <Typography variant="body2" color="text.secondary">{task.target.code}</Typography>}
                </Box>
              </Stack>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, flexShrink: 0 }}>
                <Chip variant="plain" label={task.category} color={task.color} />
                <Chip variant="plain" label={status[0]} color={status[1]} icon={status[2]} testId="evaluation-workspace-status" />
              </Stack>
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: `repeat(${facts.length}, minmax(0, 1fr))` }, gap: 1.25, px: { xs: 2.5, sm: 3 }, pb: { xs: 2.5, sm: 3 } }}>
              {facts.map(([label, value, Icon, color]) => <Stack key={label} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.5, minWidth: 0, borderRadius: RADIUS.card, bgcolor: alpha(color, 0.06) }}>
                <Box sx={{ display: 'grid', placeItems: 'center', width: 36, height: 36, flexShrink: 0, borderRadius: 1.5, bgcolor: alpha(color, 0.12), color }}>
                  <Icon sx={{ fontSize: 20 }} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{label}</Typography>
                  <Typography variant="body2" noWrap title={value} sx={{ fontWeight: 600 }}>{value}</Typography>
                </Box>
              </Stack>)}
            </Box>

            {hasMembers && <Box sx={{ p: { xs: 2.5, sm: 3 }, borderTop: '1px solid', borderColor: 'divider' }}>
              <TeamMembers members={task.target.members!} />
            </Box>}

            {note && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ px: { xs: 2.5, sm: 3 }, py: 1.75, borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha(note.color, 0.05), justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                <note.icon sx={{ fontSize: 20, color: note.color, flexShrink: 0 }} />
                <Typography variant="body2" sx={{ color: 'text.primary' }} data-testid="evaluation-workspace-note">{note.text}</Typography>
              </Stack>
              {note.action}
            </Stack>}
          </Card>

          {showErrors && blocked && <Alert severity="error" ref={errorRef}>
            <Typography variant="body2" sx={{ mb: 0.75 }}>ตรวจสอบอีก {issues.length + missingLevels.length} ข้อก่อนส่ง</Typography>
            <Stack spacing={0.5}>
              {issues.map((issue, index) => <Button key={index} variant="link" size="sm" color={ACCENT.red} onClick={() => jumpToSection(issue.section)} style={{ justifyContent: 'flex-start', height: 'auto', whiteSpace: 'normal', textAlign: 'left' }}>{issue.label} — {issue.message}</Button>)}
              {missingLevels.map((criterion) => <Button key={criterion.id} variant="link" size="sm" color={ACCENT.red} onClick={() => levelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} style={{ justifyContent: 'flex-start', height: 'auto', whiteSpace: 'normal', textAlign: 'left' }}>{criterion.label} — ยังไม่ได้เลือกระดับคะแนน</Button>)}
            </Stack>
          </Alert>}

          <Box ref={formRef}>
            <FormRenderer
              draft={draft}
              formData={answers}
              onChange={setAnswers}
              readOnly={readOnly}
              // เส้นความคืบหน้าอยู่ด้านบนของหน้าแล้ว และให้ฟอร์มกว้างเท่าการ์ดอื่นในหน้า (ไม่มีขอบ/พื้นเทาของ FormSurface)
              showProgress={false}
              // ต้องใส่เป็นค่าตามขนาดจอเหมือนต้นฉบับ ({ xs, sm }) ไม่งั้น media query ของค่าเดิมจะชนะ
              surfaceProps={{ sx: { px: { xs: 0, sm: 0 }, py: { xs: 0, sm: 0 }, bgcolor: 'transparent' } }}
            />
          </Box>

          {task.level_criteria.length > 0 && <Box ref={levelRef}>
            <LevelScoring
              criteria={task.level_criteria}
              value={levels}
              onChange={setLevels}
              readOnly={readOnly}
              color={task.color}
              showErrors={showErrors}
            />
          </Box>}

          {/* ท้ายฟอร์ม — แบบ Google Forms: ส่งได้เมื่อเลื่อนมาถึงข้อสุดท้าย */}
          {!readOnly && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', px: 0.5 }}>
            <Typography variant="body2" color="text.secondary">คำถามที่มี * จำเป็นต้องตอบ ส่วนคำถามอื่นเว้นได้</Typography>
            <Stack direction="row" spacing={1}>
              <Button variant="soft" color={ACCENT.violet} startIcon={SaveOutlinedIcon} loading={saving} onClick={() => void save(false)} data-testid="evaluation-workspace-save-draft-button">บันทึกร่าง</Button>
              <Button variant="solid" color={ACCENT.green} startIcon={SendRoundedIcon} disabled={saving} onClick={requestSubmit} data-testid="evaluation-workspace-submit-button">ส่งการประเมิน</Button>
            </Stack>
          </Stack>}
        </Stack>

      <Dialog open={confirmSubmit} onClose={() => setConfirmSubmit(false)} fullWidth maxWidth="xs" aria-labelledby="submit-evaluation-title" data-testid="evaluation-submit-dialog">
        <DialogTitle id="submit-evaluation-title" data-testid="evaluation-submit-dialog-title">{unscored.length ? 'คุณยังให้คะแนนไม่ครบทุกข้อ' : 'พร้อมส่งการประเมินแล้ว?'}</DialogTitle>
        <DialogContent><Stack spacing={2}>
          {unscored.length ? <Alert severity="warning">
            <Typography variant="body2" sx={{ mb: 0.75 }}>ยังไม่ได้ให้คะแนน {unscored.length} ข้อ — ถ้าส่งเลย ข้อเหล่านี้จะนับเป็น 0 คะแนน</Typography>
            <Stack component="ul" spacing={0.25} sx={{ m: 0, pl: 2.5 }}>
              {unscored.map((item, index) => <Typography key={index} component="li" variant="body2">{item.label}</Typography>)}
            </Stack>
          </Alert> : <Alert severity="success">{progress.required ? `ตอบข้อบังคับครบ ${progress.required} ข้อแล้ว` : 'ให้คะแนนครบทุกข้อแล้ว'}</Alert>}
          {resubmitDraft && <Alert severity="warning">นี่คือการส่งครั้งที่ {nextAttempt} — คะแนนที่{task.target.type === 'group' ? 'ทีม' : 'นักศึกษา'}เห็นจะถูกแทนที่ด้วยคะแนนจากคำตอบนี้</Alert>}
          <Typography variant="body2">{task.target.code ? `${task.target.code} ` : ''}{task.target.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {task.assignment.can_resubmit && task.submitted_count + 1 < task.assignment.max_attempts
              ? `หลังส่งยังแก้ไขและส่งใหม่ได้อีก ${task.assignment.max_attempts - task.submitted_count - 1} ครั้ง`
              : 'หลังส่งจะดูคำตอบได้อย่างเดียว ไม่สามารถแก้ไขได้อีก'}
          </Typography>
        </Stack></DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          {unscored.length
            ? <Button variant="soft" color={ACCENT.slate} disabled={saving} onClick={() => { setConfirmSubmit(false); jumpToSection(unscored[0].section); }} data-testid="evaluation-submit-dialog-back-button">กลับไปให้คะแนนให้ครบ</Button>
            : <Button variant="soft" color={ACCENT.slate} disabled={saving} onClick={() => setConfirmSubmit(false)} data-testid="evaluation-submit-dialog-back-button">กลับไปตรวจสอบ</Button>}
          <Button variant="solid" color={ACCENT.green} disabled={readOnly} loading={saving} onClick={() => void save(true)} startIcon={SendRoundedIcon} data-testid="evaluation-submit-dialog-confirm-button">{unscored.length ? 'ส่งเลย' : 'ยืนยันส่ง'}</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={confirmResubmit} onClose={() => setConfirmResubmit(false)} fullWidth maxWidth="xs" aria-labelledby="resubmit-evaluation-title">
        <DialogTitle id="resubmit-evaluation-title" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningAmberRoundedIcon sx={{ color: 'warning.main' }} />แก้ไขและส่งใหม่?
        </DialogTitle>
        <DialogContent><Stack spacing={2}>
          <Alert severity="warning">
            เมื่อส่งใหม่ <strong>คะแนนที่{task.target.type === 'group' ? 'ทีม' : 'นักศึกษา'}เห็นในหน้าผลคะแนนจะถูกแทนที่ด้วยคะแนนจากคำตอบใหม่</strong> คะแนนเดิมจะไม่ถูกนำมาคิดอีก
          </Alert>
          <Typography variant="body2">{task.target.code ? `${task.target.code} ` : ''}{task.target.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            คำตอบเดิมจะถูกโหลดมาให้แก้ไข ถ้ายังไม่กดส่ง ผลคะแนนจะยังใช้คำตอบครั้งก่อน, ส่งใหม่ได้อีก {left} ครั้ง
          </Typography>
        </Stack></DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button variant="solid" color={ACCENT.red} startIcon={CloseRoundedIcon} onClick={() => setConfirmResubmit(false)}>ยกเลิก</Button>
          <Button variant="solid" color={ACCENT.green} startIcon={EditNoteRoundedIcon} onClick={() => { setConfirmResubmit(false); setEditing(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>เริ่มแก้ไข</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)} fullWidth maxWidth="xs" aria-labelledby="leave-evaluation-title">
        <DialogTitle id="leave-evaluation-title">มีคำตอบที่ยังไม่ได้บันทึก</DialogTitle>
        <DialogContent>กลับไปบันทึกร่างก่อนออก เพื่อเก็บคำตอบไว้ทำต่อ</DialogContent>
        <DialogActions sx={{ p: 2 }}><Button variant="solid" color={ACCENT.red} onClick={() => router.push(backPath)}>ออกโดยไม่บันทึก</Button><Button variant="solid" color={ACCENT.green} onClick={() => setConfirmLeave(false)}>กลับไปทำต่อ</Button></DialogActions>
      </Dialog>
      <Snackbar open={Boolean(notice)} autoHideDuration={4000} onClose={() => setNotice('')} message={notice} data-testid="evaluation-workspace-notice" />
    </Stack>
  );
}
