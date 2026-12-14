'use client';

import * as React from 'react';
import SectionHeader from '@/components/common/SectionHeader';
import { formatPercent } from './formatPercent';
import AssignmentKpiGrid from './AssignmentKpiGrid';
import Link from 'next/link';
import {
  Box,
  Card,
  CardContent,
  Grid,
  LinearProgress,
  Pagination,
  useMediaQuery,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import Chip from '@/components/common/Chip';
import KpiCard from '@/components/common/KpiCard';
import { ACCENT } from '@/theme/accents';
import { RADIUS, softCard } from '@/theme/surfaces';
import { ASSIGNMENT_STATUS_META, EVAL_TYPE_META } from '@/data/formManagement';
import type { EvaluatorAssignmentDto } from '@/models';
import { dueInfo, dueTone, formulaLabelOf, percentTone, thaiLongDate, thaiTime } from './formKit';
import { STATUS_ICON } from './AssignmentCard';
import EmptyState from '@/components/common/EmptyState';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import FilterBar from '@/components/common/FilterBar';
import UserAvatar from '@/components/common/UserAvatar';
import { CATEGORY_COLORS } from '@/config';
import { userTypeColor } from '@/theme/userTypeColors';

const PEOPLE_PAGE_SIZE = 10;
const GROUP_VIEW_PATH = '/academic-data/groups/view';

/** จำนวนที่มีผลคะแนนแล้ว ใช้ทั้งในหน้ารายละเอียดและปุ่มบน PageHeader */
export function assignmentScoreState(a: EvaluatorAssignmentDto) {
  // server เก่าไม่ส่งตัวเลขเหล่านี้ -> อนุมานจากงานที่ส่งแล้ว เพื่อไม่ปิดปุ่มผิด
  return {
    scoredTargets: a.scored_target_count ?? (a.submitted_count > 0 ? a.targets.length : 0),
    scoredRounds: a.series ? (a.series.scored_round_count ?? (a.submitted_count > 0 ? 1 : 0)) : 0,
  };
}

/** การ์ดหัวข้อ: ไอคอน ชื่อหัวข้อ จำนวน และเนื้อหา */
function SectionCard({ title, description, count, children, testId }: {
  icon: SvgIconComponent;
  title: string;
  description: string;
  count?: number;
  color: string;
  children: React.ReactNode;
  testId?: string;
}) {
  return (
    <Card data-testid={testId} sx={(theme) => ({ ...softCard(theme), minWidth: 0, height: '100%' })}>
      <CardContent sx={{ p: 2.5, height: '100%', display: 'flex', flexDirection: 'column', gap: 2, '&:last-child': { pb: 2.5 } }}>
        <SectionHeader title={title} description={description} meta={count != null ? `${count} รายการ` : undefined} />
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>{children}</Box>
      </CardContent>
    </Card>
  );
}

/** หัวข้อ-ค่า หนึ่งช่องในบล็อกรายละเอียด */
function DetailField({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{label}</Typography>
      <Typography component="div" variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere', mt: 0.25 }}>{value}</Typography>
      {hint && <Typography variant="caption" sx={{ display: 'block', color: tone ?? 'text.secondary', fontWeight: tone ? 600 : 400 }}>{hint}</Typography>}
    </Box>
  );
}

type PersonItem = { key: string; name: string; /** สีตามประเภทผู้ใช้หรือสีกลุ่ม */ color: string; sub?: string | null; url?: string | null; icon?: SvgIconComponent; href?: string };

/** รายชื่อพร้อมค้นหาและแบ่งหน้าละ 10 แบบสมาชิกในทีมของหน้าการประเมินของฉัน */
function PeopleList({ items, color, testId, emptyLabel }: { items: PersonItem[]; color: string; testId: string; emptyLabel: string }) {
  const theme = useTheme();
  const columns = useMediaQuery(theme.breakpoints.up('xl')) ? 2 : 1;
  const [query, setQuery] = React.useState('');
  const [page, setPage] = React.useState(1);
  if (!items.length) {
    return <EmptyState size="sm" icon={PeopleOutlinedIcon} color={color} title={emptyLabel} />;
  }
  const q = query.trim().toLocaleLowerCase();
  const matched = items.filter((p) => !q || [p.name, p.sub].filter(Boolean).join(' ').toLocaleLowerCase().includes(q));
  const pages = Math.max(1, Math.ceil(matched.length / PEOPLE_PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = matched.slice((current - 1) * PEOPLE_PAGE_SIZE, current * PEOPLE_PAGE_SIZE);
  const rowSx = { alignItems: 'center', px: 1.25, py: 1, borderRadius: RADIUS.card, bgcolor: alpha(theme.palette.text.primary, 0.03), minWidth: 0, color: 'inherit', textDecoration: 'none' } as const;

  return (
    <Stack spacing={1.5} sx={{ flex: 1 }}>
      <FilterBar
        disableCard
        testId={testId}
        search={{ value: query, onChange: (value) => { setQuery(value); setPage(1); }, placeholder: 'ค้นหาชื่อหรือรหัส' }}
        active={Boolean(query.trim())}
        onReset={() => { setQuery(''); setPage(1); }}
        actions={matched.length !== items.length ? <Typography variant="caption" color="text.secondary">{matched.length} จาก {items.length}</Typography> : undefined}
      />

      {!shown.length && <EmptyState size="sm" icon={SearchOffRoundedIcon} title="ไม่พบรายชื่อที่ตรงกับคำค้น" description="ลองใช้คำค้นอื่น" />}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 1 }} data-testid={`${testId}-list`}>
        {shown.map((p) => {
          const Icon = p.icon;
          const content = (
            <>
              <UserAvatar name={p.name} src={p.url} color={p.color} size={34}>{Icon ? <Icon sx={{ fontSize: 18 }} /> : undefined}</UserAvatar>
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" noWrap data-testid={`${testId}-name`}>{p.name}</Typography>
                {p.sub && <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{p.sub}</Typography>}
              </Box>
              {p.href && <ChevronRightRoundedIcon sx={{ fontSize: 20, color: 'text.secondary', flexShrink: 0 }} />}
            </>
          );
          return p.href ? (
            <Stack
              key={p.key}
              component={Link}
              href={p.href}
              direction="row"
              spacing={1.25}
              data-testid={`${testId}-link`}
              sx={{ ...rowSx, transition: 'background-color .15s', '&:hover': { bgcolor: alpha(p.color, 0.08) } }}
            >
              {content}
            </Stack>
          ) : (
            <Stack key={p.key} direction="row" spacing={1.25} sx={rowSx}>{content}</Stack>
          );
        })}
      </Box>
      <Pagination count={pages} page={current} onChange={(_, value) => setPage(value)} showFirstButton showLastButton size="small" shape="rounded" color="primary" sx={{ alignSelf: 'center', mt: 'auto !important', pt: 1 }} data-testid={`${testId}-pagination`} />
    </Stack>
  );
}

/** รายละเอียดการมอบหมายงานประเมิน แสดงแบบเต็มหน้า (ปุ่มดำเนินการอยู่ที่ PageHeader) */
export default function AssignmentDetail({ a }: { a: EvaluatorAssignmentDto }) {
  const theme = useTheme();
  const { scoredTargets, scoredRounds } = assignmentScoreState(a);
  const seriesRounds = a.series?.total_rounds ?? a.series?.round_count ?? null;
  const rubric = a.rubric;
  const typeMeta = EVAL_TYPE_META[a.evaluation_type] ?? { label: a.evaluation_type, color: ACCENT.violet };
  const status = ASSIGNMENT_STATUS_META[a.status];
  const total = a.task_count;
  const pct = total === 0 ? 0 : Math.round((a.submitted_count / total) * 100);
  const splitIds = new Set(a.topic_split.map((s) => s.evaluator_user_id));
  const allTopicEvaluators = a.evaluators.filter((e) => !splitIds.has(e.id));
  const due = dueInfo(a.due_at);
  const dueColor = dueTone(a.due_at);
  const progressTone = percentTone(pct);

  const evaluatorById = new Map(a.evaluators.map((e) => [e.id, e]));
  const topicRows = [
    ...a.topic_split.map((s) => ({
      id: s.evaluator_user_id,
      name: s.evaluator_name,
      url: evaluatorById.get(s.evaluator_user_id)?.profile_url,
      topics: s.topics as string[] | null,
    })),
    ...allTopicEvaluators.map((e) => ({ id: e.id, name: e.name, url: e.profile_url, topics: null as string[] | null })),
  ];

  return (
    <Stack spacing={3} data-testid="assignment-detail-page">
      <AssignmentKpiGrid>
          <KpiCard testId="assignment-detail-progress-kpi" label="ความคืบหน้า" value={total ? formatPercent(pct) : '-'} icon={TaskAltIcon} color={progressTone} caption={`ส่งแล้ว ${a.submitted_count} จาก ${total} งาน`} />
          <KpiCard testId="assignment-detail-evaluators-kpi" label="ผู้ประเมิน" value={a.evaluators.length} icon={AssignmentIndOutlinedIcon} color={ACCENT.blue} caption="คน" />
          <KpiCard testId="assignment-detail-targets-kpi" label="ผู้ถูกประเมิน" value={a.targets.length} icon={GroupsOutlinedIcon} color={ACCENT.violet} caption={`มีผลคะแนนแล้ว ${scoredTargets} ราย`} />
          <KpiCard testId="assignment-detail-due-kpi" label="กำหนดส่ง" value={thaiLongDate(a.due_at)} icon={EventBusyOutlinedIcon} color={dueColor} caption={due.label} />
      </AssignmentKpiGrid>

      {/* บล็อกรายละเอียดงาน รองจาก KPI */}
      <SectionCard icon={InfoOutlinedIcon} title="รายละเอียดงาน" description="ข้อมูลการมอบหมาย แบบฟอร์ม เกณฑ์คะแนน และกำหนดส่ง" color={ACCENT.blue} testId="assignment-detail-info">
        <Box>
          <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: 'wrap', mb: 1 }}>
            <Chip variant="soft" label={typeMeta.label} color={typeMeta.color} size="sm" testId="assignment-detail-type" />
            <Chip variant="soft" icon={STATUS_ICON[a.status]} label={status.label} color={status.color} size="sm" testId="assignment-detail-status" />
          </Stack>
          <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.4, overflowWrap: 'anywhere' }} data-testid="assignment-detail-title">{a.title}</Typography>
          <Typography variant="body2" color="text.secondary" data-testid="assignment-detail-course">{a.course.course_code} {a.course.name}</Typography>
          {a.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25, whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>{a.description}</Typography>
          )}
        </Box>

        <Box
          sx={{
            mt: 2,
            p: 2,
            borderRadius: RADIUS.card,
            bgcolor: alpha(theme.palette.text.primary, 0.03),
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
            columnGap: 3,
            rowGap: 2,
          }}
        >
          <DetailField label="แบบฟอร์ม" value={a.form.name} />
          <DetailField label="เกณฑ์การให้คะแนน" value={rubric?.name ?? 'ยังไม่มีเกณฑ์'} hint={rubric ? undefined : 'ยังไม่ได้กำหนด'} tone={ACCENT.amber} />
          <DetailField label="วิธีคิดผล" value={rubric ? formulaLabelOf(rubric.formula_type) : '-'} />
          <DetailField label="เกณฑ์ผ่าน" value={rubric?.pass_threshold != null ? `≥ ${formatPercent(rubric.pass_threshold)}` : 'ไม่กำหนด'} />
          <DetailField label="เริ่มประเมิน" value={`${thaiLongDate(a.start_at)} ${thaiTime(a.start_at)}`} />
          <DetailField label="กำหนดส่ง" value={`${thaiLongDate(a.due_at)} ${thaiTime(a.due_at)}`} hint={due.label} tone={dueColor} />
          <DetailField label="การเปิดเผยชื่อ" value={a.is_anonymous ? 'ไม่เปิดเผยชื่อผู้ประเมิน' : 'แสดงชื่อผู้ประเมิน'} />
          <DetailField label="การส่งคำตอบ" value={a.can_resubmit ? `ส่งได้ ${a.max_attempts} ครั้ง (รวมครั้งแรก)` : 'ส่งได้ 1 ครั้ง'} />
          {a.series && (
            <>
              <DetailField label="ชุดการประเมิน" value={a.series.name} />
              <DetailField label="ครั้งที่" value={`${a.round_no}${seriesRounds ? ` จาก ${seriesRounds}` : ''}`} />
              <DetailField label="น้ำหนักคะแนน" value={a.weight != null ? `${a.weight}` : '-'} />
              <DetailField label="ชุดนี้มีผลคะแนนแล้ว" value={`${scoredRounds} ครั้ง`} />
            </>
          )}
        </Box>

        <Box sx={{ mt: 2 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.75 }}>
            <Typography variant="caption" color="text.secondary" data-testid="assignment-detail-submitted">ส่งแล้ว {a.submitted_count}/{total} งาน</Typography>
            <Typography variant="subtitle2" sx={{ color: progressTone, fontVariantNumeric: 'tabular-nums' }}>{formatPercent(pct)}</Typography>
          </Stack>
          <LinearProgress variant="determinate" value={pct} sx={{ height: 6, borderRadius: 8, bgcolor: alpha(progressTone, 0.14), '& .MuiLinearProgress-bar': { bgcolor: progressTone, borderRadius: 8 } }} />
        </Box>
      </SectionCard>

      <Grid container spacing={2.5} sx={{ alignItems: 'stretch' }}>
        <Grid size={{ xs: 12, md: 6 }} >
          <SectionCard icon={AssignmentIndOutlinedIcon} title="ผู้ประเมิน" description="รายชื่อผู้รับหน้าที่ประเมินงานนี้ ค้นหาด้วยชื่อหรือรหัส" count={a.evaluators.length} color={ACCENT.blue} testId="assignment-detail-evaluators-card">
            <PeopleList
              testId="assignment-detail-evaluators"
              color={ACCENT.blue}
              emptyLabel="ยังไม่มีผู้ประเมิน"
              items={a.evaluators.map((e) => ({ key: e.id, name: e.name, url: e.profile_url, color: userTypeColor(e.user_type?.code) }))}
            />
          </SectionCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }} >
          <SectionCard icon={GroupsOutlinedIcon} title="ผู้ถูกประเมิน" description="รายชื่อบุคคลหรือกลุ่มที่ได้รับการประเมินในงานนี้" count={a.targets.length} color={ACCENT.violet} testId="assignment-detail-targets-card">
            <PeopleList
              testId="assignment-detail-target"
              color={ACCENT.violet}
              emptyLabel="ยังไม่มีผู้ถูกประเมิน"
              items={a.targets.map((t) => ({
                key: `${t.type}:${t.id}`,
                name: t.name,
                color: t.type === 'group' ? CATEGORY_COLORS.group : userTypeColor(t.user_type?.code),
                sub: [t.code, t.type === 'group' ? 'กลุ่ม' : null].filter(Boolean).join(', ') || null,
                icon: t.type === 'group' ? GroupsOutlinedIcon : FlagOutlinedIcon,
                href: t.type === 'group' ? `${GROUP_VIEW_PATH}/${encodeURIComponent(t.id)}?course=${encodeURIComponent(a.course.id)}` : undefined,
              }))}
            />
          </SectionCard>
        </Grid>
      </Grid>

      {a.topic_split.length > 0 && (
        <SectionCard icon={RuleOutlinedIcon} title="การแบ่งหัวข้อระหว่างผู้ประเมิน" description="หัวข้อที่ผู้ประเมินแต่ละคนรับผิดชอบ" color={ACCENT.cyan} testId="assignment-detail-topics">
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' }, gap: 1.5 }}>
            {topicRows.map((row) => (
              <Box key={row.id} sx={{ p: 1.5, borderRadius: RADIUS.card, bgcolor: alpha(theme.palette.text.primary, 0.03), minWidth: 0 }}>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0, pb: 1, mb: 1, borderBottom: 1, borderColor: 'divider' }}>
                  <UserAvatar name={row.name} src={row.url} color={userTypeColor(evaluatorById.get(row.id)?.user_type?.code)} size={30} />
                  <Typography variant="body2" noWrap sx={{ fontWeight: 600, flex: 1, minWidth: 0 }}>{row.name}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                    {row.topics ? `${row.topics.length} หัวข้อ` : 'ทุกหัวข้อ'}
                  </Typography>
                </Stack>
                {row.topics ? (
                  <Box component="ol" sx={{ m: 0, pl: 2.5, display: 'grid', gap: 0.5 }}>
                    {row.topics.map((topic) => (
                      <Typography key={topic} component="li" variant="body2" sx={{ overflowWrap: 'anywhere', '&::marker': { color: 'text.secondary' } }}>{topic}</Typography>
                    ))}
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">ประเมินครบทุกหัวข้อของแบบฟอร์ม</Typography>
                )}
              </Box>
            ))}
          </Box>
        </SectionCard>
      )}
    </Stack>
  );
}
