'use client';

import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import { percentTone } from '@/components/assignment/formKit';
import { useRouter } from 'next/navigation';
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Box, Card, Stack, Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SlideshowRoundedIcon from '@mui/icons-material/SlideshowRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { HeaderAction, HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import type { SvgIconComponent } from '@mui/icons-material';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import FormRenderer from '@/components/form-management/renderer/FormRenderer';
import { ANSWER_INPUT_STYLES, ANSWER_VIEW_STYLES } from '@/components/form-management/renderer/answerStyles';
import FormProgressBar from '@/components/form-management/renderer/FormProgressBar';
import { FORM_READING_WIDTH } from '@/components/form-management/renderer/FormSurface';
import {
  answerProgress, canResubmit, evaluationDate, EVALUATIONS_PATH, hasAnswer, progressPercent, resubmitsLeft, scheduleOf, unscoredFields,
  sectionAnswers, type EvaluationTask,
} from '@/data/myEvaluations';
import { validatePreviewAnswers } from './evaluationAnswers';
import LevelScoring from './LevelScoring';
import EvaluationPresentation from './EvaluationPresentation';
import { presentationSections } from './presentationItems';
import TeamMembers from './TeamMembers';
import { softCard, RADIUS } from '@/theme/surfaces';
import { ACCENT } from '@/theme/accents';
import { confirmLeave } from '@/utils/confirmLeave';
import FormActionBar from '@/components/common/FormActionBar';
import { userTypeColor } from '@/theme/userTypeColors';
import UserAvatar from '@/components/common/UserAvatar';
import { alert } from '@/components/alert/AlertProvider';
import { CATEGORY_COLORS, detailFact, STATUS_META, type StatusMeta } from '@/config';
import { thaiShortDate } from '@/utils/dateTime';
import { uiPx } from '@/lib/fontScale';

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
  const [saveError, setSaveError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  // บันทึกร่าง/ส่ง: ผู้ใช้แค่รอ จึงแสดง overlay ทั้งหน้า
  const [savingKind, setSavingKind] = React.useState<'draft' | 'submit'>('draft');
  // โหมดขึ้นจอ: แสดงเฉพาะคะแนนที่เลือก ตัวอักษรใหญ่ สำหรับโปรเจคเตอร์
  const [presenting, setPresenting] = React.useState(false);
  const shownSections = React.useMemo(
    () => presenting ? presentationSections(draft, answers, task.level_criteria, levels) : [],
    [presenting, draft, answers, task.level_criteria, levels],
  );
  const closePresentation = React.useCallback(() => setPresenting(false), []);
  const present = () => {
    setPresenting(true);
    // เบราว์เซอร์ไม่อนุญาต/ไม่รองรับเต็มจอ ก็ยังแสดงเต็มหน้าต่างได้
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  const formRef = React.useRef<HTMLDivElement>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  // ส่งซ้ำ: กด "แก้ไขและส่งใหม่" แล้วแก้คำตอบชุดเดิมได้ — บันทึกครั้งแรกจะสร้าง attempt ใหม่ที่ server
  const [editing, setEditing] = React.useState(false);
  const submitted = Boolean(task.response.submitted_at);
  const locked = submitted && !editing;
  const schedule = scheduleOf(task, now);
  const readOnly = !canManage || !task.is_mine || locked || schedule !== 'open';
  const left = resubmitsLeft(task);
  const targetLabel = `${task.target.code ? `${task.target.code} ` : ''}${task.target.name}`;
  const whoSees = task.target.type === 'group' ? 'ทีม' : 'นักศึกษา';
  /** แก้ไขและส่งใหม่: ยืนยันก่อนเปิดให้แก้ไข */
  const requestResubmit = async () => {
    const ok = await alert.confirm(
      'แก้ไขและส่งใหม่?',
      <>
        <span style={{ display: 'block' }}>{targetLabel}</span>
        <span style={{ display: 'block' }}>เมื่อส่งใหม่ คะแนนที่{whoSees}เห็นจะถูกแทนที่ด้วยคะแนนจากคำตอบใหม่</span>
        <span style={{ display: 'block' }}>ถ้ายังไม่กดส่ง ผลคะแนนจะยังใช้คำตอบครั้งก่อน ส่งใหม่ได้อีก {left} ครั้ง</span>
      </>,
      { icon: 'warning', confirmText: 'เริ่มแก้ไข', cancelText: 'ยกเลิก' },
    );
    if (!ok) return;
    setEditing(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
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
  const status: StatusMeta = viewOnly ? { ...STATUS_META.status.CLOSED, label: 'ดูอย่างเดียว' }
    : locked ? STATUS_META.evaluation.submitted
      : schedule === 'upcoming' ? { ...STATUS_META.status.SCHEDULED, label: 'ยังไม่เปิด' }
        : schedule === 'closed' ? { ...STATUS_META.deadline.OVERDUE, label: 'เลยกำหนดส่ง' }
          : resubmitDraft ? { ...STATUS_META.evaluation.draft, label: `กำลังแก้ไข ครั้งที่ ${nextAttempt}` }
            : STATUS_META.evaluation.draft;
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
          ? { text: `ต้องการปรับคำตอบ? ส่งใหม่ได้อีก ${left} ครั้ง ภายใน ${evaluationDate(task.assignment.due_at)}`, color: task.color, icon: EditNoteRoundedIcon, action: <Button variant="soft" color={task.color} startIcon={EditNoteRoundedIcon} onClick={() => void requestResubmit()}>แก้ไขและส่งใหม่</Button> }
          : locked && task.assignment.can_resubmit && left === 0
            ? { text: `ส่งครบ ${task.assignment.max_attempts} ครั้งแล้ว ส่งใหม่ไม่ได้อีก`, color: ACCENT.slate, icon: CheckCircleRoundedIcon }
            : locked && task.assignment.can_resubmit && schedule === 'closed'
              ? { text: 'พ้นกำหนดส่งแล้ว คำตอบนี้เป็นฉบับสุดท้าย', color: ACCENT.slate, icon: EventBusyOutlinedIcon }
              : !locked && schedule === 'upcoming'
                ? { text: `ยังไม่เปิดให้ประเมิน เริ่มทำได้วันที่ ${evaluationDate(task.assignment.start_at)}`, color: ACCENT.amber, icon: ScheduleRoundedIcon }
                : !locked && schedule === 'closed'
                  ? { text: 'พ้นกำหนดส่งแล้ว ไม่สามารถทำหรือส่งการประเมินนี้ได้', color: ACCENT.red, icon: EventBusyOutlinedIcon }
                  : null;
  const fact = (key: Parameters<typeof detailFact>[0], tone?: string) => {
    const meta = detailFact(key);
    return [meta.icon, tone ?? meta.color] as const;
  };
  const facts: [string, string, SvgIconComponent, string, React.ReactNode?][] = [
    ['รายวิชา', task.assignment.course, ...fact('COURSE')],
    ['กำหนดส่ง', thaiShortDate(task.assignment.due_at), ...fact('DUE_AT')],
    locked ? ['ส่งเมื่อ', thaiShortDate(task.response.submitted_at), ...fact('SUBMITTED_AT')] : ['ความคืบหน้า', `${percent}%`, ...fact('PROGRESS', percentTone(percent))],
    ['จำนวนครั้งที่ส่ง', `${task.submitted_count} จาก ${task.assignment.max_attempts} ครั้ง`, ...fact('ATTEMPT')],
    ...(!task.is_mine ? [['ผู้ประเมิน', task.evaluator_name, ...fact('EVALUATOR'), <UserAvatar key="evaluator" name={task.evaluator_name} src={task.evaluator_profile_url} color={userTypeColor(task.evaluator_user_type_code)} size={36} />] as [string, string, SvgIconComponent, string, React.ReactNode]] : []),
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

  const goBack = async () => {
    // ใช้ alert มาตรฐานของระบบ — ถ้อยคำ/สี/ลำดับปุ่มเหมือนหน้าอื่นที่มีข้อมูลยังไม่บันทึก
    if (dirty && !(await confirmLeave(true))) return;
    router.push(backPath);
  };
  const jumpToSection = (index: number) => {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-form-section="section_${index + 1}"]`);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    section?.focus({ preventScroll: true });
  };
  /** ปุ่มยกเลิกท้ายฟอร์ม: ยืนยันทุกครั้งก่อนออก */
  const cancel = async () => {
    if (await confirmLeave(dirty)) router.push(backPath);
  };
  /** บันทึกร่าง: ยืนยันก่อนบันทึก */
  const requestDraft = async () => {
    if (await alert.confirm('บันทึกร่าง?', 'บันทึกคำตอบไว้ทำต่อภายหลัง ยังไม่ส่งการประเมิน', { icon: 'question', confirmText: 'บันทึกร่าง', cancelText: 'ยกเลิก' })) void save(false);
  };
  /** ส่งการประเมิน: ยืนยันด้วย alert ของระบบ — ยังให้คะแนนไม่ครบจะเตือนและยกเลิกแล้วพาไปข้อแรกที่ขาด */
  const confirmAndSubmit = async () => {
    const after = task.assignment.can_resubmit && task.submitted_count + 1 < task.assignment.max_attempts
      ? `หลังส่งยังแก้ไขและส่งใหม่ได้อีก ${task.assignment.max_attempts - task.submitted_count - 1} ครั้ง`
      : 'หลังส่งจะดูคำตอบได้อย่างเดียว ไม่สามารถแก้ไขได้อีก';
    const lines = [
      targetLabel,
      unscored.length ? `ยังไม่ได้ให้คะแนน ${unscored.length} ข้อ ถ้าส่งเลยข้อเหล่านี้จะนับเป็น 0 คะแนน` : null,
      resubmitDraft ? `นี่คือการส่งครั้งที่ ${nextAttempt} คะแนนที่${whoSees}เห็นจะถูกแทนที่ด้วยคะแนนจากคำตอบนี้` : null,
      after,
    ].filter(Boolean);
    const ok = await alert.confirm(
      unscored.length ? 'ยังให้คะแนนไม่ครบทุกข้อ' : 'ยืนยันส่งการประเมิน?',
      <>{lines.map((line, index) => <span key={index} style={{ display: 'block' }}>{line}</span>)}</>,
      { icon: unscored.length ? 'warning' : 'question', confirmText: unscored.length ? 'ส่งเลย' : 'ยืนยันส่ง', cancelText: unscored.length ? 'กลับไปให้คะแนน' : 'ยกเลิก' },
    );
    if (ok) void save(true);
    else if (unscored.length) jumpToSection(unscored[0].section);
  };
  const requestSubmit = () => {
    setShowErrors(true);
    if (blocked) {
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    void confirmAndSubmit();
  };
  const save = async (submit: boolean) => {
    if (readOnly || saving) return;
    if (submit && blocked) {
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
      setEditing(false);
      if (submit) {
        // ส่งแล้วกลับหน้ารายการทันที — popup อยู่ที่ AlertProvider จึงยังแสดงต่อหลังเปลี่ยนหน้า
        router.push(backPath);
        void alert.success('ส่งการประเมินเรียบร้อยแล้ว');
      } else {
        // ไม่รอคำตอบใน try นี้ เพื่อให้ overlay กำลังบันทึกปิดก่อน
        void alert.confirm('บันทึกร่างเรียบร้อยแล้ว', 'แสดงคะแนนที่เลือกให้ผู้รับการประเมินดูได้', { icon: 'success', confirmText: 'แสดงผล', cancelText: 'ทำต่อ' })
          .then((show) => { if (show) present(); });
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return (
    // หัวหน้ากับการ์ดข้อมูลกว้างเต็มพื้นที่ ส่วนแบบประเมินเป็นคอลัมน์แคบกลางหน้า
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
        actions={
          <HeaderActionGroup>
            <HeaderAction intent="preview" icon={SlideshowRoundedIcon} onClick={present} testId="evaluation-workspace-present-button">แสดงผล</HeaderAction>
            <HeaderBackAction label={backLabel} title={backLabel} onClick={() => void goBack()} testId="evaluation-workspace-back-button" />
          </HeaderActionGroup>
        }
      />

      {(loadError || saveError) && <ToastMessage message={saveError || loadError} testId="evaluation-workspace-error" />}

      {/* การ์ดข้อมูล: ปิดไว้ก่อน เห็นแค่ชื่อผู้รับการประเมิน กดเปิดเพื่อดูรายละเอียดงานและสมาชิกทีม */}
      <Card sx={softCard}>
        <Accordion
          disableGutters
          elevation={0}
          // ไม่ render รายละเอียดจนกว่าจะเปิด
          slotProps={{ transition: { unmountOnExit: true } }}
          data-testid="evaluation-workspace-details"
          sx={{ bgcolor: 'transparent', backgroundImage: 'none', '&:before': { display: 'none' } }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            data-testid="evaluation-workspace-details-toggle"
            sx={{ px: { xs: 2, sm: 3 }, py: 0.75, '& .MuiAccordionSummary-content': { alignItems: 'center', gap: 1.5, minWidth: 0 } }}
          >
            {task.target.type === 'group'
              ? <UserAvatar name={task.target.name} color={CATEGORY_COLORS.group} size={40}><GroupsOutlinedIcon /></UserAvatar>
              : <UserAvatar name={task.target.name} src={task.target.profile_url} color={userTypeColor(task.target.user_type_code)} size={40} />}
            <Typography variant="h6" component="span" sx={{ minWidth: 0, lineHeight: 1.35, overflowWrap: 'anywhere' }} data-testid="evaluation-workspace-target">{task.target.name}</Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ p: 0 }}>
            <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 0.75, px: { xs: 2, sm: 3 }, pb: 2 }}>
              <Typography variant="body2" color="text.secondary" sx={{ mr: 0.5 }}>{[task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'ผู้รับการประเมิน', task.target.code].filter(Boolean).join(' ')}</Typography>
              <Chip variant="plain" label={task.category} color={task.color} />
              <Chip variant="plain" label={status.label} color={status.color} icon={status.icon} testId="evaluation-workspace-status" />
            </Stack>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: `repeat(${facts.length}, minmax(0, 1fr))` }, gap: 1.25, px: { xs: 2, sm: 3 }, pb: { xs: 2.5, sm: 3 } }}>
              {facts.map(([label, value, Icon, color, avatar]) => <Stack key={label} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.5, minWidth: 0, borderRadius: RADIUS.card, bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03) }}>
                {avatar ?? <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(36), height: uiPx(36), flexShrink: 0, borderRadius: 1.5, bgcolor: alpha(color, 0.12), color }}>
                  <Icon sx={{ fontSize: 20 }} />
                </Box>}
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{label}</Typography>
                  <Typography variant="body2" noWrap title={value} sx={{ fontWeight: 600 }}>{value}</Typography>
                </Box>
              </Stack>)}
            </Box>

            {hasMembers && <Box sx={{ px: { xs: 2.5, sm: 3 }, pb: { xs: 2.5, sm: 3 } }}>
              <Box sx={{ pt: { xs: 2.5, sm: 3 }, borderTop: '1px solid', borderColor: 'divider' }}>
                <TeamMembers members={task.target.members!} />
              </Box>
            </Box>}
          </AccordionDetails>
        </Accordion>

        {note && <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ px: { xs: 2.5, sm: 3 }, py: 1.75, borderTop: '1px solid', borderColor: 'divider', bgcolor: alpha(note.color, 0.05), justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
            <note.icon sx={{ fontSize: 20, color: note.color, flexShrink: 0 }} />
            <Typography variant="body2" sx={{ color: 'text.primary' }} data-testid="evaluation-workspace-note">{note.text}</Typography>
          </Stack>
          {note.action}
        </Stack>}
      </Card>

      {/* ระหว่างทำ: แค่เส้นความคืบหน้าบาง ๆ ติดด้านบน — ปุ่มบันทึก/ส่งอยู่ท้ายฟอร์ม */}
      {!locked && <FormProgressBar percent={percent} top={{ xs: uiPx(64), md: uiPx(76) }} />}

      <Stack spacing={2.5} sx={{ minWidth: 0, width: '100%', maxWidth: FORM_READING_WIDTH, alignSelf: 'center' }}>
          {showErrors && blocked && <Alert severity="error" ref={errorRef} data-testid="evaluation-workspace-check-before-submit">
            <Typography variant="body2" sx={{ mb: 0.75 }} data-testid="evaluation-workspace-check-before-submit-title">ตรวจสอบอีก {issues.length + missingLevels.length} ข้อก่อนส่ง</Typography>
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
              styles={readOnly ? ANSWER_VIEW_STYLES : ANSWER_INPUT_STYLES}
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
          {!readOnly && <FormActionBar message="ตรวจคำตอบให้ครบก่อนกดส่ง" testId="evaluation-workspace-actions">
            <Button variant="solid" color={ACCENT.red} startIcon={CloseRoundedIcon} disabled={saving} onClick={() => void cancel()} data-testid="evaluation-workspace-cancel-button">ยกเลิก</Button>
            <Button variant="solid" color={ACCENT.slate} startIcon={SaveOutlinedIcon} loading={saving} onClick={() => void requestDraft()} data-testid="evaluation-workspace-save-draft-button">บันทึกร่าง</Button>
            <Button variant="solid" color={ACCENT.green} startIcon={SendRoundedIcon} disabled={saving} onClick={requestSubmit} data-testid="evaluation-workspace-submit-button">ส่งการประเมิน</Button>
          </FormActionBar>}
        </Stack>

      {presenting && <EvaluationPresentation
        title={task.assignment.title}
        targetCode={task.target.code}
        targetName={task.target.name}
        sections={shownSections}
        status={locked ? STATUS_META.evaluation.submitted : STATUS_META.status.DRAFT}
        onClose={closePresentation}
      />}
    </Stack>
  );
}
