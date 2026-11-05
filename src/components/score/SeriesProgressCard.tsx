'use client';

import * as React from 'react';
import { Box, Card, Divider, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import AppPagination from '@/components/common/AppPagination';
import { SCORE_METHOD_LABEL } from '@/components/assignment/SeriesPicker';
import { cumulativeOf } from '@/components/score/SeriesRoundsCard';
import type { SeriesTargetScoreDto } from '@/models';
import type { AssignmentTargetReport, EvaluationAssignmentReport, EvaluationResultReport } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import PageSkeleton from '@/components/common/PageSkeleton';
import { softCard } from '@/theme/surfaces';

const PASS = ACCENT.green;
const FAIL = ACCENT.red;
const SERIES_PER_PAGE = 5;

/** Solid green / red for pass / fail, soft violet when the form has no pass mark, dashed when not yet scored. */
function roundTone(percent: number | null, passed: boolean | null) {
  if (percent == null) return { color: 'text.secondary', bgcolor: 'transparent', border: '1.5px dashed', borderColor: 'text.disabled' };
  if (passed === true) return { color: 'common.white', bgcolor: PASS, border: '1.5px solid', borderColor: PASS };
  if (passed === false) return { color: 'common.white', bgcolor: FAIL, border: '1.5px solid', borderColor: FAIL };
  return { color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.12), border: '1.5px solid', borderColor: alpha(ACCENT.violet, 0.45) };
}

const LEGEND = [
  { label: '✓ ผ่านเกณฑ์', tone: roundTone(1, true) },
  { label: '✕ ไม่ผ่านเกณฑ์', tone: roundTone(1, false) },
  { label: 'มีคะแนน · ไม่มีเกณฑ์ผ่าน', tone: roundTone(1, null) },
  { label: 'ยังไม่ประเมิน', tone: roundTone(null, null) },
];

export interface SeriesProgressView {
  assignment: EvaluationAssignmentReport;
  target: AssignmentTargetReport;
  result?: EvaluationResultReport;
}

/**
 * The signed-in user's progress through each evaluation series they are in —
 * one row per series (and per self / team): every round's score and the running
 * total combined the way the series is scored. Hidden when nothing belongs to a series.
 */
