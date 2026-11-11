'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, ButtonBase, Card, Divider, Grid, LinearProgress, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import Chip from '@/components/common/Chip';
import AnswerResults from '@/components/score/AnswerResults';
import {
  ASSIGNMENT_STATUS_META,
  evaluationTypeMeta,
  evaluatorName,
  isSubmitted,
  type AssignmentStatusCode,
  type AssignmentTargetReport,
  type EvaluationAssignmentReport,
  type EvaluationResultReport,
  type ResponseAttempt,
} from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

export const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('th-TH', {
  day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit',
});

export interface TargetResultView {
  assignment: EvaluationAssignmentReport;
  target: AssignmentTargetReport;
  result?: EvaluationResultReport;
}

export const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;

export function deadlineText(assignment: EvaluationAssignmentReport) {
  const due = new Date(assignment.due_at);
  if (assignment.status.code === 'CLOSED') return `ปิดเมื่อ ${dateFormat.format(due)}`;
  const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return `เลยกำหนด ${Math.abs(days)} วัน`;
  if (days === 0) return 'ครบกำหนดวันนี้';
  return `ครบกำหนดใน ${days} วัน`;
}


/** Status shades shared with the other score pages. */
const PASS = ACCENT.green;
const FAIL = ACCENT.red;
const WAIT = ACCENT.amber;

/**
 * Every time an evaluator re-sent the form, on one line under their name:
 * "ครั้งที่ 1 · 70.0 → ครั้งที่ 2 · 74.5 (+4.5) → ครั้งที่ 3 · 82.0 ✓ ใช้คะแนนนี้".
 * Only shown when the source sends the history (the API sends the latest only).
 */
function AttemptHistory({ attempts }: { attempts?: ResponseAttempt[] }) {
  if (!attempts || attempts.length < 2) return null;
  return (
    <Stack direction="row" useFlexGap sx={{ mt: 0.5, flexWrap: 'wrap', alignItems: 'center', columnGap: 0.75, rowGap: 0.25 }}>
      {attempts.map((attempt, i) => {
        const last = i === attempts.length - 1;
        const previous = attempts[i - 1]?.score_percent;
        const delta = previous != null && attempt.score_percent != null ? attempt.score_percent - previous : null;
        return (
          <React.Fragment key={attempt.attempt_no}>
            {i > 0 && <Typography variant="caption" color="text.disabled">→</Typography>}
            <Tooltip title={`ส่งเมื่อ ${dateTimeFormat.format(new Date(attempt.submitted_at))}`}>
              <Typography variant="caption" sx={{ fontVariantNumeric: 'tabular-nums', color: last ? 'text.primary' : 'text.secondary', fontWeight: last ? 600 : 400, textDecoration: last ? 'none' : 'line-through', textDecorationColor: 'rgba(100,116,139,.5)' }}>
                ครั้งที่ {attempt.attempt_no} · {attempt.score_percent == null ? '—' : attempt.score_percent.toFixed(1)}
                {delta != null && delta !== 0 && <Box component="span" sx={{ ml: 0.5, color: delta > 0 ? PASS : FAIL, textDecoration: 'none', display: 'inline-block' }}>({delta > 0 ? '+' : ''}{delta.toFixed(1)})</Box>}
              </Typography>
            </Tooltip>
            {last && <Typography variant="caption" sx={{ color: PASS, fontWeight: 600 }}>✓ ใช้คะแนนนี้</Typography>}
          </React.Fragment>
        );
      })}
    </Stack>
  );
}

/** Link id of one result: assignment + target (a team and its members can share an assignment). */
export const resultKey = (view: TargetResultView) => `${view.assignment.id}__${view.target.id}`;

/**
 * One of the user's results. In the list (`href` given) it is a short card with a
 * link to its own page, so the list stays short; on that page (`detail`) it shows
 * the score overview, every evaluator and the answers.
 */
