'use client';

import {
  Avatar,
  AvatarGroup,
  Box,
  Card,
  CardContent,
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
import EventIcon from '@mui/icons-material/Event';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { softCardHover } from '@/theme/surfaces';
import {
  ASSIGNMENT_STATUS_META,
  getForm,
  getRubric,
  taskCount,
  type Assignment,
} from '@/data/formManagement';
import { dueInfo, initials } from './formKit';

export default function AssignmentCard({
  a,
  onView,
  onEdit,
  onDelete,
}: {
  a: Assignment;
  onView: (a: Assignment) => void;
  onEdit: (a: Assignment) => void;
  onDelete: (a: Assignment) => void;
}) {
  const form = getForm(a.formId);
  const rubric = getRubric(a.rubricId);
  const cardColor = ACCENT.violet;
  const statusMeta = ASSIGNMENT_STATUS_META[a.status];
  const total = taskCount(a);
  const pct = total === 0 ? 0 : Math.round((a.submitted / total) * 100);
  const due = dueInfo(a.dueDate);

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
              {a.subjectCode} · {a.subject}
            </Typography>
            <Box sx={{ mt: 0.75 }}>
              <Chip label={statusMeta.label} color={statusMeta.color} variant={a.status === 'closed' ? 'soft' : 'solid'} size="sm" />
            </Box>
          </Box>
          <Stack direction="row" spacing={0.25}>
            <Tooltip title="แก้ไขการมอบหมาย">
              <IconButton
                size="small"
                aria-label={`แก้ไข ${a.title}`}
                onClick={() => onEdit(a)}
                sx={{
                  color: 'text.secondary',
                  '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.1) },
                }}
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="ลบการมอบหมาย">
              <IconButton
                size="small"
                aria-label={`ลบ ${a.title}`}
                onClick={() => onDelete(a)}
                sx={{
                  color: 'text.secondary',
                  '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.1) },
                }}
              >
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        {/* การเชื่อม แบบฟอร์ม → เกณฑ์ */}
        <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, mb: 2, alignItems: 'center' }}>
          <Chip icon={DynamicFormIcon} label={form?.name ?? 'แบบฟอร์ม'} color={ACCENT.blue} variant="outlined" size="sm" />
          <ArrowForwardIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
          <Chip
            icon={RuleIcon}
            label={rubric ? rubric.name : 'ยังไม่มีเกณฑ์'}
            color={rubric ? ACCENT.cyan : ACCENT.amber}
            variant="outlined"
            size="sm"
          />
        </Stack>

        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          <Grid size={6}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <GroupsIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1 }}>{a.evaluators.length}</Typography>
                <Typography variant="caption" color="text.secondary">ผู้ประเมิน</Typography>
              </Box>
            </Stack>
          </Grid>
          <Grid size={6}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <FlagIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1 }}>{a.targets.length}</Typography>
                <Typography variant="caption" color="text.secondary">ผู้ถูกประเมิน</Typography>
              </Box>
            </Stack>
          </Grid>
        </Grid>

        <Box sx={{ flexGrow: 1 }} />

        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            ส่งแล้ว {a.submitted}/{total} งาน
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

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 26, height: 26, fontSize: 11 } }}>
            {a.evaluators.map((e) => (
              <Tooltip key={e} title={e}>
                <Avatar sx={{ bgcolor: alpha(cardColor, 0.16), color: cardColor }}>{initials(e)}</Avatar>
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
