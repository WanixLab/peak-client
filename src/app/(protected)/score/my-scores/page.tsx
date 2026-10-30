'use client';

import * as React from 'react';
import AnswerResults from '@/components/score/AnswerResults';
import { Alert, Box, ButtonBase, Card, Collapse, Divider, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import QueryStatsOutlinedIcon from '@mui/icons-material/QueryStatsOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import PageHeader from '@/components/common/PageHeader';
import FilterBar from '@/components/common/FilterBar';
import Chip from '@/components/common/Chip';
import { PersonalScoreTrendChart } from '@/components/charts/ScoreReportApexCharts';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import { useScoreReport } from '@/components/score/useScoreReport';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  ASSIGNMENT_STATUS_META,
  EVALUATION_TYPE_META,
  assignmentsForTarget,
  evaluationTypeMeta,
  evaluatorName,
  isSubmitted,
  resultStateFor,
  targetInAssignment,
  targetsForUser,
  type AssignmentStatusCode,
  type EvaluationAssignmentReport,
  type EvaluationResultReport,
  type AssignmentTargetReport,
} from '@/data/scoreReport';

const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit',
});

interface TargetResultView {
  assignment: EvaluationAssignmentReport;
  target: AssignmentTargetReport;
  result?: EvaluationResultReport;
}

const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

function deadlineText(assignment: EvaluationAssignmentReport) {
  const due = new Date(assignment.due_at);
  if (assignment.status.code === 'CLOSED') return `ปิดเมื่อ ${dateFormat.format(due)}`;
  const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return `เลยกำหนด ${Math.abs(days)} วัน`;
  if (days === 0) return 'ครบกำหนดวันนี้';
  return `ครบกำหนดใน ${days} วัน`;
}

