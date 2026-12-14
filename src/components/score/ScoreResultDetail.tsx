'use client';

import * as React from 'react';
import { Box, Card, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import StackedLineChartOutlinedIcon from '@mui/icons-material/StackedLineChartOutlined';
import HowToRegOutlinedIcon from '@mui/icons-material/HowToRegOutlined';
import type { SvgIconComponent } from '@mui/icons-material';
import KpiCard from '@/components/common/KpiCard';
import Chip from '@/components/common/Chip';
import UserAvatar from '@/components/common/UserAvatar';
import FilterBar from '@/components/common/FilterBar';
import AnswerResults from '@/components/score/AnswerResults';
import { fmtScore } from '@/components/score/MyResultCard';
import EvaluatorScoreCompare from '@/components/score/EvaluatorScoreCompare';
import { RESULT_STATE_META, type ScoreResultRow } from '@/components/score/scoreResultRows';
import type { MyEvaluationTargetMemberDto } from '@/models';
import type { ReportMemberDto } from '@/models/scoreReport.model';
import TeamMembers from '@/components/evaluation/TeamMembers';
import { answerText, evaluationTypeMeta, evaluatorName, isSubmitted } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { CATEGORY_COLORS, CATEGORY_ICONS, STATUS_META, detailFact, evaluationTypeIcon } from '@/config';
import { softCard, RADIUS } from '@/theme/surfaces';
import { thaiShortDate, thaiShortDateTime } from '@/utils/dateTime';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import { uiPx } from '@/lib/fontScale';


/**
 * Detail of one evaluated student or group in one assignment — shared by
 * score/view-scores/view (staff, scope "all") and score/my-scores/view (own result, scope "my").
 * `header` goes on top, `footer` under the answers.
 */
export default function ScoreResultDetail({ row, header, footer, testId, scope = 'all' }: { row: ScoreResultRow; header: React.ReactNode; footer?: React.ReactNode; testId: string; scope?: 'all' | 'my' }) {
  const [search, setSearch] = React.useState('');
  const [evaluatorId, setEvaluatorId] = React.useState('all');
  const [status, setStatus] = React.useState('all');

  const { assignment, target, matches, result } = row;
  const state = RESULT_STATE_META[row.resultState];
  const values = matches.flatMap((match) => !isSubmitted(match.task.latest_response) || match.task.latest_response.score_percent == null ? [] : [match.task.latest_response.score_percent]);
  const average = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  // raw points (got / full marks) of each submitted evaluator — shown first, percent under it
  const rawScores = matches.flatMap((match) => {
    const response = match.task.latest_response;
    return isSubmitted(response) && response.total_score != null && response.max_score ? [{ got: response.total_score, max: response.max_score }] : [];
  });
  const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const round2 = (v: number) => Math.round(v * 100) / 100;
  const raw = (got: number, max: number) => <>{fmtScore(round2(got))}<Box component="span" sx={{ ml: 0.5, fontSize: '0.6em', fontWeight: 500, color: 'text.secondary' }}>/ {fmtScore(round2(max))}</Box></>;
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
  const isGroup = target.target_type === 'GROUP';
  const targetMode = isGroup ? 'group' : 'individual';
  const targetColor = CATEGORY_COLORS.evaluationMode[targetMode];
  const typeMeta = evaluationTypeMeta(assignment.evaluation_type);
  // ไอคอนสี + พื้นเทาอ่อน — แบบเดียวกับการ์ดข้อมูลของหน้าทำแบบประเมิน / ประวัติการประเมิน
  const fact = (key: Parameters<typeof detailFact>[0], icon?: Parameters<typeof detailFact>[1]) => {
    const meta = detailFact(key, icon);
    return [meta.icon, meta.color] as const;
  };
  const facts: [string, string, SvgIconComponent, string][] = [
    // รูปแบบ = ประเภทการประเมิน ใช้ไอคอน/สีของประเภทนั้นจาก config
    ['รูปแบบ', typeMeta.label, evaluationTypeIcon(assignment.evaluation_type) ?? CATEGORY_ICONS.evaluationMode.UNKNOWN, typeMeta.color],
    ['กำหนดส่ง', thaiShortDate(assignment.due_at), ...fact('DUE_AT')],
    ['การเปิดเผย', assignment.is_anonymous ? 'ไม่เปิดเผยผู้ประเมิน' : 'แสดงชื่อผู้ประเมิน', ...fact('VISIBILITY', assignment.is_anonymous ? 'ANONYMOUS' : undefined)],
    ['คำนวณล่าสุด', result?.calculated_at ? thaiShortDateTime(result.calculated_at) : 'ยังไม่คำนวณ', ...fact('CALCULATED_AT')],
  ];
  const filtersActive = Boolean(search || evaluatorId !== 'all' || status !== 'all');

  return (
    <Stack spacing={3}>
      {header}

      {/* who and what — identity on the left, the result badge on the right, assignment facts underneath */}
      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 } })}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
            <UserAvatar name={target.name} color={targetColor} size={52}>{isGroup ? <GroupsOutlinedIcon /> : undefined}</UserAvatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }} data-testid={`${testId}-target-name`}>{target.name}</Typography>
                <Chip size="sm" variant="soft" color={targetColor} icon={CATEGORY_ICONS.evaluationMode[targetMode]} label={isGroup ? 'กลุ่ม' : `รายบุคคล ${target.code}`} />
              </Stack>
              <Typography sx={{ mt: 0.25, fontWeight: 500 }} data-testid={`${testId}-assignment-title`}>{assignment.title}</Typography>
              <Typography variant="body2" color="text.secondary" data-testid={`${testId}-course`}>{assignment.course.course_code} {assignment.course.name}</Typography>
            </Box>
          </Stack>
          <Box sx={{ textAlign: { sm: 'right' }, flexShrink: 0 }}>
            <Chip size="sm" variant="soft" color={state.color} icon={STATUS_META.result[row.resultState].icon} label={state.label} testId={`${testId}-result-state`} />
            {assignment.pass_threshold != null && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }} data-testid={`${testId}-pass-threshold`}>เกณฑ์ผ่าน {assignment.pass_threshold}%</Typography>}
          </Box>
        </Stack>
        <Box sx={{ mt: 2, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 1 }}>
          {facts.map(([label, value, Icon, color]) => (
            <Stack key={label} direction="row" spacing={1.25} sx={(theme) => ({ alignItems: 'center', p: 1.5, minWidth: 0, borderRadius: RADIUS.card, bgcolor: alpha(theme.palette.text.primary, 0.03) })}>
              <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(36), height: uiPx(36), flexShrink: 0, borderRadius: 1.5, bgcolor: alpha(color, 0.12), color }}>
                <Icon sx={{ fontSize: 20 }} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{label}</Typography>
                <Typography variant="body2" noWrap title={value} sx={{ fontWeight: 600 }}>{value}</Typography>
              </Box>
            </Stack>
          ))}
        </Box>
      </Card>

      {/* headline numbers */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId={`${testId}-kpi-score`} label="คะแนนที่บันทึก" value={result?.final_score != null && result?.max_score ? raw(result.final_score, result.max_score) : row.score == null ? (assignment.has_scoring ? '-' : 'ไม่มีคะแนน') : `${row.score.toFixed(1)}%`} icon={EmojiEventsOutlinedIcon} color={state.color} caption={row.score != null && result?.max_score ? `คิดเป็น ${row.score.toFixed(1)}%, ${state.label}` : state.label} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId={`${testId}-kpi-average`} label="คะแนนเฉลี่ยผู้ประเมิน" value={rawScores.length ? raw(mean(rawScores.map((r) => r.got)), mean(rawScores.map((r) => r.max))) : values.length ? `${average.toFixed(1)}%` : '-'} icon={InsightsOutlinedIcon} color={ACCENT.blue} caption={values.length ? `คิดเป็น ${average.toFixed(1)}%, จาก ${values.length} คะแนน` : 'ยังไม่มีคะแนน'} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId={`${testId}-kpi-range`} label="ต่ำสุด ถึง สูงสุด" value={rawScores.length ? <>{fmtScore(round2(Math.min(...rawScores.map((r) => r.got))))} ถึง {raw(Math.max(...rawScores.map((r) => r.got)), rawScores[0].max)}</> : values.length ? `${Math.min(...values).toFixed(1)}% ถึง ${Math.max(...values).toFixed(1)}%` : '-'} icon={StackedLineChartOutlinedIcon} color={ACCENT.amber} caption={values.length ? `${Math.min(...values).toFixed(1)}% ถึง ${Math.max(...values).toFixed(1)}%, ห่างกัน ${(Math.max(...values) - Math.min(...values)).toFixed(1)}%` : 'ยังไม่มีคะแนน'} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId={`${testId}-kpi-submitted`} label="ผู้ประเมินส่งแล้ว" value={`${row.submittedCount}/${row.evaluatorCount}`} icon={HowToRegOutlinedIcon} color={ACCENT.violet} caption={`คิดเป็น ${completion}%`} /></Grid>
      </Grid>

      {/* team members — same layout as evaluation/my-evaluations */}
      {isGroup && (
        <Card data-testid={`${testId}-members`} sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5 })}>
          <TeamMembers members={(target.members ?? []).map(toTeamMember)} />
        </Card>
      )}

      {/* filters for the evaluators and answers below */}
      <FilterBar
        testId={testId}
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาคำถามหรือคำตอบ…' }}
        filters={[
          { key: 'evaluator', label: 'ผู้ประเมิน', value: evaluatorId, onChange: setEvaluatorId, minWidth: 200, options: [{ value: 'all', label: 'ผู้ประเมินทั้งหมด' }, ...matches.map((match, index) => ({ value: match.id, label: evaluatorName(assignment, match, index) }))] },
          { key: 'status', label: 'สถานะ', value: status, onChange: setStatus, minWidth: 150, options: [{ value: 'all', label: 'ทุกสถานะ' }, { value: 'submitted', label: 'ส่งแล้ว' }, { value: 'pending', label: 'ยังไม่ส่ง' }] },
        ]}
        active={filtersActive}
        onReset={() => { setSearch(''); setEvaluatorId('all'); setStatus('all'); }}
      />

      <EvaluatorScoreCompare assignment={assignment} matches={shownMatches} allMatches={matches} selectedId={evaluatorId} onSelect={setEvaluatorId} testId={testId} />

      <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, p: 2.5, pt: 0.5 })}>
        {shownFields.length
          ? <AnswerResults assignment={{ ...assignment, fields: shownFields }} matches={shownMatches} testId={`${testId}-answers`} scope={scope} />
          : <EmptyState size="sm" icon={SearchOffRoundedIcon} title={`ไม่พบคำถามหรือคำตอบที่ตรงกับ “${search}”`} description="ลองใช้คำค้นอื่น" testId={`${testId}-answers-empty`} />}
      </Card>

      {footer}
    </Stack>
  );
}

/** แปลงสมาชิกจากรายงานคะแนนให้อยู่ในรูปแบบเดียวกับหน้า my-evaluations (role เป็น code) */
function toTeamMember(member: ReportMemberDto): MyEvaluationTargetMemberDto {
  const roleName = member.role ?? '';
  const role = /หัวหน้า/.test(roleName) ? 'LEADER' : /ที่ปรึกษา/.test(roleName) ? 'ADVISOR' : 'MEMBER';
  return { user_id: member.user_id, code: member.student_code ?? '', name: member.name, role, role_name: roleName, position: member.position };
}