export default function SeriesProgressCard({ views, loading = false }: { views: SeriesProgressView[]; loading?: boolean }) {
  const [courseId, setCourseId] = React.useState('all');
  const [pageState, setPageState] = React.useState({ key: '', page: 1 });
  const groups = new Map<string, SeriesProgressView[]>();
  for (const view of views) {
    const series = view.assignment.series;
    if (!series) continue;
    const key = `${series.id}|${view.target.entity_id}`;
    groups.set(key, [...(groups.get(key) ?? []), view]);
  }
  // first load of this tab: skeleton, like a page load
  if (!groups.size && loading) return <PageSkeleton variant="list" header={false} label="กำลังโหลดความคืบหน้ารายครั้ง" />;
  if (!groups.size) {
    return (
      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, px: 2, textAlign: 'center' })}>
        <TimelineOutlinedIcon sx={{ fontSize: 38, color: 'text.disabled' }} />
        <Typography sx={{ mt: 1, fontWeight: 600 }}>{loading ? 'กำลังโหลดความคืบหน้ารายครั้ง…' : 'ยังไม่มีงานประเมินแบบครั้ง'}</Typography>
        {!loading && <Typography variant="body2" color="text.secondary">เมื่อคุณหรือทีมของคุณอยู่ในชุดการประเมิน คะแนนแต่ละรอบและคะแนนสะสมจะแสดงที่นี่</Typography>}
      </Card>
    );
  }

  const rows = Array.from(groups.values()).map((list) => {
    const series = list[0].assignment.series!;
    const roundCount = Math.max(series.total_rounds ?? 0, ...list.map((v) => v.assignment.series!.round_no));
    const rounds = Array.from({ length: roundCount }, (_, i) => {
      const view = list.find((v) => v.assignment.series!.round_no === i + 1);
      const result = view?.result;
      return {
        round_no: i + 1,
        assignment_id: view?.assignment.id ?? `${series.id}-${i + 1}`,
        assignment_title: view?.assignment.title ?? `รอบที่ ${i + 1}`,
        weight: view?.assignment.series?.weight ?? null,
        score: result?.final_score ?? null,
        max_score: result?.max_score ?? null,
        score_percent: result?.score_percent ?? null,
        is_passed: result?.is_passed ?? null,
      };
    });
    const target: SeriesTargetScoreDto = {
      target_type: list[0].target.target_type === 'GROUP' ? 'group' : 'student', target_id: list[0].target.entity_id, target_code: list[0].target.code || null, target_name: list[0].target.name,
      score_method: series.score_method, total_rounds: roundCount, graded_rounds: rounds.filter((r) => r.score_percent != null).length, total_score: null, total_max_score: null, total_percent: null, rounds,
    };
    const running = cumulativeOf(target, series.score_method).filter((v): v is number => v != null);
    return { series, course: list[0].assignment.course, target: list[0].target, rounds, graded: target.graded_rounds, total: running.length ? running[running.length - 1] : null };
  });

  // many courses → pick one, rows sorted by course, 5 series per page
  const courses = Array.from(new Map(rows.map((row) => [row.course.id, row.course])).values()).sort((a, b) => a.course_code.localeCompare(b.course_code));
  const shown = rows.filter((row) => courseId === 'all' || row.course.id === courseId).sort((a, b) => a.course.course_code.localeCompare(b.course.course_code) || a.series.name.localeCompare(b.series.name, 'th'));
  const page = pageState.key === courseId ? pageState.page : 1;
  const paged = shown.slice((page - 1) * SERIES_PER_PAGE, page * SERIES_PER_PAGE);

  return (
    <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <TimelineOutlinedIcon sx={{ color: ACCENT.violet }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.3 }}>ความคืบหน้ารายครั้ง</Typography>
            <Typography variant="body2" color="text.secondary">คะแนนแต่ละรอบ และคะแนนสะสมถึงตอนนี้</Typography>
          </Box>
        </Stack>
        {courses.length > 1 && (
          <TextField select size="small" label="วิชา" value={courseId} onChange={(event) => setCourseId(event.target.value)} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'my-scores-series-course-select' } as React.HTMLAttributes<HTMLDivElement> } }} sx={{ minWidth: 220 }}>
            <MenuItem value="all">ทุกวิชา</MenuItem>
            {courses.map((course) => <MenuItem key={course.id} value={course.id}>{course.course_code} — {course.name}</MenuItem>)}
          </TextField>
        )}
      </Stack>
      {/* what the round colours mean — same pills as the rounds */}
      <Stack direction="row" useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>สีของรอบ:</Typography>
        {LEGEND.map((item) => (
          <Box key={item.label} sx={{ px: 1, py: 0.25, borderRadius: 1.25, fontSize: 12, fontWeight: 600, ...item.tone }}>{item.label}</Box>
        ))}
      </Stack>
      <Stack divider={<Divider flexItem />} spacing={2} sx={{ mt: 2 }}>
        {paged.map((row) => (
          <Stack key={`${row.series.id}|${row.target.entity_id}`} direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontWeight: 600 }}>{row.series.name}</Typography>
              <Typography variant="caption" color="text.secondary">{row.course.course_code} · {row.target.target_type === 'GROUP' ? row.target.name : 'ผลของฉัน'} · {SCORE_METHOD_LABEL[row.series.score_method] ?? row.series.score_method}</Typography>
              <Stack direction="row" useFlexGap sx={{ mt: 1, flexWrap: 'wrap', gap: 0.75 }}>
                {row.rounds.map((round) => {
                  const tone = roundTone(round.score_percent, round.is_passed);
                  return (
                    <Box key={round.round_no} sx={{ px: 1.25, py: 0.5, borderRadius: 1.5, fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums', ...tone }}>
                      รอบ {round.round_no} · {round.score_percent != null ? round.score_percent.toFixed(1) : 'ยังไม่ประเมิน'}{round.is_passed === true ? ' ✓' : round.is_passed === false ? ' ✕' : ''}
                    </Box>
                  );
                })}
              </Stack>
            </Box>
            <Box sx={{ textAlign: { md: 'right' }, flexShrink: 0 }}>
              <Typography variant="caption" color="text.secondary">คะแนนสะสม</Typography>
              <Typography sx={{ fontSize: 28, fontWeight: 700, lineHeight: 1.1, color: ACCENT.violet, fontVariantNumeric: 'tabular-nums' }}>{row.total == null ? '—' : row.total.toFixed(1)}</Typography>
              <Typography variant="caption" color="text.secondary">ประเมินแล้ว {row.graded}/{row.rounds.length} รอบ</Typography>
            </Box>
          </Stack>
        ))}
      </Stack>
      {shown.length > SERIES_PER_PAGE && <Box sx={{ mt: 2 }}><AppPagination page={page} pageSize={SERIES_PER_PAGE} total={shown.length} onPageChange={(next) => setPageState({ key: courseId, page: next })} /></Box>}
    </Card>
  );
}
