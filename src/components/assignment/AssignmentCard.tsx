'use client';

import {
  Avatar,
  AvatarGroup,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import RuleIcon from '@mui/icons-material/Rule';
import GroupsIcon from '@mui/icons-material/Groups';
import FlagIcon from '@mui/icons-material/Flag';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import EventIcon from '@mui/icons-material/Event';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { softCardHover } from '@/theme/surfaces';
import { ASSIGNMENT_STATUS_META, EVAL_TYPE_META } from '@/data/formManagement';
import type { EvaluatorAssignmentDto } from '@/models';
import { dueInfo, initials } from './formKit';

export default function AssignmentCard({
  a,
  onView,
  onEdit,
  onDelete,
  busy = false,
}: {
  a: EvaluatorAssignmentDto;
  onView: (a: EvaluatorAssignmentDto) => void;
  onEdit: (a: EvaluatorAssignmentDto) => void;
  onDelete: (a: EvaluatorAssignmentDto) => void;
  /** กำลังลบการ์ดนี้อยู่ — ปิดปุ่มแก้ไข/ลบระหว่างรอ */
  busy?: boolean;
}) {
  const typeMeta = EVAL_TYPE_META[a.evaluation_type] ?? { label: a.evaluation_type, color: ACCENT.violet };
  const cardColor = ACCENT.violet;
  const statusMeta = ASSIGNMENT_STATUS_META[a.status];
  const total = a.task_count;
  const pct = total === 0 ? 0 : Math.round((a.submitted_count / total) * 100);
  const due = dueInfo(a.due_at);

  const stats = [
    { icon: GroupsIcon, value: a.evaluators.length, label: 'ผู้ประเมิน' },
    { icon: FlagIcon, value: a.targets.length, label: 'ผู้ถูกประเมิน' },
    { icon: PlaylistAddCheckIcon, value: total, label: 'งานประเมิน' },
  ];

  return (
    <Card
      sx={[
        softCardHover,
        {
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: '0 0 auto 0',
            height: 4,
            background: `linear-gradient(90deg, ${alpha(cardColor, 0.35)}, ${cardColor}, ${alpha(cardColor, 0.35)})`,
          },
        },
      ]}
    >
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', p: 2.25, pt: 2.5, '&:last-child': { pb: 2.25 } }}>
        {/* หัวการ์ด: ชื่อ รายวิชา สถานะ + ปุ่มจัดการ */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', mb: 1.5 }}>
          <Avatar
            variant="rounded"
            sx={{
              background: `linear-gradient(135deg, ${alpha(cardColor, 0.2)}, ${alpha(cardColor, 0.08)})`,
              color: cardColor,
              width: 46,
              height: 46,
              borderRadius: 2.25,
              boxShadow: `inset 0 0 0 1px ${alpha(cardColor, 0.14)}`,
            }}
          >
            <AssignmentIndIcon />
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 700,
                lineHeight: 1.3,
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: 2,
                overflow: 'hidden',
              }}
            >
              {a.title}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {a.course.course_code} · {a.course.name}
            </Typography>
            <Stack direction="row" spacing={0.5} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.5 }}>
              <Chip label={statusMeta.label} color={statusMeta.color} variant={a.status === 'closed' ? 'soft' : 'solid'} size="sm" />
              <Chip label={typeMeta.label} color={typeMeta.color} variant="soft" size="sm" />
              {a.is_anonymous && (
                <Tooltip title="ไม่เปิดเผยชื่อผู้ประเมินในผลคะแนน">
                  <Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
                    <Chip icon={VisibilityOffOutlinedIcon} label="ไม่เปิดเผยชื่อ" color={ACCENT.slate} variant="outlined" size="sm" />
                  </Box>
                </Tooltip>
              )}
            </Stack>
          </Box>
          <Stack direction="row" spacing={0.25}>
            <Tooltip title="แก้ไขการมอบหมาย">
              <span>
                <IconButton
                  size="small"
                  aria-label={`แก้ไข ${a.title}`}
                  disabled={busy}
                  onClick={() => onEdit(a)}
                  sx={{
                    color: 'text.secondary',
                    '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.1) },
                  }}
                >
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={busy ? 'กำลังลบ…' : 'ลบการมอบหมาย'}>
              <span>
                <IconButton
                  size="small"
                  aria-label={`ลบ ${a.title}`}
                  aria-busy={busy || undefined}
                  disabled={busy}
                  onClick={() => onDelete(a)}
                  sx={{
                    color: 'text.secondary',
                    '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.1) },
                  }}
                >
                  {busy ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlineIcon fontSize="small" />}
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        {/* การเชื่อม แบบฟอร์ม → เกณฑ์ */}
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, mb: 2, alignItems: 'center' }}>
          <Chip icon={DynamicFormIcon} label={a.form.name} color={ACCENT.blue} variant="outlined" size="sm" />
          <ArrowForwardIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
          <Chip
            icon={RuleIcon}
            label={a.rubric ? a.rubric.name : 'ยังไม่มีเกณฑ์'}
            color={a.rubric ? ACCENT.cyan : ACCENT.amber}
            variant="outlined"
            size="sm"
          />
          {a.topic_split.length > 0 && (
            <Chip label={`แบ่งหัวข้อ ${a.topic_split.length} คน`} color={ACCENT.violet} variant="soft" size="sm" />
          )}
        </Stack>

        {/* ตัวเลขสรุป */}
        <Grid container spacing={1} sx={{ mb: 2 }}>
          {stats.map(({ icon: Icon, value, label }) => (
            <Grid key={label} size={4}>
              <Box
                sx={{
                  px: 1,
                  py: 0.875,
                  borderRadius: 1.5,
                  bgcolor: alpha(cardColor, 0.05),
                  border: '1px solid',
                  borderColor: alpha(cardColor, 0.1),
                }}
              >
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <Icon sx={{ fontSize: 17, color: cardColor }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1 }}>{value}</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', mt: 0.25 }}>
                  {label}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ flexGrow: 1 }} />

        {/* ความคืบหน้า */}
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            ส่งแล้ว {a.submitted_count}/{total} งาน
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 700 }}>{pct}%</Typography>
        </Stack>
        <LinearProgress
          variant="determinate"
          value={pct}
          color={a.status === 'closed' ? 'success' : 'primary'}
          sx={{ height: 6, borderRadius: 5, mb: 1.5 }}
        />

        <Divider sx={{ mb: 1.5 }} />

        {/* ผู้ประเมิน + กำหนดส่ง */}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 11 } }}>
            {a.evaluators.map((e) => (
              <Tooltip key={e.id} title={e.name}>
                <Avatar sx={{ bgcolor: alpha(cardColor, 0.16), color: cardColor }}>{initials(e.name)}</Avatar>
              </Tooltip>
            ))}
          </AvatarGroup>
          <Box sx={{ flexGrow: 1 }} />
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            <EventIcon sx={{ fontSize: 15, color: due.color }} />
            <Typography variant="caption" sx={{ color: due.color, fontWeight: 600 }}>{due.label}</Typography>
          </Stack>
        </Stack>

        <Button variant="soft" color={cardColor} onClick={() => onView(a)} fullWidth style={{ marginTop: 14 }}>
          ดูรายละเอียด
        </Button>
      </CardContent>
    </Card>
  );
}
