'use client';

import * as React from 'react';
import {
  Avatar,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import CloseIcon from '@mui/icons-material/Close';
import DynamicFormOutlinedIcon from '@mui/icons-material/DynamicFormOutlined';
import EventAvailableOutlinedIcon from '@mui/icons-material/EventAvailableOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import GradeOutlinedIcon from '@mui/icons-material/GradeOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { ASSIGNMENT_STATUS_META, EVAL_TYPE_META } from '@/data/formManagement';
import type { EvaluatorAssignmentDto } from '@/models';
import { dueInfo, dueTone, formulaLabelOf, initials, percentTone, thaiLongDate, thaiTime } from './formKit';
import { STATUS_ICON, TYPE_ICON } from './AssignmentCard';

const ACCENT_MAIN = ACCENT.blue;

/** Section heading: small, muted, with an optional count. */
function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <Box>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline', mb: 1 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{title}</Typography>
        {count != null && (
          <Typography variant="caption" color="text.secondary">{count}</Typography>
        )}
      </Stack>
      {children}
    </Box>
  );
}

/** Bordered panel used for every block, so the dialog reads as one document. */
const panelSx = { border: '1px solid', borderColor: 'divider', borderRadius: 1.25, p: 1.75 } as const;

function DateTile({ icon: Icon, label, value, hint, tone }: {
  icon: typeof EventAvailableOutlinedIcon;
  label: string;
  value: string;
  hint: string;
  tone?: string;
}) {
  return (
    <Stack direction="row" spacing={1.25} sx={[panelSx, { flex: 1, minWidth: 0, alignItems: 'center' }]}>
      <Box sx={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 1, flexShrink: 0, bgcolor: alpha(tone ?? ACCENT_MAIN, 0.1), color: tone ?? ACCENT_MAIN }}>
        <Icon sx={{ fontSize: 20 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>{label}</Typography>
        <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.4 }}>{value}</Typography>
        <Typography variant="caption" color="text.secondary">{hint}</Typography>
      </Box>
    </Stack>
  );
}

function PersonRow({ name, url, extra }: { name: string; url?: string | null; extra?: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Avatar src={url || undefined} alt={name} sx={{ width: 26, height: 26, fontSize: 11, bgcolor: alpha(ACCENT_MAIN, 0.12), color: ACCENT_MAIN }}>
        {initials(name)}
      </Avatar>
      <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>{name}</Typography>
      {extra}
    </Stack>
  );
}

