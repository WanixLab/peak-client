'use client';

import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import LoadErrorState from '@/components/common/LoadErrorState';
import EmptyState from '@/components/common/EmptyState';
import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Box, ButtonBase, Card, Pagination, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import type HistoryIcon from '@mui/icons-material/History';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import TrendingDownRoundedIcon from '@mui/icons-material/TrendingDownRounded';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Chip from '@/components/common/Chip';
import UserAvatar from '@/components/common/UserAvatar';
import FormRenderer from '@/components/form-management/renderer/FormRenderer';
import { ANSWER_VIEW_STYLES } from '@/components/form-management/renderer/answerStyles';
import LevelScoring from '@/components/evaluation/LevelScoring';
import TeamMembers from '@/components/evaluation/TeamMembers';
import { toTasks } from '@/components/evaluation/useMyEvaluations';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { percentTone } from '@/components/assignment/formKit';
import type { EvaluationHistoryDetailDto, EvaluationHistoryItemDto } from '@/models';
import { EVAL_TYPE_META, type EvalType } from '@/data/formManagement';
import { HISTORY_PATH, historyViewHref } from '@/data/evaluationHistory';
import * as historyService from '@/services/evaluationHistoryService';
import { ApiError } from '@/services/apiClient';
import { ACCENT } from '@/theme/accents';
import { CATEGORY_COLORS, detailFact } from '@/config';
import { userTypeColor } from '@/theme/userTypeColors';
import { softCard, RADIUS } from '@/theme/surfaces';
import { thaiShortDateTime } from '@/utils/dateTime';
import { uiPx } from '@/lib/fontScale';

const typeMetaOf = (type: string) =>
  EVAL_TYPE_META[type as EvalType] ?? { label: type, color: ACCENT.slate };

/** ผู้ประเมินต่อหน้า — เท่ากับ "คะแนนจากผู้ประเมิน" ของหน้า score/view-scores/view */
const PEERS_PER_PAGE = 5;

const round = (value: number) => Math.round(value * 100) / 100;

/** หัวการ์ดย่อย */
function CardTitle({ title, caption, captionTestId }: { title: string; caption?: string; captionTestId?: string }) {
  return (
    <Box sx={{ mb: 1.75 }}>
      <Typography variant="subtitle2">{title}</Typography>
      {caption && <Typography variant="caption" color="text.secondary" data-testid={captionTestId}>{caption}</Typography>}
    </Box>
  );
}

/** เลือกครั้งที่ส่ง + คะแนนที่เปลี่ยนจากครั้งก่อน */
function AttemptSwitcher({ attempts, current, onSelect }: {
  attempts: EvaluationHistoryDetailDto['attempts'];
  current: number;
  onSelect: (attempt: number) => void;
}) {
  return (
    <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2.5, sm: 3 } })} data-testid="evaluation-history-attempts">
      <CardTitle title="ครั้งที่ส่ง" caption={`ส่งทั้งหมด ${attempts.length} ครั้ง เลือกเพื่อดูคำตอบของแต่ละครั้ง`} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(200px, 1fr))' }, gap: 1.25 }}>
        {attempts.map((attempt, index) => {
          const active = attempt.attempt_no === current;
          const previous = index > 0 ? attempts[index - 1].score : null;
          const delta = attempt.score && previous ? round(attempt.score.percent - previous.percent) : null;
          const tone = attempt.score ? percentTone(attempt.score.percent) : ACCENT.slate;
          return (
            <ButtonBase
              key={attempt.attempt_no}
              onClick={() => onSelect(attempt.attempt_no)}
              aria-pressed={active}
              data-testid={`evaluation-history-attempt-${attempt.attempt_no}`}
              sx={{
                display: 'block', textAlign: 'left', p: 1.5, borderRadius: RADIUS.card, border: '1px solid',
                borderColor: active ? 'primary.main' : 'divider',
                bgcolor: (theme) => (active ? alpha(theme.palette.primary.main, 0.06) : 'transparent'),
                transition: 'border-color .15s, background-color .15s',
                '&:hover': { borderColor: active ? 'primary.main' : 'text.disabled' },
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>ครั้งที่ {attempt.attempt_no}</Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: tone, fontVariantNumeric: 'tabular-nums' }}>
                  {attempt.score ? `${attempt.score.percent}%` : '-'}
                </Typography>
              </Stack>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1, mt: 0.25 }}>
                <Typography variant="caption" color="text.secondary">{thaiShortDateTime(attempt.submitted_at)}</Typography>
                {delta != null && delta !== 0 && (
                  <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', color: delta > 0 ? ACCENT.green : ACCENT.red }}>
                    {delta > 0 ? <TrendingUpRoundedIcon sx={{ fontSize: 16 }} /> : <TrendingDownRoundedIcon sx={{ fontSize: 16 }} />}
                    <Typography variant="caption" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {delta > 0 ? '+' : ''}{delta}%
                    </Typography>
                  </Stack>
                )}
              </Stack>
            </ButtonBase>
          );
        })}
      </Box>
    </Card>
  );
}

