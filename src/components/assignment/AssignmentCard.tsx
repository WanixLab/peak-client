'use client';

import { usePagePermission } from '@/components/layout/PagePermission';
import * as React from 'react';
import {
  Avatar,
  AvatarGroup,
  Box,
  Card,
  CardActionArea,
  CardContent,
  CircularProgress,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import Diversity3OutlinedIcon from '@mui/icons-material/Diversity3Outlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PlayCircleOutlineRoundedIcon from '@mui/icons-material/PlayCircleOutlineRounded';
import ScheduleOutlinedIcon from '@mui/icons-material/ScheduleOutlined';
import GavelOutlinedIcon from '@mui/icons-material/GavelOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import DynamicFormOutlinedIcon from '@mui/icons-material/DynamicFormOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { ASSIGNMENT_STATUS_META, EVAL_TYPE_META } from '@/data/formManagement';
import type { EvaluatorAssignmentDto } from '@/models';
import { dueInfo, dueTone, initials, percentTone, thaiLongDate } from './formKit';

export interface AssignmentActions {
  onView: (a: EvaluatorAssignmentDto) => void;
  onEdit: (a: EvaluatorAssignmentDto) => void;
  onDelete: (a: EvaluatorAssignmentDto) => void;
}

/** Card accent — the same blue for every assignment; the type shows in the icon. */
const CARD_ACCENT = ACCENT.blue;

export const TYPE_ICON: Record<string, SvgIconComponent> = {
  self: PersonOutlineOutlinedIcon,
  peer: Diversity3OutlinedIcon,
  advisor: SchoolOutlinedIcon,
  committee: GavelOutlinedIcon,
};

/** Icon shown in the status chip. */
export const STATUS_ICON: Record<string, SvgIconComponent> = {
  scheduled: ScheduleOutlinedIcon,
  active: PlayCircleOutlineRoundedIcon,
  closed: LockOutlinedIcon,
};

export const progressOf = (a: EvaluatorAssignmentDto) =>
  a.task_count === 0 ? 0 : Math.round((a.submitted_count / a.task_count) * 100);

export const typeMetaOf = (a: EvaluatorAssignmentDto) =>
  EVAL_TYPE_META[a.evaluation_type] ?? { label: a.evaluation_type, color: ACCENT.violet };

/** Edit / delete icon buttons — shared by the card and the table row. */
export function AssignmentMenu({ a, busy, onEdit, onDelete }: { a: EvaluatorAssignmentDto; busy: boolean } & Omit<AssignmentActions, 'onView'>) {
  // แก้ไข/ลบ ต้องมีสิทธิ์ MANAGE ของเมนูมอบหมายการประเมิน
  const { canManage } = usePagePermission('/evaluation/assignment');
  const stop = (event: React.MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  if (!canManage) return null;
  return (
    <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
      <Tooltip title="แก้ไขการมอบหมาย">
        <span>
          <IconButton
            size="small"
            data-testid="assignments-card-edit-button"
            aria-label={`แก้ไข ${a.title}`}
            disabled={busy}
            onClick={(event) => {
              stop(event);
              onEdit(a);
            }}
            sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.1) } }}
          >
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={busy ? 'กำลังลบ…' : 'ลบการมอบหมาย'}>
        <span>
          <IconButton
            size="small"
            data-testid="assignments-card-delete-button"
            aria-label={`ลบ ${a.title}`}
            aria-busy={busy || undefined}
            disabled={busy}
            onClick={(event) => {
              stop(event);
              onDelete(a);
            }}
            sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.1) } }}
          >
            {busy ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlineIcon fontSize="small" />}
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}

function CardField({ label, children, testId }: { label: string; children: React.ReactNode; testId?: string }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{label}</Typography>
      <Typography variant="body2" noWrap sx={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }} data-testid={testId}>{children}</Typography>
    </Box>
  );
}

