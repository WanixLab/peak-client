'use client';

import * as React from 'react';
import { Avatar, Box, ButtonBase, Card, Pagination, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import HourglassBottomOutlinedIcon from '@mui/icons-material/HourglassBottomOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { initials } from '@/components/assignment/formKit';
import { AttemptHistory, fmtScore } from '@/components/score/MyResultCard';
import { evaluatorName, isSubmitted, type AssignmentMatchReport, type EvaluationAssignmentReport } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

/** Evaluators per page — same pager as the team members list. */
const PER_PAGE = 5;

const dateTimeFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' });

/**
 * Scores from each evaluator side by side: a bar per evaluator with the pass
 * mark (green dashed) and the evaluators' average (grey), raw points and how far
 * each one is from the average. Clicking a row shows only that evaluator's
 * answers below (`onSelect`); clicking it again shows everyone's.
 */
export default function EvaluatorScoreCompare({ assignment, matches, allMatches, selectedId, onSelect, testId }: {
  assignment: EvaluationAssignmentReport;
  /** Rows to show (after the page's filters). */
  matches: AssignmentMatchReport[];
  /** Every evaluator — numbering for anonymous names stays stable. */
  allMatches: AssignmentMatchReport[];
  selectedId: string;
  onSelect: (matchId: string) => void;
  testId: string;
}) {
  const scored = allMatches.flatMap((match) => {
    const response = match.task.latest_response;
    return isSubmitted(response) && response.score_percent != null ? [response.score_percent] : [];
  });
  const average = scored.length ? scored.reduce((sum, v) => sum + v, 0) / scored.length : null;
  const low = scored.length ? Math.min(...scored) : null;
  const high = scored.length ? Math.max(...scored) : null;
  const pending = allMatches.filter((match) => !isSubmitted(match.task.latest_response)).length;
  const threshold = assignment.pass_threshold ?? null;
  const hidden = assignment.is_anonymous;
  const [page, setPage] = React.useState(1);
  const pages = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  const current = Math.min(page, pages);
  const shown = matches.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  return (
    <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
      {/* header: who scored, how close they are */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'baseline' }, mb: 1.5 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>คะแนนจากผู้ประเมิน {allMatches.length} คน</Typography>
          <Typography variant="caption" color="text.secondary">กดที่ชื่อเพื่อดูเฉพาะคำตอบของผู้ประเมินคนนั้นด้านล่าง</Typography>
        </Box>
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5 }}>
          {low != null && high != null && (
            <Typography variant="body2" color="text.secondary">
              ช่วงคะแนน <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>{fmtScore(Number(low.toFixed(1)))}% ถึง {fmtScore(Number(high.toFixed(1)))}%</Box>, ห่างกัน {fmtScore(Number((high - low).toFixed(1)))}%
            </Typography>
          )}
          {pending > 0 && (
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: ACCENT.amber }}>
              <HourglassBottomOutlinedIcon sx={{ fontSize: 16 }} />
              <Typography variant="body2" sx={{ fontWeight: 600, color: 'inherit' }}>รอ {pending} คน</Typography>
            </Stack>
          )}
        </Stack>
      </Stack>

      <Stack spacing={0.75}>
        {shown.map((match) => {
          const index = allMatches.indexOf(match);
          const response = match.task.latest_response;
          const submitted = isSubmitted(response);
          const percent = submitted ? response.score_percent ?? null : null;
          const got = submitted ? response.total_score ?? null : null;
          const max = submitted ? response.max_score ?? null : null;
          const passed = submitted ? response.is_passed ?? null : null;
          const diff = percent != null && average != null && scored.length > 1 ? percent - average : null;
          const name = evaluatorName(assignment, match, index);
          const selected = selectedId === match.id;
          const tone = passed === false ? ACCENT.red : ACCENT.green;
          return (
            <ButtonBase
              key={match.id}
              data-testid={`${testId}-evaluator-row`}
              onClick={() => onSelect(selected ? 'all' : match.id)}
              sx={(theme) => ({
                width: '100%', textAlign: 'left', borderRadius: 1.5, px: 1.5, py: 1.25,
                display: 'grid', alignItems: 'center', columnGap: 2, rowGap: 1,
                gridTemplateColumns: { xs: 'minmax(0, 1fr) auto', md: 'minmax(180px, 1.1fr) minmax(0, 2fr) 150px' },
                bgcolor: selected ? alpha(ACCENT.violet, 0.06) : 'transparent',
                outline: selected ? `1px solid ${alpha(ACCENT.violet, 0.35)}` : 'none',
                '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.035) },
              })}
            >
              {/* who */}
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Avatar src={hidden ? undefined : match.evaluator.user.profile_url || undefined} sx={{ width: 34, height: 34, fontSize: 13, bgcolor: alpha(hidden ? ACCENT.slate : ACCENT.violet, 0.14), color: hidden ? ACCENT.slate : ACCENT.violet }}>
                  {hidden ? <VisibilityOffOutlinedIcon sx={{ fontSize: 17 }} /> : initials(name)}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid={`${testId}-evaluator-row-name`}>{name}</Typography>
                  <Typography variant="caption" color="text.disabled" noWrap component="div">
                    {response?.submitted_at ? `ส่ง ${dateTimeFormat.format(new Date(response.submitted_at))}` : 'ยังไม่ส่ง'}
                  </Typography>
                  {submitted && <AttemptHistory attempts={match.task.attempts} />}
                </Box>
              </Stack>

              {/* bar: score, pass mark, average */}
              <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', height: 12 }}>
                <Box sx={(theme) => ({ position: 'absolute', inset: '3px 0', borderRadius: 99, bgcolor: alpha(theme.palette.text.primary, 0.06) })} />
                {percent != null && <Box sx={{ position: 'absolute', top: 3, bottom: 3, left: 0, width: `${Math.min(100, percent)}%`, borderRadius: 99, bgcolor: alpha(tone, 0.75) }} />}
                {average != null && scored.length > 1 && (
                  <Tooltip title={`ค่าเฉลี่ย ${average.toFixed(1)}%`}>
                    <Box sx={{ position: 'absolute', top: -2, bottom: -2, left: `${average}%`, width: 2, ml: '-1px', borderRadius: 1, bgcolor: 'text.secondary' }} />
                  </Tooltip>
                )}
                {threshold != null && (
                  <Tooltip title={`เกณฑ์ผ่าน ${threshold}%`}>
                    <Box sx={{ position: 'absolute', top: -4, bottom: -4, left: `${threshold}%`, ml: '-1px', borderLeft: `2px dashed ${ACCENT.green}` }} />
                  </Tooltip>
                )}
              </Box>

              {/* numbers */}
              <Box sx={{ textAlign: 'right' }} data-testid={`${testId}-evaluator-row-score`}>
                {percent == null ? (
                  <Typography variant="body2" color="text.disabled">{submitted ? 'ไม่มีคะแนน' : 'รอผล'}</Typography>
                ) : (
                  <>
                    <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {got != null && max ? <>{fmtScore(got)}<Box component="span" sx={{ fontWeight: 500, fontSize: 13, color: 'text.secondary' }}> / {fmtScore(max)}</Box></> : `${percent.toFixed(1)}%`}
                    </Typography>
                    <Typography variant="caption" component="div" sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.secondary' }}>
                      {got != null && max ? `${percent.toFixed(1)}%` : ''}
                      {diff != null && Math.abs(diff) >= 0.05 && (
                        <Box component="span" sx={{ ml: 0.75, color: diff > 0 ? ACCENT.green : ACCENT.red, fontWeight: 600 }}>{diff > 0 ? '+' : ''}{diff.toFixed(1)}</Box>
                      )}
                      {passed != null && (
                        <Box component="span" sx={{ ml: 0.75, color: tone, fontWeight: 600 }}>{passed ? 'ผ่าน' : 'ไม่ผ่าน'}</Box>
                      )}
                    </Typography>
                  </>
                )}
              </Box>
            </ButtonBase>
          );
        })}
        {!matches.length && <Typography color="text.secondary" data-testid={`${testId}-evaluator-empty`}>ไม่มีผู้ประเมินตามตัวกรอง</Typography>}
      </Stack>


      {/* legend */}
      {(threshold != null || scored.length > 1) && (
        <Stack direction="row" useFlexGap sx={{ display: { xs: 'none', md: 'flex' }, mt: 1.5, justifyContent: 'center', flexWrap: 'wrap', columnGap: 2.5 }}>
          {threshold != null && (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 18, borderTop: `2.5px dashed ${ACCENT.green}` }} />
              <Typography variant="caption" color="text.secondary">เกณฑ์ผ่าน {threshold}%</Typography>
            </Stack>
          )}
          {scored.length > 1 && average != null && (
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 3, height: 12, borderRadius: 1, bgcolor: 'text.secondary' }} />
              <Typography variant="caption" color="text.secondary">ค่าเฉลี่ย {average.toFixed(1)}%</Typography>
            </Stack>
          )}
        </Stack>
      )}

      {matches.length > 0 && (
        <Stack sx={{ mt: 1.5, alignItems: 'center' }}>
          <Pagination data-testid={`${testId}-evaluator-pagination`} count={pages} page={current} onChange={(_, value) => setPage(value)} showFirstButton showLastButton size="small" shape="rounded" color="primary" />
        </Stack>
      )}
    </Card>
  );
}