export default function DetailDialog({ a, onClose, onViewSeries, onViewResults, onManage }: {
  a: EvaluatorAssignmentDto | null;
  onClose: () => void;
  /** เปิดคะแนนรวมทุกครั้งของชุดการประเมินที่งานนี้สังกัด */
  onViewSeries?: (seriesId: string) => void;
  /** เปิดผลคะแนนของงานนี้ (รายผู้ถูกประเมิน) */
  onViewResults?: (a: EvaluatorAssignmentDto) => void;
  /** เปิดหน้าติดตามผู้ประเมิน ปิดรับการประเมิน ประกาศผล และคำร้อง */
  onManage?: (a: EvaluatorAssignmentDto) => void;
}) {
  if (!a) return null;
  // server เก่าไม่ส่งตัวเลขเหล่านี้ -> อนุมานจากงานที่ส่งแล้ว เพื่อไม่ปิดปุ่มผิด
  const scoredTargets = a.scored_target_count ?? (a.submitted_count > 0 ? a.targets.length : 0);
  const seriesRounds = a.series?.total_rounds ?? a.series?.round_count ?? null;
  const scoredRounds = a.series?.scored_round_count ?? (a.submitted_count > 0 ? 1 : 0);
  const rubric = a.rubric;
  const typeMeta = EVAL_TYPE_META[a.evaluation_type] ?? { label: a.evaluation_type, color: ACCENT.violet };
  const status = ASSIGNMENT_STATUS_META[a.status];
  const TypeIcon = TYPE_ICON[a.evaluation_type] ?? AssignmentIndOutlinedIcon;
  const total = a.task_count;
  const pct = total === 0 ? 0 : Math.round((a.submitted_count / total) * 100);
  const splitIds = new Set(a.topic_split.map((s) => s.evaluator_user_id));
  const allTopicEvaluators = a.evaluators.filter((e) => !splitIds.has(e.id));
  const formulaLabel = rubric ? formulaLabelOf(rubric.formula_type) : '';
  const due = dueInfo(a.due_at);

  const steps = [
    { icon: DynamicFormOutlinedIcon, label: 'แบบฟอร์ม', value: a.form.name, color: ACCENT.blue },
    { icon: RuleOutlinedIcon, label: 'เกณฑ์การให้คะแนน', value: rubric?.name ?? 'ยังไม่มีเกณฑ์', color: rubric ? ACCENT.cyan : ACCENT.amber },
    {
      icon: GradeOutlinedIcon,
      label: 'การคิดผล',
      value: rubric ? `${formulaLabel}${rubric.pass_threshold != null ? `, ผ่านเมื่อ ≥ ${rubric.pass_threshold}%` : ', ไม่กำหนดเกณฑ์ผ่าน'}` : '—',
      color: ACCENT.green,
    },
  ];

  return (
    <Dialog open={Boolean(a)} onClose={onClose} data-testid="assignment-detail-dialog" fullWidth maxWidth="sm" scroll="paper" slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}>
      <Box sx={{ height: 4, bgcolor: ACCENT_MAIN }} />
      <DialogTitle sx={{ pb: 1.5, pr: 6 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 1.25, flexShrink: 0, bgcolor: alpha(ACCENT_MAIN, 0.1), color: ACCENT_MAIN }}>
            <TypeIcon />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }} data-testid="assignment-detail-title">{a.title}</Typography>
            <Typography variant="body2" color="text.secondary" data-testid="assignment-detail-course">
              <Box component="span" sx={{ fontFamily: 'monospace' }}>{a.course.course_code}</Box>, {a.course.name}
            </Typography>
            <Stack direction="row" sx={{ mt: 1, gap: 0.5, flexWrap: 'wrap' }}>
              <Chip icon={STATUS_ICON[a.status]} label={status.label} color={status.color} variant="plain" size="sm" testId="assignment-detail-status" />
              <Chip label={typeMeta.label} color={typeMeta.color} variant="plain" size="sm" testId="assignment-detail-type" />
            </Stack>
          </Box>
        </Stack>
        <IconButton aria-label="ปิด" onClick={onClose} size="small" sx={{ position: 'absolute', top: 16, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          {a.description && (
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>{a.description}</Typography>
          )}

          <Section title="ระยะเวลาการประเมิน">
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
              <DateTile icon={EventAvailableOutlinedIcon} label="เริ่มประเมิน" value={thaiLongDate(a.start_at)} hint={thaiTime(a.start_at)} />
              <DateTile icon={EventBusyOutlinedIcon} label="กำหนดส่ง" value={thaiLongDate(a.due_at)} hint={`${thaiTime(a.due_at)}, ${due.label}`} tone={dueTone(a.due_at)} />
            </Stack>
          </Section>

          <Section title="ความคืบหน้า">
            <Box sx={panelSx}>
              <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary" data-testid="assignment-detail-submitted">
                  ส่งแล้ว <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>{a.submitted_count}</Box> จาก {total} งาน
                </Typography>
                <Typography variant="h6" sx={{ fontVariantNumeric: 'tabular-nums', color: percentTone(pct) }}>
                  {pct}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={pct}
                sx={{ mt: 1, height: 8, borderRadius: 4, bgcolor: alpha(percentTone(pct), 0.14), '& .MuiLinearProgress-bar': { borderRadius: 4, bgcolor: percentTone(pct) } }}
              />
              {onViewResults && (
                <Stack direction="row" spacing={1.5} sx={{ mt: 1.5, pt: 1.5, alignItems: 'center', borderTop: '1px dashed', borderColor: 'divider' }}>
                  <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 0 }}>
                    {scoredTargets === 0
                      ? 'ยังไม่มีผลคะแนน ระบบจะคิดผลเมื่อมีผู้ประเมินส่งงาน'
                      : `มีผลคะแนนแล้ว ${scoredTargets} จาก ${a.targets.length} ราย`}
                  </Typography>
                  <Button
                    size="sm"
                    variant={scoredTargets ? 'solid' : 'outlined'}
                    color={ACCENT_MAIN}
                    startIcon={InsightsOutlinedIcon}
                    disabled={scoredTargets === 0}
                    onClick={() => onViewResults(a)}
                  >
                    ดูผลคะแนน
                  </Button>
                  {onManage && (
                    <Button size="sm" variant="soft" color={ACCENT_MAIN} startIcon={FactCheckOutlinedIcon} data-testid="assignment-detail-manage-button" onClick={() => onManage(a)}>
                      ติดตามและประกาศผล
                    </Button>
                  )}
                </Stack>
              )}
            </Box>
          </Section>

          <Section title="แบบฟอร์มและเกณฑ์">
            <Stack sx={[panelSx, { p: 0 }]}>
              {steps.map((step, index) => (
                <Stack
                  key={step.label}
                  direction="row"
                  spacing={1.25}
                  sx={{ px: 1.75, py: 1.25, alignItems: 'center', borderTop: index ? '1px solid' : 'none', borderColor: 'divider' }}
                >
                  <step.icon sx={{ fontSize: 20, color: step.color }} />
                  <Typography variant="body2" color="text.secondary" sx={{ width: 130, flexShrink: 0 }}>{step.label}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500, minWidth: 0 }}>{step.value}</Typography>
                </Stack>
              ))}
            </Stack>
          </Section>

          {a.series && (
            <Section title="ชุดการประเมิน">
              <Stack direction="row" spacing={1.25} sx={[panelSx, { alignItems: 'center' }]}>
                <TimelineOutlinedIcon sx={{ fontSize: 20, color: ACCENT.indigo }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{a.series.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    ครั้งที่ {a.round_no}{seriesRounds ? ` จาก ${seriesRounds}` : ''}
                    {a.weight != null ? `, น้ำหนัก ${a.weight}` : ''}
                    {`, มีผลแล้ว ${scoredRounds} รอบ`}
                  </Typography>
                </Box>
                {onViewSeries && (
                  <Button
                    size="sm"
                    variant="soft"
                    color={ACCENT.indigo}
                    disabled={scoredRounds === 0}
                    onClick={() => onViewSeries(a.series!.id)}
                  >
                    {scoredRounds === 0 ? 'ยังไม่มีผลคะแนน' : 'ดูคะแนนรวมทุกครั้ง'}
                  </Button>
                )}
              </Stack>
            </Section>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Section title="ผู้ประเมิน" count={a.evaluators.length}>
                <Stack spacing={1} sx={panelSx}>
                  {a.evaluators.map((e) => <PersonRow key={e.id} name={e.name} url={e.profile_url} />)}
                </Stack>
              </Section>
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Section title="ผู้ถูกประเมิน" count={a.targets.length}>
                <Stack spacing={1} sx={panelSx}>
                  {a.targets.map((t) => (
                    <Stack key={`${t.type}:${t.id}`} direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                      {t.type === 'group'
                        ? <GroupsOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                        : <FlagOutlinedIcon sx={{ fontSize: 18, color: 'text.secondary' }} />}
                      <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }} data-testid="assignment-detail-target-name">{t.name}</Typography>
                      {t.code && <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{t.code}</Typography>}
                    </Stack>
                  ))}
                </Stack>
              </Section>
            </Box>
          </Stack>

          {a.topic_split.length > 0 && (
            <Section title="การแบ่งหัวข้อระหว่างผู้ประเมิน">
              {/* Two-column table: who → which topics. */}
              <Box sx={[panelSx, { p: 0, overflow: 'hidden' }]}>
                <Stack
                  direction="row"
                  sx={{ px: 1.75, py: 1, bgcolor: 'action.hover', borderBottom: '1px solid', borderColor: 'divider' }}
                >
                  <Typography variant="caption" color="text.secondary" sx={{ width: '42%', fontWeight: 600 }}>ผู้ประเมิน</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ flex: 1, fontWeight: 600 }}>หัวข้อที่ให้คะแนน</Typography>
                </Stack>
                {[
                  ...a.topic_split.map((s) => ({
                    id: s.evaluator_user_id,
                    name: s.evaluator_name,
                    url: a.evaluators.find((e) => e.id === s.evaluator_user_id)?.profile_url,
                    topics: s.topics,
                  })),
                  ...allTopicEvaluators.map((e) => ({ id: e.id, name: e.name, url: e.profile_url, topics: null })),
                ].map((row, index) => (
                  <Stack
                    key={row.id}
                    direction="row"
                    sx={{ px: 1.75, py: 1.25, alignItems: 'flex-start', borderTop: index ? '1px solid' : 'none', borderColor: 'divider' }}
                  >
                    <Box sx={{ width: '42%', minWidth: 0, pr: 1.5 }}>
                      <PersonRow name={row.name} url={row.url} />
                    </Box>
                    {row.topics ? (
                      <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0, pt: 0.25 }}>
                        {row.topics.map((topic) => (
                          <Typography key={topic} variant="body2">{topic}</Typography>
                        ))}
                      </Stack>
                    ) : (
                      <Typography variant="body2" color="text.secondary" sx={{ flex: 1, pt: 0.25 }}>ทุกหัวข้อ</Typography>
                    )}
                  </Stack>
                ))}
              </Box>
            </Section>
          )}

          <Section title="เงื่อนไขการประเมิน">
            <Stack sx={[panelSx, { p: 0 }]}>
              {[
                { label: 'การเปิดเผยชื่อ', value: a.is_anonymous ? 'ไม่เปิดเผยชื่อผู้ประเมินในผลคะแนน' : 'แสดงชื่อผู้ประเมินในผลคะแนน' },
                { label: 'การส่งคำตอบ', value: a.can_resubmit ? `ส่งได้ทั้งหมด ${a.max_attempts} ครั้ง (รวมครั้งแรก)` : 'ส่งได้ 1 ครั้ง ไม่อนุญาตให้ส่งใหม่' },
              ].map((row, index) => (
                <Stack
                  key={row.label}
                  direction="row"
                  spacing={1.25}
                  sx={{ px: 1.75, py: 1.25, borderTop: index ? '1px solid' : 'none', borderColor: 'divider' }}
                >
                  <Typography variant="body2" color="text.secondary" sx={{ width: 130, flexShrink: 0 }}>{row.label}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>{row.value}</Typography>
                </Stack>
              ))}
            </Stack>
          </Section>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.75 }}>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} onClick={onClose} data-testid="assignment-detail-close-button">ปิด</Button>
      </DialogActions>
    </Dialog>
  );
}