export function ResultCard({ view, href, detail = false }: { view: TargetResultView; href?: string; detail?: boolean }) {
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
  const resultColor = result?.is_passed === true ? PASS : result?.is_passed === false ? FAIL : WAIT;
  const completion = matches.length ? Math.round((submitted.length / matches.length) * 100) : 0;
  // an evaluator re-sent the form — the latest submission is the one counted
  const resent = matches.some((match) => (match.task.attempts?.length ?? match.task.latest_response?.attempt_no ?? 1) > 1);

  return (
    // หาการ์ดด้วยชื่องาน: getByTestId('my-result-card').filter({ hasText })
    <Card data-testid="my-result-card" sx={(theme) => ({ ...softCard(theme), borderRadius: 2, overflow: 'hidden' })}>
      <Box sx={{ display: 'flex' }}>
        <Box sx={{ width: 5, flexShrink: 0, bgcolor: resultColor }} />
        <Box sx={{ p: { xs: 2, sm: 2.5 }, width: '100%', minWidth: 0 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.75} useFlexGap sx={{ mb: 1, flexWrap: 'wrap' }}>
                <Chip size="sm" variant="soft" color={ACCENT.slate} label={typeMeta.label} />
                <Chip size="sm" variant="outlined" color={assignmentMeta.color} label={assignmentMeta.label} />
                {assignment.is_anonymous && <Chip size="sm" variant="soft" icon={LockOutlinedIcon} color={ACCENT.slate} label="ไม่เปิดเผยผู้ประเมิน" />}
                {resent && <Chip size="sm" variant="outlined" icon={EditNoteOutlinedIcon} color={ACCENT.violet} label="มีการแก้ไขคะแนน" />}
              </Stack>
              <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.35 }}>{assignment.title}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.45 }}>
                {assignment.course.course_code} · {assignment.course.name}
              </Typography>
            </Box>
            <Box sx={{ textAlign: { sm: 'right' }, minWidth: 112 }}>
              {score == null ? (
                <><Typography variant="h5" sx={{ fontWeight: 600, color: 'text.disabled' }}>{submitted.length === matches.length && matches.length > 0 ? 'ประเมินครบแล้ว' : submitted.length ? 'ได้รับผลบางส่วน' : 'รอผล'}</Typography><Typography variant="caption" color="text.secondary">{assignment.results_released_at === null ? 'ยังไม่ประกาศผล' : assignment.has_scoring ? 'รอคำนวณคะแนน' : 'แบบประเมินไม่มีคะแนน'}</Typography></>
              ) : (
                <>
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: { sm: 'flex-end' }, alignItems: 'baseline' }}>
                    <Typography variant="h3" sx={{ fontWeight: 600, lineHeight: 1, color: resultColor, fontVariantNumeric: 'tabular-nums' }}>{score.toFixed(1)}</Typography>
                    <Typography variant="body2" color="text.secondary">/ 100</Typography>
                  </Stack>
                  <Box sx={{ mt: 0.75, display: 'flex', justifyContent: { sm: 'flex-end' } }}>
                    <Chip size="sm" variant="soft" color={resultColor} icon={result?.is_passed === true ? TaskAltOutlinedIcon : result?.is_passed === false ? CancelOutlinedIcon : HourglassBottomOutlinedIcon} label={result?.is_passed === true ? 'ผ่านเกณฑ์' : result?.is_passed === false ? 'ไม่ผ่านเกณฑ์' : 'ยังไม่ตัดสินผล'} />
                  </Box>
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
              <LinearProgress variant="determinate" value={completion} sx={{ height: 7, borderRadius: 99, bgcolor: alpha(ACCENT.violet, 0.12), '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: ACCENT.violet } }} />
            </Box>
            <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}><CalendarMonthOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary' }} /><Typography variant="caption" color="text.secondary">{deadlineText(assignment)}</Typography></Stack>
              {result?.calculated_at && <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}><ScheduleOutlinedIcon sx={{ fontSize: 17, color: 'text.secondary' }} /><Typography variant="caption" color="text.secondary">อัปเดต {dateTimeFormat.format(new Date(result.calculated_at))}</Typography></Stack>}
            </Stack>
          </Stack>

          {href && !detail && (
            <ButtonBase component={Link} href={href} data-testid="my-result-card-view-button" sx={(theme) => ({ mt: 2, width: '100%', justifyContent: 'center', borderRadius: 2, color: ACCENT.violet, fontWeight: 600, fontSize: 13.5, py: 1, bgcolor: alpha(ACCENT.violet, 0.06), '&:hover': { bgcolor: alpha(ACCENT.violet, 0.11) }, '&:focus-visible': { outline: `2px solid ${theme.palette.primary.main}`, outlineOffset: 2 } })}>
              ดูรายละเอียด · ผู้ประเมิน {matches.length} คน{assignment.fields.length ? ` · ${assignment.fields.length} ข้อ` : ''}
              <ChevronRightRoundedIcon sx={{ ml: 0.5, fontSize: 19 }} />
            </ButtonBase>
          )}

          {detail && (<>
            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              {assignment.has_scoring && <Grid size={{ xs: 12, md: 4 }}>
                <Box sx={(theme) => ({ p: 1.75, borderRadius: 1.25, bgcolor: alpha(theme.palette.text.primary, 0.035), height: '100%' })}>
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
                        <Box sx={{ width: 30, height: 30, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: alpha(submitted ? PASS : WAIT, 0.12), color: submitted ? PASS : WAIT }}>{submitted ? <CheckCircleOutlineIcon sx={{ fontSize: 18 }} /> : <ScheduleOutlinedIcon sx={{ fontSize: 18 }} />}</Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                            <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>{evaluatorName(assignment, match, index)}</Typography>
                            {submitted && response.attempt_no > 1 && <Chip size="sm" variant="soft" color={ACCENT.violet} label={`แก้ไข ${response.attempt_no} ครั้ง`} />}
                          </Stack>
                          <Typography variant="caption" color="text.secondary">{response?.submitted_at ? `ส่งล่าสุด ${dateTimeFormat.format(new Date(response.submitted_at))}` : match.task.status.name}</Typography>
                          {submitted && <AttemptHistory attempts={match.task.attempts} />}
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
            {assignment.fields.length > 0 && <AnswerResults assignment={assignment} matches={matches} testId="my-score-detail-answers" />}
          </>)}
        </Box>
      </Box>
    </Card>
  );
}