/** ผลของผู้ประเมินทุกคนที่ประเมินเป้าหมายเดียวกัน + ค่าเฉลี่ย */
function PeerScores({ peers, currentId }: { peers: EvaluationHistoryItemDto[]; currentId: string }) {
  const primary = useTheme().palette.primary.main;
  const scored = peers.filter((peer) => peer.score);
  const averageRaw = scored.length
    ? { raw: round(scored.reduce((sum, peer) => sum + peer.score!.raw, 0) / scored.length), max: round(scored.reduce((sum, peer) => sum + peer.score!.max, 0) / scored.length) }
    : null;
  const average = scored.length ? round(scored.reduce((sum, peer) => sum + peer.score!.percent, 0) / scored.length) : null;
  // รายการนี้ปักไว้บนสุดทุกหน้าเพื่อใช้เทียบ — แบ่งหน้าเฉพาะผู้ประเมินคนอื่น (หน้าละเท่ากับ "คะแนนจากผู้ประเมิน")
  const mine = peers.find((peer) => peer.id === currentId);
  const others = peers.filter((peer) => peer.id !== currentId);
  const [page, setPage] = React.useState(1);
  const pages = Math.max(1, Math.ceil(others.length / PEERS_PER_PAGE));
  const currentPage = Math.min(page, pages);
  const shown = [
    ...(mine ? [mine] : []),
    ...others.slice((currentPage - 1) * PEERS_PER_PAGE, currentPage * PEERS_PER_PAGE),
  ];
  return (
    <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2.5, sm: 3 } })} data-testid="evaluation-history-peers">
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <CardTitle title="เทียบกับผู้ประเมินคนอื่น" caption={`ผู้ประเมิน ${peers.length} คน ใช้ผลการส่งครั้งล่าสุดของแต่ละคน`} captionTestId="evaluation-history-peers-count" />
        {average != null && (
          <Box sx={{ textAlign: 'right', flexShrink: 0 }} data-testid="evaluation-history-peers-average">
            <Typography variant="caption" color="text.secondary">ค่าเฉลี่ย</Typography>
            <Typography variant="h6" sx={{ lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>
              {averageRaw
                ? <>{averageRaw.raw}<Box component="span" sx={{ fontWeight: 500, fontSize: 13, color: 'text.secondary' }}> / {averageRaw.max}</Box></>
                : `${average}%`}
            </Typography>
            {averageRaw && <Typography variant="caption" component="div" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>{average}%</Typography>}
          </Box>
        )}
      </Stack>
      <Stack spacing={1}>
        {shown.map((peer) => {
          const current = peer.id === currentId;
          const tone = peer.score ? percentTone(peer.score.percent) : ACCENT.slate;
          return (
            <Stack
              key={peer.id}
              direction="row"
              spacing={1.5}
              data-testid="evaluation-history-peer-row"
              // hover แบบเดียวกับ "คะแนนจากผู้ประเมิน" ของหน้า score/view-scores/view
              sx={(theme) => ({
                alignItems: 'center', p: 1.25, borderRadius: RADIUS.card, transition: 'background-color .15s',
                bgcolor: current ? alpha(theme.palette.primary.main, 0.06) : 'transparent',
                outline: current ? `1px solid ${alpha(theme.palette.primary.main, 0.35)}` : 'none',
                '&:hover': { bgcolor: alpha(theme.palette.text.primary, 0.035) },
              })}
            >
              <UserAvatar name={peer.evaluator.name} src={peer.evaluator.profile_url} color={userTypeColor(peer.evaluator.user_type_code ?? null)} size={36} />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600 }} data-testid="evaluation-history-peer-name">{peer.evaluator.name}</Typography>
                  {current && <Chip size="sm" variant="plain" color={primary} label="รายการนี้" />}
                  {peer.is_mine && !current && <Chip size="sm" variant="plain" color={ACCENT.violet} label="คุณ" />}
                </Stack>
                {/* แถบคะแนน + เส้นค่าเฉลี่ย (ชี้เพื่อดูค่า) */}
                <Tooltip title={peer.score ? `${peer.score.raw} / ${peer.score.max} คะแนน (${peer.score.percent}%)` : 'ไม่มีคะแนน'}>
                  <Box sx={{ position: 'relative', height: 12, mt: 0.5 }}>
                    <Box sx={(theme) => ({ position: 'absolute', inset: '3px 0', borderRadius: 99, bgcolor: alpha(theme.palette.text.primary, 0.06) })} />
                    {peer.score && <Box sx={{ position: 'absolute', top: 3, bottom: 3, left: 0, width: `${Math.min(100, peer.score.percent)}%`, borderRadius: 99, bgcolor: alpha(tone, 0.75) }} />}
                    {average != null && scored.length > 1 && (
                      <Tooltip title={`ค่าเฉลี่ย ${average}%`}>
                        <Box sx={{ position: 'absolute', top: -2, bottom: -2, left: `${Math.min(100, average)}%`, width: 2, ml: '-1px', borderRadius: 1, bgcolor: 'text.secondary' }} />
                      </Tooltip>
                    )}
                  </Box>
                </Tooltip>
              </Box>
              <Box sx={{ textAlign: 'right', flexShrink: 0, minWidth: 72 }}>
                {/* คะแนนดิบเป็นหลัก ร้อยละเป็นรอง — แบบ "คะแนนจากผู้ประเมิน" */}
                <Typography sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  {peer.score
                    ? <>{peer.score.raw}<Box component="span" sx={{ fontWeight: 500, fontSize: 13, color: 'text.secondary' }}> / {peer.score.max}</Box></>
                    : '-'}
                </Typography>
                {peer.score && (
                  <Typography variant="caption" component="div" sx={{ fontVariantNumeric: 'tabular-nums', color: 'text.secondary' }} data-testid="evaluation-history-peer-percent">
                    {peer.score.percent}%
                  </Typography>
                )}
                {peer.score && average != null && scored.length > 1 && Math.abs(peer.score.percent - average) >= 0.05 && (
                  <Typography variant="caption" component="div" sx={{ fontVariantNumeric: 'tabular-nums', color: peer.score.percent >= average ? ACCENT.green : ACCENT.red }}>
                    {peer.score.percent >= average ? '+' : ''}{round(peer.score.percent - average)}% จากเฉลี่ย
                  </Typography>
                )}
              </Box>
            </Stack>
          );
        })}
      </Stack>
      <Stack sx={{ mt: 1.5, alignItems: 'center' }}>
        <Pagination data-testid="evaluation-history-peers-pagination" count={pages} page={currentPage} onChange={(_, value) => setPage(value)} showFirstButton showLastButton size="small" shape="rounded" color="primary" />
      </Stack>
    </Card>
  );
}

