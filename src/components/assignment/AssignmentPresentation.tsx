'use client';

import * as React from 'react';
import { Box, ButtonBase, CircularProgress, InputBase } from '@mui/material';
import { alpha } from '@mui/material/styles';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import UserAvatar from '@/components/common/UserAvatar';
import EvaluationPresentation, { INK, size } from '@/components/evaluation/EvaluationPresentation';
import { presentationSections, type PresentationItem, type PresentationSection } from '@/components/evaluation/presentationItems';
import { toTasks } from '@/components/evaluation/useMyEvaluations';
import { CATEGORY_COLORS } from '@/config';
import type { AssignmentResultRowDto, AssignmentTargetEvaluationsDto } from '@/models';
import { getResults, getTargetEvaluations } from '@/services/evaluatorAssignmentService';
import { RADIUS } from '@/theme/surfaces';
import { userTypeColor } from '@/theme/userTypeColors';
import { errorMessage } from '@/utils/errorMessage';
import { assignmentResultMeta } from './AssignmentResultsDialog';

const round = (value: number) => Number(value.toFixed(2));
const roundMax = (value: number | null) => (value == null ? undefined : round(value));
const codeOf = (row: AssignmentResultRowDto) => row.target.code?.trim() || undefined;

/** คะแนนสรุปรายหัวข้อ ตามด้วยคะแนนและความคิดเห็นของผู้ประเมินทีละคน (แต่ละคนขึ้นหน้าใหม่) */
function sectionsOf(data: AssignmentTargetEvaluationsDto): PresentationSection[] {
  const { result } = data;
  const summary: PresentationSection[] = result?.details.length ? [{
    id: 'result',
    title: `สรุปผลจากผู้ประเมิน ${result.evaluator_count} คน`,
    items: result.details.map((detail, index): PresentationItem => ({
      id: detail.rubric_criteria_id,
      number: index + 1,
      question: detail.label,
      answered: detail.score != null,
      isComment: false,
      ...(detail.score != null && { score: round(detail.score), maxScore: roundMax(detail.max_score) }),
    })),
  }] : [];
  const answers = toTasks(data.evaluations).tasks.flatMap((task) =>
    presentationSections(task.assignment.form_version.draft, task.response.answers, task.level_criteria, task.response.level_scores)
      .map((section, index) => ({ ...section, id: `${task.id}-${section.id}`, byline: `ผู้ประเมิน ${task.evaluator_name}`, pageBreak: index === 0 })));
  return [...summary, ...answers];
}

/** ข้อความกลางจอระหว่างโหลด / โหลดไม่สำเร็จ / ไม่มีข้อมูล */
function Notice({ children }: { children: React.ReactNode }) {
  return <Box role="status" sx={{ height: '100%', display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 2, textAlign: 'center', fontSize: size(26), color: INK.muted }}>{children}</Box>;
}
const Loading = ({ label }: { label: string }) => <Notice><CircularProgress sx={{ color: INK.accent }} />{label}</Notice>;
const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <Notice>{message}<Button variant="soft" color={INK.accent} onClick={onRetry} data-testid="assignment-presentation-retry-button">ลองอีกครั้ง</Button></Notice>
);