/** One assignment, drawn like the form cards: a paper sheet with a status-coloured strip. */
export default function AssignmentCard({
  a,
  onView,
  onEdit,
  onDelete,
  busy = false,
}: { a: EvaluatorAssignmentDto; busy?: boolean } & AssignmentActions) {
  const status = ASSIGNMENT_STATUS_META[a.status];
  const type = typeMetaOf(a);
  const accent = CARD_ACCENT;
  const TypeIcon = TYPE_ICON[a.evaluation_type] ?? AssignmentIndOutlinedIcon;
  const pct = progressOf(a);
  const due = dueInfo(a.due_at);

  return (
    <Card
      variant="outlined"
      data-testid="assignments-card"
      sx={(theme) => ({
        height: '100%',
        borderRadius: 1,
        borderColor: 'divider',
        borderTop: `4px solid ${accent}`,
        opacity: busy ? 0.6 : 1,
        transition: 'border-color .15s ease, box-shadow .15s ease',
        '&:hover': {
          borderColor: alpha(accent, 0.4),
          boxShadow: `0 14px 32px -18px ${alpha(accent, 0.45)}`,
          '& .assignment-card-arrow': { opacity: 1, transform: 'translateX(0)' },
        },
        ...theme.applyStyles('dark', { bgcolor: 'background.paper' }),
      })}
    >
      <CardActionArea
        component="div"
        data-testid="assignments-card-view-button"
        onClick={() => onView(a)}
        disabled={busy}
        sx={{ height: '100%', alignItems: 'stretch' }}
      >
        <CardContent sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', '&:last-child': { pb: 2.25 } }}>
          {/* Icon, status, menu. */}
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 1.25,
                bgcolor: alpha(accent, 0.1), color: accent, flexShrink: 0,
              }}
            >
              <Tooltip title={type.label}>
                <TypeIcon sx={{ fontSize: 21 }} />
              </Tooltip>
            </Box>
            <Stack direction="row" sx={{ flex: 1, gap: 0.5, flexWrap: 'wrap', minWidth: 0 }}>
              <Chip icon={STATUS_ICON[a.status]} label={status.label} color={status.color} variant="plain" size="sm" testId="assignments-card-status" />
              <Chip label={type.label} color={type.color} variant="plain" size="sm" testId="assignments-card-type" />
            </Stack>
            <AssignmentMenu a={a} busy={busy} onEdit={onEdit} onDelete={onDelete} />
          </Stack>

          {/* Title and course. */}
          <Typography
            variant="subtitle1"
            sx={{ mt: 1.75, fontWeight: 600, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
            data-testid="assignments-card-title"
          >
            {a.title}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap data-testid="assignments-card-course">
            <Box component="span" sx={{ fontFamily: 'monospace', color: 'text.disabled' }}>{a.course.course_code}</Box>
            {' '}{a.course.name}
          </Typography>

          {/* Form → rubric. */}
          <Stack spacing={0.5} sx={{ mt: 1.5 }}>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
              <DynamicFormOutlinedIcon sx={{ fontSize: 16, color: ACCENT.blue, flexShrink: 0 }} />
              <Typography variant="body2" noWrap color="text.secondary">{a.form.name}</Typography>
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
              <RuleOutlinedIcon sx={{ fontSize: 16, color: a.rubric ? ACCENT.cyan : ACCENT.amber, flexShrink: 0 }} />
              <Typography variant="body2" noWrap sx={{ color: a.rubric ? 'text.secondary' : ACCENT.amber }}>
                {a.rubric?.name ?? 'ยังไม่มีเกณฑ์'}
              </Typography>
            </Stack>
          </Stack>

          {/* Details grid. */}
          <Box sx={{ mt: 1.75, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 1.5, rowGap: 1.25 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>ผู้ประเมิน</Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <AvatarGroup max={3} sx={{ '& .MuiAvatar-root': { width: 22, height: 22, fontSize: 10 } }}>
                  {a.evaluators.map((e) => (
                    <Tooltip key={e.id} title={e.name}>
                      <Avatar src={e.profile_url || undefined} alt={e.name} sx={{ bgcolor: alpha(accent, 0.16), color: accent }}>
                        {initials(e.name)}
                      </Avatar>
                    </Tooltip>
                  ))}
                </AvatarGroup>
                <Typography variant="body2" noWrap sx={{ fontWeight: 500 }} data-testid="assignments-card-evaluator-count">{a.evaluators.length} คน</Typography>
              </Stack>
            </Box>
            <CardField label="ผู้ถูกประเมิน" testId="assignments-card-target-count">{a.targets.length} ราย</CardField>
            <CardField label="งานประเมิน" testId="assignments-card-task-count">{a.task_count} งาน</CardField>
          </Box>

          {/* Flags. */}
          {(a.series || a.topic_split.length > 0 || a.is_anonymous) && (
            <Stack direction="row" sx={{ mt: 1.5, gap: 0.5, flexWrap: 'wrap' }}>
              {a.series && (
                <Chip icon={TimelineOutlinedIcon} label={`${a.series.name}, รอบ ${a.round_no ?? '–'}`} color={ACCENT.indigo} variant="plain" size="sm" />
              )}
              {a.topic_split.length > 0 && (
                <Chip label={`แบ่งหัวข้อ ${a.topic_split.length} คน`} color={ACCENT.violet} variant="plain" size="sm" />
              )}
              {a.is_anonymous && (
                <Chip icon={VisibilityOffOutlinedIcon} label="ไม่เปิดเผยชื่อ" color={ACCENT.slate} variant="plain" size="sm" />
              )}
            </Stack>
          )}

          <Box sx={{ flexGrow: 1, minHeight: 12 }} />

          {/* Progress. */}
          <Stack direction="row" sx={{ mt: 1.5, mb: 0.5, alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Typography variant="caption" color="text.secondary" data-testid="assignments-card-submitted">ส่งแล้ว {a.submitted_count}/{a.task_count} งาน</Typography>
            <Typography variant="subtitle2" sx={{ color: percentTone(pct), fontVariantNumeric: 'tabular-nums' }}>{pct}%</Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={pct}
            aria-label="ความคืบหน้า"
sx={{ height: 6, borderRadius: 3, bgcolor: alpha(percentTone(pct), 0.14), '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: percentTone(pct) } }}
          />

          {/* Due date: label + full Thai date, relative status as a chip. */}
          <Stack direction="row" spacing={1.25} sx={{ mt: 1.75, pt: 1.5, alignItems: 'center', borderTop: '1px solid', borderColor: 'divider' }}>
            <Box
              sx={{
                display: 'grid', placeItems: 'center', width: 32, height: 32, borderRadius: 1,
                bgcolor: alpha(accent, 0.08), color: accent, flexShrink: 0,
              }}
            >
              <EventOutlinedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>
                กำหนดส่ง
              </Typography>
              <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }}>
                {thaiLongDate(a.due_at)}
              </Typography>
            </Box>
            <Chip label={due.label} color={dueTone(a.due_at)} variant="plain" size="sm" />
            <ArrowForwardRoundedIcon
              className="assignment-card-arrow"
              sx={{ fontSize: 18, color: accent, opacity: 0, transform: 'translateX(-4px)', transition: 'opacity .15s ease, transform .15s ease' }}
            />
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function AssignmentCardSkeleton() {
  return (
    <Card variant="outlined" sx={{ height: 330, borderRadius: 1, borderTopWidth: 4 }}>
      <CardContent sx={{ p: 2.25 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
          <Skeleton variant="rounded" width={40} height={40} />
          <Skeleton variant="rounded" width={120} height={24} />
        </Stack>
        <Skeleton sx={{ mt: 2 }} width="80%" />
        <Skeleton width="50%" />
        <Skeleton sx={{ mt: 1.5 }} width="65%" />
        <Skeleton width="55%" />
        <Skeleton sx={{ mt: 2 }} />
        <Skeleton sx={{ mt: 3 }} variant="rounded" height={6} />
        <Skeleton sx={{ mt: 2 }} />
      </CardContent>
    </Card>
  );
}
