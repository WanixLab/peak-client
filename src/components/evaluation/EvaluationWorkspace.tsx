'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert, Avatar, Box, Card, CardContent, Dialog, DialogActions,
  DialogContent, DialogTitle, Divider, LinearProgress, Snackbar, Stack, Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import EditNoteRoundedIcon from '@mui/icons-material/EditNoteRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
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
  const formRef = React.useRef<HTMLDivElement>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);
  // ส่งซ้ำ: กด "แก้ไขและส่งใหม่" แล้วแก้คำตอบชุดเดิมได้ — บันทึกครั้งแรกจะสร้าง attempt ใหม่ที่ server
  const [editing, setEditing] = React.useState(false);
  const [confirmResubmit, setConfirmResubmit] = React.useState(false);
  // ส่งแล้ว: หน้าสรุปแบบ Google Forms เป็นค่าเริ่มต้น กด "ดูคำตอบที่ส่ง" เพื่อเปิดฟอร์มแบบอ่านอย่างเดียว
  const [viewAnswers, setViewAnswers] = React.useState(false);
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
    try {
      await onSave(task.id, answers, submit, levels);
      setSavedAnswers(answers);
      setSavedLevels(levels);
      setSaveError('');
      setConfirmSubmit(false);
      setNotice(submit ? 'ส่งการประเมินเรียบร้อยแล้ว' : 'บันทึกร่างเรียบร้อยแล้ว');
      setEditing(false);
      if (submit) { setViewAnswers(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    } catch (error) {
      setConfirmSubmit(false);
      setSaveError(error instanceof Error ? error.message : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setSaving(false);
    }
  };

  return (
    // ทั้งหน้าเป็นคอลัมน์เดียวเต็มความกว้างของพื้นที่เนื้อหา
    <Stack spacing={2.5} sx={{ pb: 3, width: '100%' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
        <Button variant="ghost" startIcon={ArrowBackRoundedIcon} onClick={goBack}>{backLabel}</Button>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
          <Chip label={task.category} color={task.color} />
          <Chip label={locked ? 'ส่งแล้ว' : readOnly ? 'ดูรายละเอียด' : resubmitDraft ? `กำลังแก้ไข · ครั้งที่ ${nextAttempt}` : 'กำลังประเมิน'} color={locked ? ACCENT.green : ACCENT.slate} icon={locked ? CheckCircleRoundedIcon : readOnly ? LockOutlinedIcon : AutoStoriesOutlinedIcon} />
        </Stack>
      </Stack>

      {(loadError || saveError) && <Alert severity="error">{saveError || loadError}</Alert>}
      {!task.is_mine && <Alert severity="info">งานนี้เป็นของผู้ประเมิน {task.evaluator_name} · คุณไม่ได้อยู่ในรายชื่อผู้ประเมิน จึงดูได้อย่างเดียว</Alert>}
      {resubmitDraft && !readOnly && <Alert
        severity="info"
        sx={{ borderRadius: RADIUS.card, alignItems: 'center' }}
        action={editing ? <Button size="sm" variant="ghost" disabled={saving} onClick={() => { setAnswers(savedAnswers); setLevels(savedLevels); setEditing(false); }}>ยกเลิกการแก้ไข</Button> : undefined}
      >
        กำลังแก้ไขเพื่อส่งครั้งที่ {nextAttempt} จาก {task.assignment.max_attempts} ครั้ง — ผลคะแนนยังใช้คำตอบที่ส่งครั้งล่าสุดจนกว่าคุณจะกดส่งอีกครั้ง
      </Alert>}
      {!locked && !resubmitDraft && readOnly && task.is_mine && <Alert severity="warning">{!canManage ? 'คุณมีสิทธิ์ดูข้อมูลเท่านั้น' : schedule === 'upcoming' ? `เปิดให้ประเมินวันที่ ${evaluationDate(task.assignment.start_at)}` : 'พ้นกำหนดส่งแล้ว แบบประเมินนี้เปิดให้ดูรายละเอียดเท่านั้น'}</Alert>}

      {/* ส่งแล้ว: หน้ายืนยันแบบ Google Forms — กดดูคำตอบที่ส่งได้ */}
      {locked && !viewAnswers && <Card sx={(theme) => ({ ...softCard(theme), borderTop: `8px solid ${task.color}` })}>
        <CardContent sx={{ p: { xs: 3, sm: 4 }, '&:last-child': { pb: { xs: 3, sm: 4 } } }}>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{task.assignment.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{task.assignment.course} · {task.target.code ? `${task.target.code} · ` : ''}{task.target.name}</Typography>
            </Box>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <CheckCircleRoundedIcon sx={{ color: ACCENT.green, fontSize: 28 }} />
              <Box>
                <Typography sx={{ fontWeight: 600 }}>บันทึกการประเมินของคุณแล้ว</Typography>
                <Typography variant="body2" color="text.secondary">ส่งเมื่อ {evaluationDate(task.response.submitted_at!)}{task.response.attempt_no > 1 ? ` · ครั้งที่ ${task.response.attempt_no}` : ''}</Typography>
              </Box>
            </Stack>
            <Divider />
            <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
              {resubmittable && <Box>
                <Button variant="link" color={task.color} startIcon={EditNoteRoundedIcon} onClick={() => setConfirmResubmit(true)} style={{ fontSize: 15, fontWeight: 600 }}>ส่งการประเมินใหม่</Button>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', pl: 0.5 }}>ส่งได้อีก {left} ครั้ง ภายใน {evaluationDate(task.assignment.due_at)}</Typography>
              </Box>}
              {task.assignment.can_resubmit && task.is_mine && left === 0 && <Typography variant="body2" color="text.secondary">ส่งครบ {task.assignment.max_attempts} ครั้งแล้ว ไม่สามารถส่งใหม่ได้อีก</Typography>}
              <Button variant="link" color={task.color} startIcon={VisibilityOutlinedIcon} onClick={() => setViewAnswers(true)} style={{ fontSize: 15, fontWeight: 600 }}>ดูคำตอบที่ส่ง</Button>
              <Button variant="link" color={ACCENT.slate} startIcon={ArrowBackRoundedIcon} onClick={() => router.push(backPath)} style={{ fontSize: 15, fontWeight: 600 }}>กลับไปที่รายการ</Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>}

      {/* ระหว่างทำ: แค่เส้นความคืบหน้าบาง ๆ ติดด้านบน — ปุ่มบันทึก/ส่งอยู่ท้ายฟอร์ม */}
      {!locked && <Box sx={{ position: 'sticky', top: { xs: 64, md: 76 }, zIndex: 5, py: 0.75, bgcolor: 'background.default' }}>
        <LinearProgress
          variant="determinate"
          value={percent}
          aria-label={`ความคืบหน้า ${percent}%`}
          sx={{ height: 6, borderRadius: 8, bgcolor: alpha(task.color, 0.12), '& .MuiLinearProgress-bar': { bgcolor: task.color, borderRadius: 8 } }}
        />
      </Box>}

      {(!locked || viewAnswers) && <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          <Card sx={softCard}>
            <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Avatar variant="rounded" sx={{ width: 52, height: 52, borderRadius: RADIUS.card, bgcolor: alpha(task.color, 0.1), color: task.color }}>
                  {task.target.type === 'group' ? <GroupsOutlinedIcon /> : <PersonOutlinedIcon />}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary">{task.target.type === 'group' ? 'กลุ่มที่รับการประเมิน' : 'ผู้รับการประเมิน'}{task.target.code ? ` · ${task.target.code}` : ''}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>{task.target.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{task.assignment.course}</Typography>
                </Box>
              </Stack>
              {task.target.type === 'group' && task.target.members && <>
                <Divider sx={{ my: 2 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>สมาชิกในทีม ({task.target.members.length} คน)</Typography>
                <TeamMembers members={task.target.members} />
              </>}
            </CardContent>
          </Card>

          {showErrors && blocked && <Alert severity="error" ref={errorRef}>
            <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.75 }}>ตรวจสอบอีก {issues.length + missingLevels.length} ข้อก่อนส่ง</Typography>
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
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', px: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              {readOnly ? (locked ? 'นี่คือคำตอบที่ส่งไปแล้ว' : 'แบบประเมินนี้เปิดให้ดูอย่างเดียว') : 'คำถามที่มี * จำเป็นต้องตอบ ส่วนคำถามอื่นเว้นได้'}
            </Typography>
            {!readOnly && <Stack direction="row" spacing={1}>
              <Button variant="outlined" color={task.color} startIcon={SaveOutlinedIcon} loading={saving} onClick={() => void save(false)}>บันทึกร่าง</Button>
              <Button color={task.color} startIcon={SendRoundedIcon} disabled={saving} onClick={requestSubmit}>ส่งการประเมิน</Button>
            </Stack>}
            {readOnly && locked && <Button variant="outlined" color={task.color} startIcon={ArrowBackRoundedIcon} onClick={() => { setViewAnswers(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>กลับไปหน้าสรุป</Button>}
            {readOnly && !locked && <Button variant="outlined" onClick={goBack}>กลับไปที่รายการ</Button>}
          </Stack>
        </Stack>}

      <Dialog open={confirmSubmit} onClose={() => setConfirmSubmit(false)} fullWidth maxWidth="xs" aria-labelledby="submit-evaluation-title">
        <DialogTitle id="submit-evaluation-title">{unscored.length ? 'คุณยังให้คะแนนไม่ครบทุกข้อ' : 'พร้อมส่งการประเมินแล้ว?'}</DialogTitle>
        <DialogContent><Stack spacing={2}>
          {unscored.length ? <Alert severity="warning">
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.75 }}>ยังไม่ได้ให้คะแนน {unscored.length} ข้อ — ถ้าส่งเลย ข้อเหล่านี้จะนับเป็น 0 คะแนน</Typography>
            <Stack component="ul" spacing={0.25} sx={{ m: 0, pl: 2.5 }}>
              {unscored.map((item, index) => <Typography key={index} component="li" variant="body2">{item.label}</Typography>)}
            </Stack>
          </Alert> : <Alert severity="success">{progress.required ? `ตอบข้อบังคับครบ ${progress.required} ข้อแล้ว` : 'ให้คะแนนครบทุกข้อแล้ว'}</Alert>}
          {resubmitDraft && <Alert severity="warning">นี่คือการส่งครั้งที่ {nextAttempt} — คะแนนที่{task.target.type === 'group' ? 'ทีม' : 'นักศึกษา'}เห็นจะถูกแทนที่ด้วยคะแนนจากคำตอบนี้</Alert>}
          <Typography variant="body2">{task.target.code ? `${task.target.code} · ` : ''}{task.target.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {task.assignment.can_resubmit && task.submitted_count + 1 < task.assignment.max_attempts
              ? `หลังส่งยังแก้ไขและส่งใหม่ได้อีก ${task.assignment.max_attempts - task.submitted_count - 1} ครั้ง`
              : 'หลังส่งจะดูคำตอบได้อย่างเดียว ไม่สามารถแก้ไขได้อีก'}
          </Typography>
        </Stack></DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          {unscored.length
            ? <Button variant="ghost" disabled={saving} onClick={() => { setConfirmSubmit(false); jumpToSection(unscored[0].section); }}>กลับไปให้คะแนนให้ครบ</Button>
            : <Button variant="ghost" disabled={saving} onClick={() => setConfirmSubmit(false)}>กลับไปตรวจสอบ</Button>}
          <Button disabled={readOnly} loading={saving} onClick={() => void save(true)} startIcon={SendRoundedIcon}>{unscored.length ? 'ส่งเลย' : 'ยืนยันส่ง'}</Button>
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
          <Typography variant="body2">{task.target.code ? `${task.target.code} · ` : ''}{task.target.name}</Typography>
          <Typography variant="body2" color="text.secondary">
            คำตอบเดิมจะถูกโหลดมาให้แก้ไข ถ้ายังไม่กดส่ง ผลคะแนนจะยังใช้คำตอบครั้งก่อน · ส่งใหม่ได้อีก {left} ครั้ง
          </Typography>
        </Stack></DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button variant="ghost" onClick={() => setConfirmResubmit(false)}>ยกเลิก</Button>
          <Button color={task.color} startIcon={EditNoteRoundedIcon} onClick={() => { setConfirmResubmit(false); setViewAnswers(false); setEditing(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>เริ่มแก้ไข</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={confirmLeave} onClose={() => setConfirmLeave(false)} fullWidth maxWidth="xs" aria-labelledby="leave-evaluation-title">
        <DialogTitle id="leave-evaluation-title">มีคำตอบที่ยังไม่ได้บันทึก</DialogTitle>
        <DialogContent>กลับไปบันทึกร่างก่อนออก เพื่อเก็บคำตอบไว้ทำต่อ</DialogContent>
        <DialogActions sx={{ p: 2 }}><Button variant="ghost" onClick={() => router.push(backPath)}>ออกโดยไม่บันทึก</Button><Button onClick={() => setConfirmLeave(false)}>กลับไปทำต่อ</Button></DialogActions>
      </Dialog>
      <Snackbar open={Boolean(notice)} autoHideDuration={4000} onClose={() => setNotice('')} message={notice} />
    </Stack>
  );
}
