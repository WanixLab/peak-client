'use client';

import { resolveConditions } from '@/components/form-management/conditionalLogic';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert, Avatar, Box, ButtonBase, Card, CardContent, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, LinearProgress, Snackbar, Stack, Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import FormRenderer from '@/components/form-management/renderer/FormRenderer';
import {
  answerProgress, evaluationDate, EVALUATIONS_PATH, hasAnswer, scheduleOf,
  sectionAnswers, type EvaluationTask,
} from '@/data/myEvaluations';
import { validatePreviewAnswers } from './evaluationAnswers';
import { softCard } from '@/theme/surfaces';
import { ACCENT } from '@/theme/accents';

type Response = EvaluationTask['response'];
interface Props {
  task: EvaluationTask;
  now: number;
  canManage: boolean;
  loadError: string;
  onSave: (id: string, answers: Record<string, unknown>, submit: boolean) => Promise<Response>;
}

export default function EvaluationWorkspace({ task, now, canManage, loadError, onSave }: Props) {
  const router = useRouter();
  const draft = task.assignment.form_version.draft;
  const [answers, setAnswers] = React.useState(task.response.answers);
  const [savedAnswers, setSavedAnswers] = React.useState(task.response.answers);
  const [showErrors, setShowErrors] = React.useState(false);
  const [confirmSubmit, setConfirmSubmit] = React.useState(false);
  const [confirmLeave, setConfirmLeave] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [saveError, setSaveError] = React.useState('');
  const [saving, setSaving] = React.useState(false);
  const formRef = React.useRef<HTMLDivElement>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  const submitted = Boolean(task.response.submitted_at);
  const schedule = scheduleOf(task, now);
  const readOnly = !canManage || !task.is_mine || submitted || schedule !== 'open';
  const progress = answerProgress(draft, answers);
  const percent = progress.required ? Math.round(progress.requiredAnswered / progress.required * 100) : 100;
  const fingerprint = (data: Record<string, unknown>) => JSON.stringify(draft.sections.map((part, index) => {
    const values = sectionAnswers(data, index);
    return part.fields.map((field) => hasAnswer(values[field.field_code]) ? values[field.field_code] : null);
  }));
  const dirty = fingerprint(answers) !== fingerprint(savedAnswers);
  const issues = validatePreviewAnswers(draft, answers);

  React.useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [dirty]);

  const goBack = () => { if (dirty) setConfirmLeave(true); else router.push(EVALUATIONS_PATH); };
  const jumpToSection = (index: number) => {
    const section = formRef.current?.querySelector<HTMLElement>(`[data-form-section="section_${index + 1}"]`);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    section?.focus({ preventScroll: true });
  };
  const requestSubmit = () => {
    setShowErrors(true);
    if (issues.length) {
      requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
      return;
    }
    setConfirmSubmit(true);
  };
  const save = async (submit: boolean) => {
    if (readOnly || saving) return;
    if (submit && validatePreviewAnswers(draft, answers).length) {
      setConfirmSubmit(false);
      requestSubmit();
      return;
    }
    setSaving(true);
    try {
      await onSave(task.id, answers, submit);
      setSavedAnswers(answers);
      setSaveError('');
      setConfirmSubmit(false);
      setNotice(submit ? 'ส่งการประเมินเรียบร้อยแล้ว' : 'บันทึกร่างเรียบร้อยแล้ว');
      if (submit) window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setConfirmSubmit(false);
      setSaveError(error instanceof Error ? error.message : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Stack spacing={2.5} sx={{ pb: 3 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
        <Button variant="ghost" startIcon={ArrowBackRoundedIcon} onClick={goBack}>กลับไปงานประเมินของฉัน</Button>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
          <Chip label={task.category} color={task.color} />
          <Chip label={submitted ? 'ส่งแล้ว' : readOnly ? 'ดูรายละเอียด' : 'กำลังประเมิน'} color={submitted ? ACCENT.green : ACCENT.slate} icon={submitted ? CheckCircleRoundedIcon : readOnly ? LockOutlinedIcon : AutoStoriesOutlinedIcon} />
        </Stack>
      </Stack>

      {(loadError || saveError) && <Alert severity="error">{saveError || loadError}</Alert>}
      {!task.is_mine && <Alert severity="info">งานนี้เป็นของผู้ประเมิน {task.evaluator_name} · คุณไม่ได้อยู่ในรายชื่อผู้ประเมิน จึงดูได้อย่างเดียว</Alert>}
      {submitted && <Alert severity="success" icon={<CheckCircleRoundedIcon />} sx={{ borderRadius: 2.5 }}>
        ส่งการประเมินแล้วเมื่อ {evaluationDate(task.response.submitted_at!)} ขอบคุณสำหรับความคิดเห็นของคุณ สามารถอ่านคำตอบย้อนหลังได้ด้านล่าง
      </Alert>}
      {!submitted && readOnly && task.is_mine && <Alert severity="warning">{!canManage ? 'คุณมีสิทธิ์ดูข้อมูลเท่านั้น' : schedule === 'upcoming' ? `เปิดให้ประเมินวันที่ ${evaluationDate(task.assignment.start_at)}` : 'พ้นกำหนดส่งแล้ว แบบประเมินนี้เปิดให้ดูรายละเอียดเท่านั้น'}</Alert>}

      <Card sx={{ display: { lg: 'none' }, p: 2, borderRadius: 2.5 }}>
        <Typography variant="body2" sx={{ mb: 1 }}>ข้อบังคับ {progress.requiredAnswered}/{progress.required} · {percent}%</Typography>
        <LinearProgress variant="determinate" value={percent} sx={{ borderRadius: 4, height: 6 }} />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>กำหนดส่ง {evaluationDate(task.assignment.due_at)} · ประมาณ {task.minutes} นาที</Typography>
      </Card>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 300px' }, gap: 3, alignItems: 'start' }}>
        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          <Card sx={softCard}>
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: 2, bgcolor: alpha(task.color, 0.1), color: task.color }}>
                  {task.target.type === 'group' ? <GroupsOutlinedIcon /> : <PersonOutlinedIcon />}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary">{task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'ผู้รับการประเมิน'}{task.target.code ? ` · ${task.target.code}` : ''}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{task.target.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{task.assignment.course}</Typography>
                </Box>
              </Stack>
            </CardContent>
          </Card>

          {showErrors && issues.length > 0 && <Alert severity="error" ref={errorRef}>
            <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.75 }}>ตรวจสอบคำตอบอีก {issues.length} ข้อก่อนส่ง</Typography>
            <Stack spacing={0.5}>
              {issues.map((issue, index) => <Button key={index} variant="link" size="sm" color={ACCENT.red} onClick={() => jumpToSection(issue.section)} style={{ justifyContent: 'flex-start', height: 'auto', whiteSpace: 'normal', textAlign: 'left' }}>{issue.label} — {issue.message}</Button>)}
            </Stack>
          </Alert>}

          <Box ref={formRef}>
            <FormRenderer draft={draft} formData={answers} onChange={setAnswers} readOnly={readOnly} />
          </Box>

          {/* จุดบันทึก/ส่งบนจอเล็ก — จอใหญ่ใช้แผงด้านขวาที่ติดตามการเลื่อน จึงมีปุ่มส่งที่เดียวต่อหน้าจอ */}
          <Card sx={(theme) => ({ ...softCard(theme), display: readOnly ? 'block' : { xs: 'block', lg: 'none' } })}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
                <Box>
                  <Typography sx={{ fontWeight: 700 }}>{submitted ? 'การประเมินเสร็จสมบูรณ์' : 'ตรวจสอบก่อนส่ง'}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>คำถามที่มี * จำเป็นต้องตอบ ส่วนคำถามอื่นสามารถเว้นได้</Typography>
                </Box>
                {!readOnly && <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}><Button variant="outlined" startIcon={SaveOutlinedIcon} loading={saving} onClick={() => void save(false)}>บันทึกร่าง</Button><Button startIcon={SendRoundedIcon} color={task.color} disabled={saving} onClick={requestSubmit}>ส่งการประเมิน</Button></Stack>}
                {readOnly && <Button variant="outlined" onClick={goBack}>กลับไปที่รายการ</Button>}
              </Stack>
            </CardContent>
          </Card>
        </Stack>

        <Stack spacing={2} sx={{ display: { xs: 'none', lg: 'flex' }, position: 'sticky', top: 88, gridColumn: 2 }}>
          <Card sx={softCard}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
                <AutoStoriesOutlinedIcon sx={{ color: task.color }} />
                <Typography sx={{ fontWeight: 700 }}>ภาพรวมการประเมิน</Typography>
              </Stack>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>{task.assignment.title}</Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary', mb: 2 }}>
                <ScheduleRoundedIcon sx={{ fontSize: 17 }} /><Typography variant="caption">ประมาณ {task.minutes} นาที · เวอร์ชัน {task.assignment.form_version.version_no}</Typography>
              </Stack>
              <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: task.color }}>{percent}<Typography component="span" sx={{ fontSize: 16 }}> %</Typography></Typography>
                <Typography variant="caption" color="text.secondary">ข้อบังคับ {progress.requiredAnswered}/{progress.required}</Typography>
              </Stack>
              <LinearProgress variant="determinate" value={percent} sx={{ my: 1.5, height: 7, borderRadius: 8, bgcolor: alpha(task.color, 0.1), '& .MuiLinearProgress-bar': { bgcolor: task.color } }} />
              <Typography variant="caption" color="text.secondary">ตอบทั้งหมด {progress.answered}/{progress.total} ข้อ</Typography>
              <Divider sx={{ my: 2 }} />
              <Stack spacing={0.75} component="nav" aria-label="ส่วนของแบบประเมิน">
                {draft.sections.map((part, index) => {
                  const values = sectionAnswers(answers, index);
                  const states = resolveConditions(draft, answers);
                  const activeFields = part.fields.filter((item) => { const state = states.get(item.field_code)!; return state.visible && state.enabled; });
                  const filled = activeFields.filter((item) => hasAnswer(values[item.field_code])).length;
                  const complete = activeFields.filter((item) => item.is_required).every((item) => hasAnswer(values[item.field_code]));
                  return <ButtonBase key={part.id} onClick={() => jumpToSection(index)} sx={{ p: 1.25, borderRadius: 2, textAlign: 'left', justifyContent: 'flex-start', gap: 1.25, bgcolor: complete ? alpha(ACCENT.green, 0.05) : 'action.hover', '&:hover': { bgcolor: alpha(task.color, 0.08) } }}>
                    <Avatar sx={{ width: 28, height: 28, fontSize: 13, bgcolor: complete ? alpha(ACCENT.green, 0.12) : alpha(task.color, 0.1), color: complete ? ACCENT.green : task.color }}>{complete ? <CheckCircleRoundedIcon sx={{ fontSize: 18 }} /> : index + 1}</Avatar>
                    <Box sx={{ flex: 1 }}><Typography variant="body2" sx={{ fontWeight: 600 }}>{part.label}</Typography><Typography variant="caption" color="text.secondary">ตอบ {filled}/{activeFields.length} ข้อ</Typography></Box>
                  </ButtonBase>;
                })}
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Typography variant="caption" color="text.secondary">กำหนดส่ง</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 2 }}>{evaluationDate(task.assignment.due_at)}</Typography>
              {!readOnly && <Stack spacing={1}>
                <Button fullWidth startIcon={SaveOutlinedIcon} variant="outlined" color={task.color} loading={saving} onClick={() => void save(false)}>บันทึกร่าง</Button>
                <Button fullWidth startIcon={SendRoundedIcon} color={task.color} disabled={saving} onClick={requestSubmit}>ส่งการประเมิน</Button>
                <Typography variant="caption" color={dirty ? 'warning.main' : 'text.secondary'} sx={{ textAlign: 'center' }} aria-live="polite">
                  {dirty ? 'มีคำตอบที่ยังไม่ได้บันทึก' : task.response.saved_at ? `บันทึกร่างล่าสุด ${evaluationDate(task.response.saved_at)}` : 'บันทึกร่างเพื่อกลับมาทำต่อ'}
                </Typography>
              </Stack>}
              {readOnly && <Chip label={submitted ? 'ส่งแล้ว · ดูคำตอบย้อนหลัง' : 'อ่านอย่างเดียว'} color={submitted ? ACCENT.green : ACCENT.slate} icon={LockOutlinedIcon} size="sm" />}
            </CardContent>
          </Card>
          <Typography variant="caption" color="text.secondary" sx={{ px: 1, display: { xs: 'none', lg: 'block' }, lineHeight: 1.8 }}>ตอบตามผลงานและประสบการณ์จริง คุณสามารถบันทึกร่างระหว่างทำได้ เมื่อส่งแล้วจะไม่สามารถแก้ไขคำตอบได้</Typography>
        </Stack>
      </Box>

      <Dialog open={confirmSubmit} onClose={() => setConfirmSubmit(false)} fullWidth maxWidth="xs" aria-labelledby="submit-evaluation-title">
        <DialogTitle id="submit-evaluation-title">พร้อมส่งการประเมินแล้ว?</DialogTitle>
        <DialogContent><Stack spacing={2}><Alert severity="success">ตอบข้อบังคับครบ {progress.required} ข้อแล้ว</Alert><Typography variant="body2">{task.target.code ? `${task.target.code} · ` : ''}{task.target.name}</Typography><Typography variant="body2" color="text.secondary">หลังส่งจะดูคำตอบได้อย่างเดียว ไม่สามารถแก้ไขได้อีก</Typography></Stack></DialogContent>
        <DialogActions sx={{ p: 2.5 }}><Button variant="ghost" disabled={saving} onClick={() => setConfirmSubmit(false)}>กลับไปตรวจสอบ</Button><Button disabled={readOnly} loading={saving} onClick={() => void save(true)} startIcon={SendRoundedIcon}>ยืนยันส่ง</Button></DialogActions>
      </Dialog>
      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)} fullWidth maxWidth="xs" aria-labelledby="leave-evaluation-title">
        <DialogTitle id="leave-evaluation-title">มีคำตอบที่ยังไม่ได้บันทึก</DialogTitle>
        <DialogContent>กลับไปบันทึกร่างก่อนออก เพื่อเก็บคำตอบไว้ทำต่อ</DialogContent>
        <DialogActions sx={{ p: 2 }}><Button variant="ghost" onClick={() => router.push(EVALUATIONS_PATH)}>ออกโดยไม่บันทึก</Button><Button onClick={() => setConfirmLeave(false)}>กลับไปทำต่อ</Button></DialogActions>
      </Dialog>
      <Snackbar open={Boolean(notice)} autoHideDuration={4000} onClose={() => setNotice('')} message={notice} />
    </Stack>
  );
}
