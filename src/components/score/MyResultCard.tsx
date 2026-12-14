'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, Card, CardActionArea, CircularProgress, LinearProgress, Stack, Tooltip, Typography } from '@mui/material';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { alpha } from '@mui/material/styles';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import {
  ASSIGNMENT_STATUS_META,
  evaluationTypeMeta,
  isSubmitted,
  type AssignmentStatusCode,
  type AssignmentTargetReport,
  type EvaluationAssignmentReport,
  type EvaluationResultReport,
  type ResponseAttempt,
} from '@/models/scoreReport.model';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { uiPx } from '@/lib/fontScale';
import { CATEGORY_COLORS } from '@/config';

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
 * "ครั้งที่ 1 70.0 → ครั้งที่ 2 74.5 (+4.5) → ครั้งที่ 3 82.0 ✓ ใช้คะแนนนี้".
 * Only shown when the source sends the history (the API sends the latest only).
 */
export function AttemptHistory({ attempts }: { attempts?: ResponseAttempt[] }) {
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
                ครั้งที่ {attempt.attempt_no} {attempt.score_percent == null ? '-' : attempt.score_percent.toFixed(1)}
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

/** Everything the card and the list row show, derived once from one result. */
export function resultInfo(view: TargetResultView) {
  const { assignment, target, result } = view;
  const matches = assignment.matches.filter((match) => match.assignment_target_id === target.id);
  const submitted = matches.filter((match) => isSubmitted(match.task.latest_response)).length;
  const score = result?.score_percent ?? null;
  // raw points out of the form's max; falls back to percent when the API sends no raw score
  const raw = result?.final_score != null && result?.max_score ? { got: result.final_score, max: result.max_score } : score != null ? { got: score, max: 100 } : null;
  const tone = result?.is_passed === true ? PASS : result?.is_passed === false ? FAIL : WAIT;
  return {
    typeMeta: evaluationTypeMeta(assignment.evaluation_type),
    statusMeta: ASSIGNMENT_STATUS_META[assignment.status.code as AssignmentStatusCode],
    matches,
    submitted,
    score,
    raw,
    tone,
    completion: matches.length ? Math.round((submitted / matches.length) * 100) : 0,
    resent: matches.some((match) => (match.task.attempts?.length ?? match.task.latest_response?.attempt_no ?? 1) > 1),
    passLabel: result?.is_passed === true ? 'ผ่านเกณฑ์' : result?.is_passed === false ? 'ไม่ผ่านเกณฑ์' : score == null ? (assignment.results_released_at === null ? 'ยังไม่ประกาศผล' : 'รอผล') : 'ยังไม่ตัดสินผล',
    PassIcon: result?.is_passed === true ? TaskAltOutlinedIcon : result?.is_passed === false ? CancelOutlinedIcon : HourglassBottomOutlinedIcon,
  };
}

/** Who the result is for, shown when individual and team results are listed together. */
export function TargetChip({ view }: { view: TargetResultView }) {
  const team = view.target.target_type === 'GROUP';
  const Icon = team ? GroupsOutlinedIcon : PersonOutlineOutlinedIcon;
  return (
    <Stack direction="row" spacing={0.5} component="span" sx={{ alignItems: 'center', minWidth: 0, color: 'text.secondary' }}>
      <Icon sx={{ fontSize: 16, color: team ? CATEGORY_COLORS.group : ACCENT.indigo, flexShrink: 0 }} />
      <Typography variant="caption" noWrap sx={{ fontWeight: 500, color: 'inherit' }}>{team ? `ทีม ${view.target.name ?? ''}`.trim() : 'ตัวฉัน (รายบุคคล)'}</Typography>
    </Stack>
  );
}

/** Score as written in the UI: integers stay whole, others get up to 2 decimals. */
export const fmtScore = (value: number) => value.toLocaleString('th-TH', { maximumFractionDigits: 2 });

/** Circular score gauge: the score in the middle, the ring in the result's tone. */
/** `max` null = open-ended total (sum methods): full ring, no "/100". */
export function ScoreRing({ score, tone, size = 72, max = 100 }: { score: number | null; tone: string; size?: number; max?: number | null }) {
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <CircularProgress variant="determinate" value={100} size={size} thickness={3.2} sx={(theme) => ({ position: 'absolute', color: alpha(theme.palette.text.primary, 0.07) })} />
      <CircularProgress variant="determinate" value={score == null ? 0 : max == null ? 100 : Math.min(100, (score / max) * 100)} size={size} thickness={3.2} sx={{ position: 'absolute', color: tone, '& .MuiCircularProgress-circle': { strokeLinecap: 'round' } }} />
      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        {score == null ? (
          <Typography sx={{ fontSize: size * 0.22, fontWeight: 600, color: 'text.disabled' }}>-</Typography>
        ) : (
          <Box>
            <Typography sx={{ fontSize: size * 0.26, fontWeight: 700, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{fmtScore(score)}</Typography>
            {max != null && <Typography sx={{ fontSize: size * 0.13, color: 'text.disabled', lineHeight: 1.3 }}>/{max}</Typography>}
          </Box>
        )}
      </Box>
    </Box>
  );
}

function Field({ label, children, testId }: { label: string; children: React.ReactNode; testId: string }) {
  return (
    <Box sx={{ minWidth: 0 }} data-testid={testId}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{label}</Typography>
      <Typography variant="body2" noWrap sx={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{children}</Typography>
    </Box>
  );
}

/** One result as a grid card (3 per row), in the style of the assignment cards. */
export function ResultCard({ view, href, showTarget = false }: { view: TargetResultView; href: string; showTarget?: boolean }) {
  const { assignment, result } = view;
  const info = resultInfo(view);
  const { PassIcon } = info;
  const accent = ACCENT.violet;

  return (
    // หาการ์ดด้วยชื่องาน: getByTestId('my-result-card').filter({ hasText })
    <Card
      data-testid="my-result-card"
      variant="outlined"
      sx={(theme) => ({
        height: '100%', borderRadius: 1.5, borderColor: 'divider',
        transition: 'border-color .15s ease, box-shadow .15s ease, transform .15s ease',
        '&:hover': {
          borderColor: alpha(accent, 0.35), transform: 'translateY(-2px)',
          boxShadow: `0 16px 32px -20px ${alpha(accent, 0.5)}`,
          '& .result-card-arrow': { color: accent, transform: 'translateX(2px)' },
        },
        ...theme.applyStyles('dark', { bgcolor: 'background.paper' }),
      })}
    >
      <CardActionArea component={Link} href={href} data-testid="my-result-card-view-button" sx={{ height: '100%', display: 'flex', alignItems: 'stretch' }}>
        <Box sx={{ p: 2.25, width: '100%', display: 'flex', flexDirection: 'column' }}>
          {/* status + type */}
          <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
            <Chip size="sm" variant="plain" color={info.statusMeta.color} label={info.statusMeta.label} testId="my-result-card-status" />
            <Chip size="sm" variant="plain" color={info.typeMeta.color} label={info.typeMeta.label} testId="my-result-card-type" />
          </Stack>

          {/* title + score ring */}
          <Stack direction="row" spacing={1.5} sx={{ mt: 1.5, alignItems: 'flex-start' }}>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="subtitle1" data-testid="my-result-card-title" sx={{ fontWeight: 600, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {assignment.title}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap component="div" sx={{ mt: 0.25 }} data-testid="my-result-card-course">
                <Box component="span" sx={{ fontFamily: 'monospace', color: 'text.disabled' }}>{assignment.course.course_code}</Box>{' '}{assignment.course.name}
              </Typography>
              {showTarget && <Box sx={{ mt: 0.5 }} data-testid="my-result-card-target"><TargetChip view={view} /></Box>}
              <Stack direction="row" spacing={0.5} sx={{ mt: 1, alignItems: 'center', color: info.tone }}>
                <PassIcon sx={{ fontSize: 16 }} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: 'inherit' }} data-testid="my-result-card-pass-label">{info.passLabel}</Typography>
              </Stack>
            </Box>
            <Box data-testid="my-result-card-score"><ScoreRing score={info.raw?.got ?? null} max={info.raw?.max ?? 100} tone={info.tone} /></Box>
          </Stack>

          {/* details */}
          <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 1.5 }}>
            <Field label="ผู้ประเมิน" testId="my-result-card-evaluators">{info.matches.length} คน</Field>
            <Field label="จำนวนข้อ" testId="my-result-card-questions">{assignment.fields.length || '-'}</Field>
            <Field label="เกณฑ์ผ่าน" testId="my-result-card-pass-threshold">
              {assignment.pass_threshold == null ? '-' : (
                <>
                  {fmtScore(assignment.pass_threshold)}%
                  {info.raw && info.raw.max !== 100 && (
                    <Box component="span" sx={{ ml: 0.5, color: 'text.secondary', fontWeight: 400 }}>
                      ({fmtScore(Math.round(assignment.pass_threshold * info.raw.max) / 100)}/{fmtScore(info.raw.max)})
                    </Box>
                  )}
                </>
              )}
            </Field>
          </Box>

          {(info.resent || assignment.is_anonymous) && (
            <Stack direction="row" sx={{ mt: 1.5, gap: 0.5, flexWrap: 'wrap' }}>
              {info.resent && <Chip size="sm" variant="plain" icon={EditNoteOutlinedIcon} color={ACCENT.violet} label="มีการแก้ไขคะแนน" />}
              {assignment.is_anonymous && <Chip size="sm" variant="plain" icon={LockOutlinedIcon} color={ACCENT.slate} label="ไม่เปิดเผยผู้ประเมิน" />}
            </Stack>
          )}

          <Box sx={{ flexGrow: 1, minHeight: 12 }} />

          {/* evaluator progress */}
          <Stack direction="row" sx={{ mt: 1.5, mb: 0.5, alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary" data-testid="my-result-card-received">รับผลแล้ว {info.submitted}/{info.matches.length} คน</Typography>
            <Typography variant="subtitle2" sx={{ color: ACCENT.green, fontVariantNumeric: 'tabular-nums' }}>{info.completion}%</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={info.completion} aria-label="ความคืบหน้า" sx={{ height: 6, borderRadius: 3, bgcolor: alpha(ACCENT.green, 0.12), '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: ACCENT.green } }} />

          {/* due date */}
          <Stack direction="row" spacing={1.25} sx={{ mt: 1.75, pt: 1.5, alignItems: 'center', borderTop: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(32), height: uiPx(32), borderRadius: 1, bgcolor: alpha(accent, 0.08), color: accent, flexShrink: 0 }}>
              <CalendarMonthOutlinedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
                {result?.calculated_at ? `อัปเดต ${dateTimeFormat.format(new Date(result.calculated_at))}` : 'กำหนดส่ง'}
              </Typography>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }} data-testid="my-result-card-deadline">{deadlineText(assignment)}</Typography>
            </Box>
            <ChevronRightRoundedIcon className='result-card-arrow' aria-hidden sx={{ fontSize: 22, color: 'text.disabled', flexShrink: 0, transition: 'color .15s ease, transform .15s ease' }} />
          </Stack>
        </Box>
      </CardActionArea>
    </Card>
  );
}