/** หน้าแรกของโหมดขึ้นจอ: ค้นหาและเลือกผู้ถูกประเมิน — รายที่ยังไม่มีใครส่งเลือกไม่ได้ */
function TargetPicker({ rows, onPick }: { rows: AssignmentResultRowDto[]; onPick: (row: AssignmentResultRowDto) => void }) {
  const [query, setQuery] = React.useState('');
  const keyword = query.trim().toLocaleLowerCase();
  const matched = rows.filter((row) => `${codeOf(row) ?? ''} ${row.target.name}`.toLocaleLowerCase().includes(keyword));
  return (
    <Box sx={{ py: size(24) }}>
      <InputBase
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="ค้นหาชื่อหรือรหัส"
        startAdornment={<SearchRoundedIcon sx={{ mr: 1, color: INK.muted }} />}
        inputProps={{ 'aria-label': 'ค้นหาผู้ถูกประเมิน', 'data-testid': 'assignment-presentation-search-input' }}
        sx={{ width: '100%', maxWidth: 420, height: 48, px: 1.75, mb: size(20), borderRadius: RADIUS.card, bgcolor: INK.canvas, color: INK.text, fontSize: 17, '&.Mui-focused': { boxShadow: `inset 0 0 0 2px ${INK.accent}` }, '& input::placeholder': { color: INK.muted, opacity: 1 } }}
      />
      {!matched.length && <Box sx={{ py: size(60), textAlign: 'center', fontSize: size(24), color: INK.muted }}>{rows.length ? 'ไม่พบรายชื่อที่ตรงกับคำค้น' : 'ยังไม่มีผู้ถูกประเมิน'}</Box>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' }, gap: 1.5 }}>
        {matched.map((row) => {
          const { target } = row;
          const meta = assignmentResultMeta(row);
          return (
            <ButtonBase
              key={`${target.type}:${target.id}`}
              disabled={!row.submitted_count}
              onClick={() => onPick(row)}
              data-testid="assignment-presentation-target"
              sx={{
                justifyContent: 'flex-start', gap: 2, p: 2, textAlign: 'left', fontFamily: 'inherit', color: INK.text,
                border: `1px solid ${INK.line}`, borderRadius: RADIUS.card, transition: 'border-color .15s, background-color .15s',
                '&:hover': { borderColor: INK.accent, bgcolor: alpha(INK.accent, 0.04) },
                '&.Mui-focusVisible': { outline: `3px solid ${INK.accent}`, outlineOffset: -2 },
                '&.Mui-disabled': { opacity: 0.5 },
              }}
            >
              {target.type === 'group'
                ? <UserAvatar name={target.name} color={CATEGORY_COLORS.group} size={44}><GroupsOutlinedIcon /></UserAvatar>
                : <UserAvatar name={target.name} color={userTypeColor(target.user_type?.code)} size={44} />}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.4, overflowWrap: 'anywhere' }}>{target.name}</Box>
                <Box sx={{ fontSize: 15, lineHeight: 1.5, color: INK.muted }}>{codeOf(row) && `รหัส ${codeOf(row)}, `}ส่งแล้ว {row.submitted_count} จาก {row.task_count} คน</Box>
              </Box>
              <Chip variant="plain" size="sm" label={meta.label} color={meta.color} icon={meta.icon} />
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

type Loaded<T> = { data?: T; error?: string };

/**
 * โหมดขึ้นจอของการมอบหมาย: เลือกผู้ถูกประเมินก่อน แล้วดึงคะแนน คำตอบ และความคิดเห็นของรายนั้น
 * เลื่อนพ้นหน้าสุดท้ายจะไปรายถัดไปที่มีคนส่งแล้ว
 */
export default function AssignmentPresentation({ assignmentId, title, onClose }: {
  assignmentId: string;
  title: string;
  onClose: () => void;
}) {
  const [list, setList] = React.useState<Loaded<AssignmentResultRowDto[]>>({});
  const [targetId, setTargetId] = React.useState<string | null>(null);
  // เก็บรายที่เปิดแล้วไว้ ย้อนกลับไปดูได้ทันที (ปิดโหมดนี้แล้วเปิดใหม่ = โหลดใหม่)
  const [details, setDetails] = React.useState<Record<string, Loaded<AssignmentTargetEvaluationsDto>>>({});
  const [attempt, setAttempt] = React.useState(0);
  const retry = () => setAttempt((value) => value + 1);

  React.useEffect(() => {
    let active = true;
    getResults(assignmentId)
      .then((data) => { if (active) setList({ data }); })
      .catch((reason: unknown) => { if (active) setList({ error: errorMessage(reason, 'โหลดรายชื่อไม่สำเร็จ') }); });
    return () => { active = false; };
  }, [assignmentId, attempt]);

  const detail = targetId ? details[targetId] : undefined;
  const loadedData = detail?.data;
  React.useEffect(() => {
    if (!targetId || loadedData) return;
    let active = true;
    getTargetEvaluations(assignmentId, targetId)
      .then((data) => { if (active) setDetails((current) => ({ ...current, [targetId]: { data } })); })
      .catch((reason: unknown) => { if (active) setDetails((current) => ({ ...current, [targetId]: { error: errorMessage(reason, 'โหลดผลการประเมินไม่สำเร็จ') } })); });
    return () => { active = false; };
  }, [assignmentId, targetId, loadedData, attempt]);

  const sections = React.useMemo(() => (loadedData ? sectionsOf(loadedData) : []), [loadedData]);
  const rows = (list.data ?? []).filter((row) => row.submitted_count > 0);
  const index = rows.findIndex((row) => row.target.id === targetId);
  const row = loadedData ?? rows[index];

  if (!targetId || !row) {
    return (
      <EvaluationPresentation
        title={title}
        targetName="เลือกผู้ถูกประเมิน"
        sections={[]}
        screen={list.data
          ? <TargetPicker rows={list.data} onPick={(picked) => setTargetId(picked.target.id)} />
          : list.error ? <LoadError message={list.error} onRetry={retry} /> : <Loading label="กำลังโหลดรายชื่อ" />}
        commentsShown
        onClose={onClose}
      />
    );
  }

  const score = row.result?.final_score;
  return (
    <EvaluationPresentation
      title={title}
      targetCode={codeOf(row)}
      targetName={row.target.name}
      sections={sections}
      status={assignmentResultMeta(row)}
      total={score == null ? undefined : { score: round(score), maxScore: roundMax(row.result!.max_score) }}
      people={{ index, count: rows.length, onChange: (next) => setTargetId(rows[next].target.id), onPick: () => setTargetId(null) }}
      screen={loadedData ? undefined : detail?.error ? <LoadError message={detail.error} onRetry={retry} /> : <Loading label="กำลังโหลดผลการประเมิน" />}
      commentsShown
      onClose={onClose}
    />
  );
}
