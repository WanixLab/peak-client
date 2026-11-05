'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Avatar, Box, ButtonBase, Card, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid, LinearProgress, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AnalyticsOutlinedIcon from '@mui/icons-material/AnalyticsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Chip from '@/components/common/Chip';
import FilterBar from '@/components/common/FilterBar';
import AnswerResults from '@/components/score/AnswerResults';
import { RESULT_STATE_META, toRows } from '@/components/score/scoreResultRows';
import * as viewScoreService from '@/services/viewScoreService';
import { errorMessage } from '@/utils/errorMessage';
import type { ReportAssignmentDto } from '@/models';
import { answerText, evaluationTypeMeta, evaluatorName, fromReportAssignment, isSubmitted } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
const dateTimeFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

/** One evaluated student or group in one assignment — opened from a row of score/view-scores. */
export default function ScoreResultDetailPage() {
  const { id } = useParams<{ id: string }>();
  const targetId = decodeURIComponent(id);
  const router = useRouter();
  // ดึงเฉพาะผู้ถูกประเมินรายการนี้ ไม่โหลดรายงานทั้งหมด
  const [loaded, setLoaded] = React.useState<{ id: string; assignments: ReportAssignmentDto[]; error: string } | null>(null);
  React.useEffect(() => {
    let active = true;
    viewScoreService.getReportOf(targetId)
      .then((data) => { if (active) setLoaded({ id: targetId, assignments: data.assignments, error: '' }); })
      .catch((err: unknown) => { if (active) setLoaded({ id: targetId, assignments: [], error: errorMessage(err, 'โหลดผลการประเมินไม่สำเร็จ') }); });
    return () => { active = false; };
  }, [targetId]);
  const current = loaded?.id === targetId ? loaded : null;
  const reportAssignments = React.useMemo(() => current?.assignments ?? [], [current]);
  const loading = current === null;
  const error = current?.error ?? '';
  const [search, setSearch] = React.useState('');
  const [evaluatorId, setEvaluatorId] = React.useState('all');
  const [status, setStatus] = React.useState('all');

  const assignments = React.useMemo(() => reportAssignments.map(fromReportAssignment), [reportAssignments]);
  const row = React.useMemo(() => toRows(assignments).find((item) => item.target.id === targetId), [assignments, targetId]);

  const back = () => router.push('/score/view-scores');
  // same header as the other detail pages — title, then "กลับหน้ารายการ" on the right
  const header = (
    <PageHeader
      eyebrow="วิเคราะห์คะแนน"
      title="รายละเอียดผลการประเมิน"
      description="คะแนน ความคืบหน้าผู้ประเมิน และคำตอบรายข้อของผู้ถูกประเมินในงานนี้"
      icon={AnalyticsOutlinedIcon}
      gradientTo={ACCENT.violet}
      actions={<Button variant="soft" color="#ffffff" startIcon={ArrowBackRoundedIcon} onClick={back} data-testid="view-score-detail-back-button">กลับหน้ารายการ</Button>}
    />
  );

  // first load: page skeleton, like the other pages
  if (loading && !row) return <PageSkeleton variant="detail" />;

  if (!row) {
    return (
      <Stack spacing={2.5}>
        {header}
        {error && <Alert severity="error">{error}</Alert>}
        <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, textAlign: 'center' })}>
          <Typography sx={{ fontWeight: 600 }}>ไม่พบผลการประเมินนี้</Typography>
          <Typography variant="body2" color="text.secondary">อาจถูกลบไปแล้ว ลองกลับไปเลือกจากตารางอีกครั้ง</Typography>
        </Card>
      </Stack>
    );
  }

  const { assignment, target, matches, result } = row;
  const state = RESULT_STATE_META[row.resultState];
  const values = matches.flatMap((match) => !isSubmitted(match.task.latest_response) || match.task.latest_response.score_percent == null ? [] : [match.task.latest_response.score_percent]);
  const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const completion = row.evaluatorCount ? Math.round((row.submittedCount / row.evaluatorCount) * 100) : 0;

  // filters: evaluator, submission status, and a search over questions and answers
  const query = search.trim().toLocaleLowerCase('th');
  const shownMatches = matches.filter((match) => (evaluatorId === 'all' || match.id === evaluatorId)
    && (status === 'all' || (status === 'submitted') === isSubmitted(match.task.latest_response)));
  const shownFields = !query ? assignment.fields : assignment.fields.filter((field) => field.label.toLocaleLowerCase('th').includes(query)
    || shownMatches.some((match) => {
      const response = match.task.latest_response;
      const value = isSubmitted(response) ? response.answers.find((answer) => answer.field_id === field.id)?.value ?? null : null;
      return value != null && answerText(field, value).toLocaleLowerCase('th').includes(query);
    }));
  const filtersActive = Boolean(search || evaluatorId !== 'all' || status !== 'all');

  return (
    <Stack spacing={2.5}>
      {header}

      {/* who and what */}
      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
        <Stack direction="row" spacing={1.75} sx={{ alignItems: 'flex-start' }}>
          <Box sx={{ width: 48, height: 48, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: alpha(target.target_type === 'GROUP' ? ACCENT.violet : ACCENT.blue, 0.1), color: target.target_type === 'GROUP' ? ACCENT.violet : ACCENT.blue }}>
            {target.target_type === 'GROUP' ? <GroupsOutlinedIcon /> : <PersonOutlineIcon />}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="h5" sx={{ fontWeight: 700 }}>{target.name}</Typography>
            <Typography color="text.secondary">{target.target_type === 'GROUP' ? 'กลุ่ม' : `รายบุคคล · ${target.code}`} · {assignment.course.course_code} {assignment.course.name}</Typography>
            <Typography sx={{ mt: 0.5, fontWeight: 500 }}>{assignment.title}</Typography>
          </Box>
          <Chip size="sm" variant="soft" color={state.color} label={state.label} />
        </Stack>
        <Divider sx={{ my: 2 }} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">รูปแบบ</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{evaluationTypeMeta(assignment.evaluation_type).label}</Typography></Grid>
          <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">กำหนดส่ง</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{dateFormat.format(new Date(assignment.due_at))}</Typography></Grid>
          <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">การเปิดเผย</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{assignment.is_anonymous ? 'ไม่เปิดเผยผู้ประเมิน' : 'แสดงชื่อผู้ประเมิน'}</Typography></Grid>
          <Grid size={{ xs: 6, md: 3 }}><Typography variant="caption" color="text.secondary">คำนวณล่าสุด</Typography><Typography variant="body2" sx={{ mt: 0.35, fontWeight: 500 }}>{result?.calculated_at ? dateTimeFormat.format(new Date(result.calculated_at)) : 'ยังไม่คำนวณ'}</Typography></Grid>
        </Grid>
      </Card>

      {/* team members — only for a group; a few shown, the rest in a searchable dialog */}
      {target.target_type === 'GROUP' && <TeamMembersCard members={target.members ?? []} teamName={target.name} />}

      {/* score + evaluator progress */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5, height: '100%' })}>
            <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 600 }}>ผลที่บันทึกในระบบ</Typography>
            <Typography variant={assignment.has_scoring ? 'h2' : 'h5'} sx={{ mt: 0.75, fontWeight: 600, color: state.color, fontVariantNumeric: 'tabular-nums' }}>{row.score == null ? (assignment.has_scoring ? '—' : 'ไม่มีคะแนน') : row.score.toFixed(1)}</Typography>
            <Typography variant="body2" sx={{ color: state.color, fontWeight: 600 }}>{state.label}{assignment.pass_threshold != null ? ` · เกณฑ์ ${assignment.pass_threshold}%` : ''}</Typography>
            <Divider sx={{ my: 2 }} />
            {assignment.has_scoring && <Stack spacing={1.2}>
              {[['คะแนนต่ำสุด', values.length ? Math.min(...values) : null], ['คะแนนเฉลี่ย', values.length ? average : null], ['คะแนนสูงสุด', values.length ? Math.max(...values) : null], ['ช่วงคะแนน', values.length ? Math.max(...values) - Math.min(...values) : null]].map(([label, value]) => (
                <Stack key={label as string} direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">{label}</Typography><Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{value == null ? '—' : (value as number).toFixed(1)}</Typography></Stack>
              ))}
            </Stack>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5, height: '100%' })}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}><Box><Typography variant="subtitle1" sx={{ fontWeight: 600 }}>ความคืบหน้าผู้ประเมิน</Typography><Typography variant="caption" color="text.secondary">ส่งแล้ว {row.submittedCount} จาก {row.evaluatorCount} คน</Typography></Box><Typography variant="h6" sx={{ fontWeight: 600, color: ACCENT.violet }}>{completion}%</Typography></Stack>
            <LinearProgress variant="determinate" value={completion} sx={{ mt: 1.25, height: 8, borderRadius: 99, bgcolor: alpha(ACCENT.violet, 0.1), '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: ACCENT.violet } }} />
          </Card>
        </Grid>
      </Grid>

      {/* filters for the evaluators and answers below */}
      <FilterBar
        testId="view-score-detail"
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาคำถามหรือคำตอบ…' }}
        filters={[
          { key: 'evaluator', label: 'ผู้ประเมิน', value: evaluatorId, onChange: setEvaluatorId, minWidth: 200, options: [{ value: 'all', label: 'ผู้ประเมินทั้งหมด' }, ...matches.map((match, index) => ({ value: match.id, label: evaluatorName(assignment, match, index) }))] },
          { key: 'status', label: 'สถานะ', value: status, onChange: setStatus, minWidth: 150, options: [{ value: 'all', label: 'ทุกสถานะ' }, { value: 'submitted', label: 'ส่งแล้ว' }, { value: 'pending', label: 'ยังไม่ส่ง' }] },
        ]}
        active={filtersActive}
        onReset={() => { setSearch(''); setEvaluatorId('all'); setStatus('all'); }}
      />

      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5 })}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.25 }}>ผู้ประเมิน ({shownMatches.length})</Typography>
        <Stack spacing={1}>
          {shownMatches.map((match) => {
            const index = matches.indexOf(match);
            const response = match.task.latest_response;
            const submitted = isSubmitted(response);
            const hasScore = submitted && response.score_percent != null;
            const tone = submitted ? ACCENT.green : ACCENT.amber;
            return (
              <Stack key={match.id} data-testid="view-score-detail-evaluator-row" direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.25, borderRadius: 1.75, border: '1px solid', borderColor: 'divider' }}>
                <Box sx={{ width: 32, height: 32, flexShrink: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', bgcolor: alpha(tone, 0.11), color: tone }}>{submitted ? <CheckCircleOutlineIcon sx={{ fontSize: 18 }} /> : <HourglassBottomOutlinedIcon sx={{ fontSize: 18 }} />}</Box>
                <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{evaluatorName(assignment, match, index)}</Typography><Typography variant="caption" color="text.secondary">{response?.submitted_at ? `ส่ง ${dateTimeFormat.format(new Date(response.submitted_at))}${response.attempt_no > 1 ? ` · ส่งครั้งที่ ${response.attempt_no}` : ''}` : match.task.status.name}</Typography></Box>
                <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: hasScore ? 'text.primary' : 'text.disabled' }}>{hasScore ? `${response.score_percent?.toFixed(1)}%` : submitted ? 'ส่งแล้ว' : 'ยังไม่ส่ง'}</Typography>
              </Stack>
            );
          })}
          {!shownMatches.length && <Typography color="text.secondary">ไม่มีผู้ประเมินตามตัวกรอง</Typography>}
        </Stack>
      </Card>

      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5, pt: 0.5 })}>
        {shownFields.length
          ? <AnswerResults assignment={{ ...assignment, fields: shownFields }} matches={shownMatches} testId="view-score-detail-answers" />
          : <Typography color="text.secondary" sx={{ pt: 2 }}>ไม่พบคำถามหรือคำตอบที่ตรงกับ “{search}”</Typography>}
      </Card>
    </Stack>
  );
}