export default function EvaluationHistoryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const attempt = React.useMemo(() => {
    const params = new URLSearchParams(queryString);
    const value = Number(params.get('attempt'));
    return Number.isInteger(value) && value > 0 ? value : undefined;
  }, [queryString]);
  const requestKey = `${id}?${queryString}`;
  const [state, setState] = React.useState<{ key: string; detail?: EvaluationHistoryDetailDto; error: string } | null>(null);

  React.useEffect(() => {
    let active = true;
    historyService.getDetail(id, { attempt }).then((detail) => {
      if (active) setState({ key: requestKey, detail, error: '' });
    }).catch((err: unknown) => {
      // 404 = ไม่มีรายการนี้ (ถูกลบหรือลิงก์ผิด) แสดงหน้า "ไม่พบ" แทนข้อความโหลดไม่สำเร็จ
      if (active) setState({ key: requestKey, error: err instanceof ApiError && err.status === 404 ? '' : err instanceof Error ? err.message : 'โหลดประวัติการประเมินไม่สำเร็จ' });
    });
    return () => { active = false; };
  }, [id, attempt, requestKey]);

  // ระหว่างสลับครั้งที่ส่ง/รายการ ยังแสดงข้อมูลเดิมไว้ก่อน (ไม่กระพริบเป็น skeleton)
  const [shown, setShown] = React.useState<typeof state>(null);
  if (state && state !== shown && state.key === requestKey) setShown(state);
  const detail = shown?.detail;
  const record = detail?.item;
  const task = React.useMemo(() => (detail ? toTasks(detail.evaluation).tasks[0] : undefined), [detail]);
  const fieldScores = React.useMemo(
    () => Object.fromEntries((detail?.field_scores ?? []).map((score) => [score.field_id, { raw: score.raw, max: score.max }])),
    [detail],
  );
  useBreadcrumbLabel(id, record?.assignment_title);

  if (!shown) return <PageSkeleton variant="detail" />;
  if (!detail || !record) {
    return (
      <Stack spacing={3}>
        <PageHeader testId="evaluation-history-detail-header" eyebrow="ประวัติการประเมิน" icon={HistoryOutlinedIcon} title="รายละเอียดประวัติการประเมิน" description="คำตอบและคะแนนของการประเมินที่ส่งแล้ว"
          actions={<HeaderActionGroup><HeaderBackAction label="กลับไปประวัติการประเมิน" onClick={() => router.push(HISTORY_PATH)} testId="evaluation-history-back-button" /></HeaderActionGroup>} />
        {shown.error
          ? <LoadErrorState panel message={shown.error} title="โหลดประวัติการประเมินไม่สำเร็จ" onRetry={() => window.location.reload()} testId="evaluation-history-detail-load-error" />
          : <EmptyState panel icon={SearchOffRoundedIcon} title={<span data-testid="evaluation-history-detail-not-found">ไม่พบประวัติการประเมินนี้</span>} description="อาจถูกลบไปแล้ว ลองกลับไปเลือกจากรายการอีกครั้ง" />}
      </Stack>
    );
  }

  const loading = shown.key !== requestKey;
  const typeMeta = typeMetaOf(record.evaluation_type);
  const score = record.score;
  const color = score ? percentTone(score.percent) : ACCENT.slate;
  const isGroup = record.target.type === 'group';
  const members = task?.target.members ?? [];
  const fact = (key: Parameters<typeof detailFact>[0], tone?: string) => {
    const meta = detailFact(key);
    return [meta.icon, tone ?? meta.color] as const;
  };
  // test id ของค่าในการ์ดสรุป เรียงตามลำดับของ facts
  const SUMMARY_FACT_KEYS = ['score', 'form', 'submitted-at', 'attempt', 'answered', 'evaluator'] as const;
  const facts: [string, string, typeof HistoryIcon, string, React.ReactNode?][] = [
    ['คะแนนที่ได้', score ? `${score.raw} / ${score.max} (${score.percent}%)` : '-', ...fact('SCORE', score ? color : undefined)],
    ['แบบฟอร์ม', `${record.form_name} v${record.form_version_no}`, ...fact('FORM')],
    ['วันที่ส่ง', thaiShortDateTime(record.submitted_at), ...fact('SUBMITTED_AT')],
    ['ครั้งที่ส่ง', `ครั้งที่ ${record.attempt_no} จาก ${detail.attempts.length} ครั้ง`, ...fact('ATTEMPT')],
    ['จำนวนข้อที่ตอบ', `${record.answered_count} ข้อ`, ...fact('ANSWERED')],
    ['ผู้ประเมิน', record.is_mine ? `${record.evaluator.name} (คุณ)` : record.evaluator.name, ...fact('EVALUATOR'),
      <UserAvatar key="evaluator" name={record.evaluator.name} src={record.evaluator.profile_url} color={userTypeColor(record.evaluator.user_type_code ?? null)} size={36} />],
  ];

  return (
    <Stack spacing={3} sx={{ opacity: loading ? 0.6 : 1, transition: 'opacity .15s' }} aria-busy={loading}>
      <PageHeader
        testId="evaluation-history-detail-header"
        eyebrow="ประวัติการประเมิน"
        icon={HistoryOutlinedIcon}
        title={record.assignment_title}
        description={record.course}
        actions={(
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            <Button variant="solid" color="#ffffff" startIcon={ArrowBackRoundedIcon} onClick={() => router.push(HISTORY_PATH)} data-testid="evaluation-history-back-button">กลับไปประวัติการประเมิน</Button>
          </Stack>
        )}
      />

      {/* การ์ดข้อมูล: ผู้รับการประเมิน + ชิป แล้วตามด้วยรายละเอียดการส่ง (แบบเดียวกับหน้าทำแบบประเมิน) */}
      <Card sx={softCard} data-testid="evaluation-history-summary">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: { xs: 2.5, sm: 3 }, justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
          <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center', minWidth: 0 }}>
            {isGroup
              ? <UserAvatar name={record.target.name} color={CATEGORY_COLORS.group} size={52}><GroupsOutlinedIcon /></UserAvatar>
              : <UserAvatar name={record.target.name} src={task?.target.profile_url} color={userTypeColor(task?.target.user_type_code ?? null)} size={52} />}
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">{isGroup ? 'กลุ่มที่รับการประเมิน' : 'ผู้รับการประเมิน'}</Typography>
              <Typography variant="h6" sx={{ lineHeight: 1.3, overflowWrap: 'anywhere' }}>{record.target.name}</Typography>
              {!isGroup && record.target.code && <Typography variant="body2" color="text.secondary">{record.target.code}</Typography>}
            </Box>
          </Stack>
          {/* ชิปอยู่ขวาของหัวการ์ด เหมือนหน้าทำแบบประเมิน */}
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, flexShrink: 0 }}>
            <Chip variant="plain" color={typeMeta.color} label={typeMeta.label} />
            <Chip variant="plain" color={ACCENT.green} icon={CheckCircleOutlineIcon} label="ส่งแล้ว" />
          </Stack>
        </Stack>


        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: `repeat(${facts.length}, minmax(0, 1fr))` }, gap: 1.25, px: { xs: 2.5, sm: 3 }, pb: { xs: 2.5, sm: 3 } }}>
          {facts.map(([label, value, Icon, factColor, avatar], index) => (
            <Stack key={label} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.5, minWidth: 0, borderRadius: RADIUS.card, bgcolor: (theme) => alpha(theme.palette.text.primary, 0.03) }}>
              {avatar ?? <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(36), height: uiPx(36), flexShrink: 0, borderRadius: 1.5, bgcolor: alpha(factColor, 0.12), color: factColor }}>
                <Icon sx={{ fontSize: 20 }} />
              </Box>}
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>{label}</Typography>
                <Typography variant="body2" noWrap title={value} sx={{ fontWeight: 600 }} data-testid={`evaluation-history-summary-${SUMMARY_FACT_KEYS[index]}`}>{value}</Typography>
              </Box>
            </Stack>
          ))}
        </Box>

        {members.length > 0 && (
          // เส้นคั่นเว้นระยะจากขอบการ์ดเท่ากับเนื้อหา ไม่ลากชิดขอบ
          <Box sx={{ px: { xs: 2.5, sm: 3 }, pb: { xs: 2.5, sm: 3 } }}>
            <Box sx={{ pt: { xs: 2.5, sm: 3 }, borderTop: '1px solid', borderColor: 'divider' }}>
              <TeamMembers members={members} />
            </Box>
          </Box>
        )}
      </Card>

      {detail.attempts.length > 1 && (
        <AttemptSwitcher
          attempts={detail.attempts}
          current={record.attempt_no}
          onSelect={(no) => router.replace(historyViewHref(id, no))}
        />
      )}

      {detail.peers.length > 1 && <PeerScores peers={detail.peers} currentId={record.id} />}

      {/* คำตอบของครั้งที่เลือก (อ่านอย่างเดียว) + คะแนนรายข้อ */}
      {task ? (
        <Stack spacing={2} data-testid="evaluation-history-answers">
          <FormRenderer
            key={`${task.id}-${record.attempt_no}`}
            draft={task.assignment.form_version.draft}
            formData={task.response.answers}
            onChange={() => {}}
            readOnly
            fieldScores={fieldScores}
            styles={ANSWER_VIEW_STYLES}
            showProgress={false}
            surfaceProps={{ maxWidth: 'none', sx: { px: { xs: 0, sm: 0 }, py: { xs: 0, sm: 0 }, bgcolor: 'transparent' } }}
          />
          {task.level_criteria.length > 0 && (
            <LevelScoring
              criteria={task.level_criteria}
              value={task.response.level_scores}
              onChange={() => {}}
              readOnly
              color={task.color}
              showErrors={false}
            />
          )}
        </Stack>
      ) : (
        <EmptyState size="sm" icon={SearchOffRoundedIcon} title="ไม่พบคำตอบของการประเมินนี้" />
      )}
    </Stack>
  );
}