function Metric({ label, value, caption, color }: { label: string; value: React.ReactNode; caption: string; color: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>{label}</Typography>
      <Typography variant="h5" sx={{ mt: 0.35, fontWeight: 600, color, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      <Typography variant="caption" color="text.secondary">{caption}</Typography>
    </Box>
  );
}

function ResultCard({ view, expanded, onToggle }: { view: TargetResultView; expanded: boolean; onToggle: () => void }) {
  const { assignment, target, result } = view;
  const typeMeta = evaluationTypeMeta(assignment.evaluation_type);
  const assignmentMeta = ASSIGNMENT_STATUS_META[assignment.status.code as AssignmentStatusCode];
  const matches = assignment.matches.filter((match) => match.assignment_target_id === target.id);
  const submitted = matches.flatMap((match) => {
    const response = match.task.latest_response;
    return isSubmitted(response) ? [{ match, response }] : [];
  });
  const values = submitted.flatMap(({ response }) => response.score_percent == null ? [] : [response.score_percent]);
  const score = result?.score_percent ?? null;
  const resultColor = result?.is_passed === true ? ACCENT.green : result?.is_passed === false ? ACCENT.red : ACCENT.amber;
  const completion = matches.length ? Math.round((submitted.length / matches.length) * 100) : 0;

  return (
    <Card sx={(theme) => ({ ...softCard(theme), overflow: 'hidden' })}>
      <Box sx={{ display: 'flex' }}>
        <Box sx={{ width: 5, flexShrink: 0, bgcolor: resultColor }} />
        <Box sx={{ p: { xs: 2, sm: 2.5 }, width: '100%', minWidth: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ mb: 1, flexWrap: 'wrap' }}>
                <Chip size="sm" variant="soft" color={typeMeta.color} label={typeMeta.label} />
                <Chip size="sm" variant="outlined" color={assignmentMeta.color} label={assignmentMeta.label} />
                {assignment.is_anonymous && <Chip size="sm" variant="soft" icon={LockOutlinedIcon} color={ACCENT.slate} label="ไม่เปิดเผยผู้ประเมิน" />}
              </Stack>
              <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.35 }}>{assignment.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.45 }}>
                {assignment.course.course_code} · {assignment.course.name}
              </Typography>
            </Box>
            <Box sx={{ textAlign: { sm: 'right' }, minWidth: 112 }}>
              {score == null ? (
                <><Typography variant="h5" sx={{ fontWeight: 600, color: 'text.disabled' }}>{submitted.length === matches.length && matches.length > 0 ? 'ประเมินครบแล้ว' : submitted.length ? 'ได้รับผลบางส่วน' : 'รอผล'}</Typography><Typography variant="caption" color="text.secondary">{assignment.has_scoring ? 'รอคำนวณคะแนน' : 'แบบประเมินไม่มีคะแนน'}</Typography></>
              ) : (
                <>
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: { sm: 'flex-end' }, alignItems: 'baseline' }}>
                    <Typography variant="h3" sx={{ fontWeight: 600, lineHeight: 1, color: resultColor, fontVariantNumeric: 'tabular-nums' }}>{score.toFixed(1)}</Typography>
                    <Typography variant="body2" color="text.secondary">/ 100</Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ color: resultColor, fontWeight: 600 }}>{result?.is_passed === true ? 'ผ่านเกณฑ์' : result?.is_passed === false ? 'ไม่ผ่านเกณฑ์' : 'ไม่มีเกณฑ์ตัดสิน'}</Typography>
                </>
              )}
            </Box>
          </Stack>

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1.5, md: 3 }} sx={{ mt: 2.25, alignItems: { md: 'center' } }}>
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.65 }}>
                <Typography variant="caption" color="text.secondary">รับผลจากผู้ประเมิน</Typography>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>{submitted.length}/{matches.length} คน</Typography>
              </Stack>
              <LinearProgress variant="determinate" value={completion} sx={{ height: 7, borderRadius: 99, bgcolor: alpha(typeMeta.color, 0.12), '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: typeMeta.color } }} />
            </Box>
            <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}><CalendarMonthOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary' }} /><Typography variant="caption" color="text.secondary">{deadlineText(assignment)}</Typography></Stack>
              {result?.calculated_at && <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}><ScheduleOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary' }} /><Typography variant="caption" color="text.secondary">อัปเดต {dateTimeFormat.format(new Date(result.calculated_at))}</Typography></Stack>}
            </Stack>
          </Stack>

          <ButtonBase onClick={onToggle} sx={{ mt: 1.75, borderRadius: 1.5, color: typeMeta.color, fontWeight: 600, fontSize: 13, py: 0.5, px: 0.75, ml: -0.75 }}>
            {expanded ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียดผลประเมิน'}
            <ExpandMoreIcon sx={{ ml: 0.5, fontSize: 19, transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
          </ButtonBase>

          <Collapse in={expanded} unmountOnExit>
            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              {assignment.has_scoring && <Grid size={{ xs: 12, md: 4 }}>
                <Box sx={(theme) => ({ p: 1.75, borderRadius: 2, bgcolor: alpha(theme.palette.text.primary, 0.035), height: '100%' })}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>ภาพรวมคะแนน</Typography>
                  <Stack spacing={1.25} sx={{ mt: 1.25 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">คะแนนต่ำสุด</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? Math.min(...values).toFixed(1) : '—'}</Typography></Stack>
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">คะแนนเฉลี่ย</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? mean(values).toFixed(1) : '—'}</Typography></Stack>
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">คะแนนสูงสุด</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? Math.max(...values).toFixed(1) : '—'}</Typography></Stack>
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}><Typography variant="body2" color="text.secondary">ช่วงคะแนน</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>{values.length ? (Math.max(...values) - Math.min(...values)).toFixed(1) : '—'}</Typography></Stack>
                  </Stack>
                </Box>
              </Grid>}
              <Grid size={{ xs: 12, md: assignment.has_scoring ? 8 : 12 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>ผลจากผู้ประเมิน</Typography>
                <Stack spacing={1}>
                  {matches.map((match, index) => {
                    const response = match.task.latest_response;
                    const submitted = isSubmitted(response);
                    const hasScore = submitted && response.score_percent != null;
                    return (
                      <Stack key={match.id} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.15, border: '1px solid', borderColor: 'divider', borderRadius: 1.75 }}>
                        <Box sx={{ width: 30, height: 30, display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: alpha(submitted ? ACCENT.green : ACCENT.amber, 0.12), color: submitted ? ACCENT.green : ACCENT.amber }}>{submitted ? <CheckCircleOutlineIcon sx={{ fontSize: 18 }} /> : <ScheduleOutlinedIcon sx={{ fontSize: 18 }} />}</Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{evaluatorName(assignment, match, index)}</Typography>
                          <Typography variant="caption" color="text.secondary">{response?.submitted_at ? `ส่งเมื่อ ${dateTimeFormat.format(new Date(response.submitted_at))}` : match.task.status.name}</Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontWeight: 500, color: hasScore ? 'text.primary' : 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>{hasScore ? response.score_percent?.toFixed(1) : submitted ? 'ส่งแล้ว' : '—'}</Typography>
                      </Stack>
                    );
                  })}
                </Stack>
              </Grid>
            </Grid>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              ได้รับคำตอบที่ส่งแล้ว {submitted.length} คน · ส่งใหม่ได้ {assignment.can_resubmit ? `ไม่เกิน ${assignment.max_attempts} ครั้ง` : 'ไม่ได้'}
            </Typography>
            <AnswerResults assignment={assignment} matches={matches} />
          </Collapse>
        </Box>
      </Box>
    </Card>
  );
}

export default function MyScoresPage() {
  const { assignments, ready, loading, error } = useScoreReport('mine');
  const [selectedTargetId, setSelectedTargetId] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [courseId, setCourseId] = React.useState('all');
  const [evaluationType, setEvaluationType] = React.useState('all');
  const [status, setStatus] = React.useState('all');
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  // API ส่งมาเฉพาะผลของผู้ใช้และกลุ่มที่เป็นสมาชิกอยู่แล้ว
  const visibleTargets = targetsForUser(assignments);
  const target = visibleTargets.find((item) => item.entityId === selectedTargetId) ?? visibleTargets[0];
  const views: TargetResultView[] = (() => {
    if (!target) return [];
    return assignmentsForTarget(assignments, target.entityId).map((assignment) => {
      const assignmentTarget = targetInAssignment(assignment, target.entityId)!;
      return { assignment, target: assignmentTarget, result: assignment.results.find((result) => result.assignment_target_id === assignmentTarget.id) };
    });
  })();

  const courses = Array.from(new Map(views.map(({ assignment }) => [assignment.course.id, assignment.course])).values());
  const filteredViews = (() => {
    const query = search.trim().toLocaleLowerCase('th');
    return views.filter((view) => {
      const matches = view.assignment.matches.filter((match) => match.assignment_target_id === view.target.id);
      const resultState = resultStateFor(view.result, matches.filter((match) => isSubmitted(match.task.latest_response)).length, matches.length).toLowerCase();
      const haystack = `${view.assignment.title} ${view.assignment.course.course_code} ${view.assignment.course.name}`.toLocaleLowerCase('th');
      return (!query || haystack.includes(query)) && (courseId === 'all' || view.assignment.course.id === courseId) && (evaluationType === 'all' || view.assignment.evaluation_type === evaluationType) && (status === 'all' || resultState === status);
    });
  })();

  const summary = (() => {
    const results = views.flatMap((view) => view.result ? [view.result] : []);
    const scores = results.flatMap((result) => result.score_percent == null ? [] : [result.score_percent]);
    const allMatches = views.flatMap((view) => view.assignment.matches.filter((match) => match.assignment_target_id === view.target.id));
    const submitted = allMatches.filter((match) => isSubmitted(match.task.latest_response)).length;
    return { average: mean(scores), judged: results.filter((result) => result.is_passed != null).length, scored: scores.length, published: views.filter((view) => view.assignment.matches.some((match) => match.assignment_target_id === view.target.id && isSubmitted(match.task.latest_response))).length, passed: results.filter((result) => result.is_passed).length, completion: allMatches.length ? Math.round((submitted / allMatches.length) * 100) : 0 };
  })();

  const trend = views.flatMap((view) => view.result?.score_percent == null ? [] : [{ label: view.assignment.course.course_code, score: view.result.score_percent, date: view.result.calculated_at ?? view.assignment.due_at }]).sort((a, b) => a.date.localeCompare(b.date));
  const filtersActive = Boolean(search || courseId !== 'all' || evaluationType !== 'all' || status !== 'all');

  return (
    <Stack spacing={3}>
      <PageHeader eyebrow="MY PERFORMANCE" title="ผลการประเมินของฉัน" description="ติดตามผลการประเมินของคุณและกลุ่มที่คุณเป็นสมาชิก พร้อมดูความคืบหน้าและรายละเอียดจากผู้ประเมิน" icon={AssessmentOutlinedIcon} color="#312E81" gradientTo="#7C3AED" />
      <PageLoadingOverlay open={loading} title="กำลังโหลดผลการประเมิน" description="ระบบกำลังดึงผลการประเมินของคุณและกลุ่มที่เป็นสมาชิก" />
      {error && <Alert severity="error">{error}</Alert>}

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ alignItems: { md: 'center' } }}>
          <Box sx={{ minWidth: 180 }}><Typography variant="subtitle2" sx={{ fontWeight: 600 }}>กำลังดูผลของ</Typography><Typography variant="caption" color="text.secondary">เฉพาะตัวคุณและกลุ่มที่เป็นสมาชิก</Typography></Box>
          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 0.25, flex: 1 }}>
            {visibleTargets.map((item) => {
              const selected = item.entityId === target?.entityId;
              const Icon = item.type === 'GROUP' ? GroupsOutlinedIcon : PersonOutlineIcon;
              const color = item.type === 'GROUP' ? ACCENT.violet : ACCENT.blue;
              return (
                <ButtonBase key={item.entityId} onClick={() => setSelectedTargetId(item.entityId)} sx={{ flexShrink: 0, gap: 1, px: 1.5, py: 1.1, borderRadius: 2, border: '1px solid', borderColor: selected ? color : 'divider', bgcolor: selected ? alpha(color, 0.09) : 'transparent', color: selected ? color : 'text.primary', textAlign: 'left' }}>
                  <Icon sx={{ fontSize: 21 }} />
                  <Box><Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.2 }}>{item.type === 'STUDENT' ? 'ผลของฉัน' : item.name}</Typography><Typography variant="caption" sx={{ color: selected ? 'inherit' : 'text.secondary' }}>{item.type === 'STUDENT' ? item.code : `กลุ่ม ${item.code}`}</Typography></Box>
                </ButtonBase>
              );
            })}
          </Stack>
          <Chip size="sm" variant="soft" icon={LockOutlinedIcon} color={ACCENT.green} label="จำกัดตามสมาชิก" />
        </Stack>
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 }, height: '100%' })}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>แนวโน้มคะแนน</Typography><Typography variant="body2" color="text.secondary">คะแนนที่ประกาศแล้ว เรียงตามช่วงเวลา</Typography></Box><QueryStatsOutlinedIcon sx={{ color: ACCENT.violet }} /></Stack>
            {trend.length ? <PersonalScoreTrendChart data={trend.map(({ label, score }) => ({ label, score }))} /> : <Box sx={{ height: 220, display: 'grid', placeItems: 'center' }}><Typography color="text.secondary">ยังไม่มีคะแนนสำหรับสร้างแนวโน้ม</Typography></Box>}
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 }, height: '100%' })}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}><Box><Typography variant="h6" sx={{ fontWeight: 600 }}>สรุปภาพรวม</Typography><Typography variant="body2" color="text.secondary">คำนวณตามขอบเขตที่เลือก</Typography></Box><InsightsOutlinedIcon sx={{ color: ACCENT.blue }} /></Stack>
            <Grid container spacing={2.25} sx={{ mt: 0.5 }}>
              <Grid size={6}><Metric label="คะแนนเฉลี่ย" value={summary.scored ? summary.average.toFixed(1) : '—'} caption={`${summary.scored} ผลที่มีคะแนน · ${summary.published} งานมีคำตอบแล้ว`} color={ACCENT.violet} /></Grid>
              <Grid size={6}><Metric label="ผ่านเกณฑ์" value={summary.judged ? `${summary.passed}/${summary.judged}` : '—'} caption="เฉพาะผลที่มีเกณฑ์ตัดสิน" color={ACCENT.green} /></Grid>
              <Grid size={6}><Metric label="การตอบกลับ" value={`${summary.completion}%`} caption="สัดส่วนผู้ประเมินที่ส่งแล้ว" color={ACCENT.blue} /></Grid>
              <Grid size={6}><Metric label="งานทั้งหมด" value={views.length} caption="ในขอบเขตที่กำลังดู" color={ACCENT.amber} /></Grid>
            </Grid>
            <Divider sx={{ my: 2 }} />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><CheckCircleOutlineIcon sx={{ fontSize: 19, color: ACCENT.green }} /><Typography variant="body2" color="text.secondary">ดูคะแนนต่ำสุด–เฉลี่ย–สูงสุด ช่วงคะแนน และสถานะผู้ประเมินได้ในแต่ละรายการ</Typography></Stack>
          </Card>
        </Grid>
      </Grid>

      <Box><Typography variant="h6" sx={{ fontWeight: 600 }}>รายการผลประเมิน</Typography><Typography variant="body2" color="text.secondary">ค้นหาและเปิดดูที่มาของคะแนนแต่ละรายการ</Typography></Box>
      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่องาน รหัสวิชา หรือชื่อวิชา…' }}
        filters={[
          { key: 'course', label: 'วิชา', value: courseId, onChange: setCourseId, minWidth: 180, options: [{ value: 'all', label: 'ทุกวิชา' }, ...courses.map((course) => ({ value: course.id, label: `${course.course_code} — ${course.name}` }))] },
          { key: 'type', label: 'รูปแบบ', value: evaluationType, onChange: setEvaluationType, minWidth: 155, options: [{ value: 'all', label: 'ทุกรูปแบบ' }, ...Object.entries(EVALUATION_TYPE_META).map(([value, meta]) => ({ value, label: meta.label }))] },
          { key: 'result', label: 'ผลลัพธ์', value: status, onChange: setStatus, minWidth: 140, options: [{ value: 'all', label: 'ทุกผลลัพธ์' }, { value: 'passed', label: 'ผ่านเกณฑ์' }, { value: 'failed', label: 'ไม่ผ่านเกณฑ์' }, { value: 'completed', label: 'ประเมินครบแล้ว' }, { value: 'partial', label: 'ได้รับผลบางส่วน' }, { value: 'pending', label: 'รอผล' }] },
        ]}
        active={filtersActive}
        onReset={() => { setSearch(''); setCourseId('all'); setEvaluationType('all'); setStatus('all'); }}
      />

      <Stack spacing={1.5}>
        {filteredViews.map((view) => <ResultCard key={view.assignment.id} view={view} expanded={expandedId === view.assignment.id} onToggle={() => setExpandedId((current) => current === view.assignment.id ? null : view.assignment.id)} />)}
        {ready && !filteredViews.length && <Card sx={(theme) => ({ ...softCard(theme), py: 7, textAlign: 'center' })}><AssessmentOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled' }} /><Typography sx={{ mt: 1, fontWeight: 600 }}>{views.length ? 'ไม่พบผลประเมิน' : 'ยังไม่มีผลการประเมิน'}</Typography><Typography variant="body2" color="text.secondary">{views.length ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'เมื่อคุณหรือกลุ่มของคุณถูกประเมิน ผลจะแสดงที่นี่'}</Typography></Card>}
      </Stack>
    </Stack>
  );
}