type TeamMember = NonNullable<NonNullable<ReturnType<typeof toRows>[number]['target']['members']>>[number];
/** Members shown on the card before "ดูทั้งหมด" — two rows on a wide screen. */
const MEMBERS_PREVIEW = 6;
const isLeader = (member: TeamMember) => Boolean(member.role && /หัวหน้า/.test(member.role));

function MemberRow({ member }: { member: TeamMember }) {
  return (
    <Stack data-testid="view-score-detail-member-row" direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.25, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%', minWidth: 0 }}>
      <Avatar sx={{ width: 34, height: 34, fontSize: 14, bgcolor: alpha(ACCENT.blue, 0.12), color: ACCENT.blue }}>{member.name.charAt(0)}</Avatar>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{member.name}</Typography>
          {isLeader(member) && <Chip size="sm" variant="soft" color={ACCENT.violet} label={member.role!} />}
        </Stack>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{[member.student_code, member.position].filter(Boolean).join(' · ') || '—'}</Typography>
      </Box>
    </Stack>
  );
}

/** Who is in the team: leader first, the first 6 on the card, everyone (with search) in a dialog. */
function TeamMembersCard({ members, teamName }: { members: TeamMember[]; teamName: string }) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const sorted = [...members].sort((a, b) => Number(isLeader(b)) - Number(isLeader(a)));
  const q = query.trim().toLocaleLowerCase('th');
  const found = sorted.filter((m) => !q || `${m.name} ${m.student_code ?? ''} ${m.position ?? ''}`.toLocaleLowerCase('th').includes(q));
  const more = sorted.length - MEMBERS_PREVIEW;

  return (
    <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5 })}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
        <GroupsOutlinedIcon sx={{ color: ACCENT.violet }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>สมาชิกในทีม</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>· {members.length} คน</Typography>
      </Stack>
      {members.length ? (
        <Grid container spacing={1.25}>
          {sorted.slice(0, MEMBERS_PREVIEW).map((member) => <Grid key={member.user_id} size={{ xs: 12, sm: 6, md: 4 }}><MemberRow member={member} /></Grid>)}
        </Grid>
      ) : (
        <Typography variant="body2" color="text.secondary">ยังไม่มีข้อมูลสมาชิก</Typography>
      )}
      {more > 0 && (
        <ButtonBase onClick={() => setOpen(true)} data-testid="view-score-detail-members-show-all-button" sx={{ mt: 1.25, width: '100%', justifyContent: 'center', borderRadius: 2, color: ACCENT.violet, fontWeight: 600, fontSize: 13.5, py: 0.9, bgcolor: alpha(ACCENT.violet, 0.06), '&:hover': { bgcolor: alpha(ACCENT.violet, 0.11) } }}>
          ดูสมาชิกทั้งหมด
        </ButtonBase>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} data-testid="view-score-detail-members-dialog" maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
        <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>สมาชิกทีม {teamName} <Typography component="span" color="text.secondary">· {members.length} คน</Typography></DialogTitle>
        <DialogContent>
          <TextField fullWidth size="small" autoFocus placeholder="ค้นหาชื่อ รหัสนักศึกษา หรือตำแหน่ง…" value={query} onChange={(event) => setQuery(event.target.value)} slotProps={{ htmlInput: { 'data-testid': 'view-score-detail-members-search-input' } }} sx={{ mt: 1, mb: 1.5 }} />
          <Stack spacing={1} sx={{ maxHeight: 420, overflowY: 'auto', pr: 0.5 }}>
            {found.map((member) => <MemberRow key={member.user_id} member={member} />)}
            {!found.length && <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>ไม่พบสมาชิกที่ค้นหา</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button variant="solid" color={ACCENT.red} onClick={() => setOpen(false)} data-testid="view-score-detail-members-close-button">ปิด</Button></DialogActions>
      </Dialog>
    </Card>
  );
}
