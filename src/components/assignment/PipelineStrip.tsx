'use client';

import {
  Avatar,
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import GradeIcon from '@mui/icons-material/Grade';
import LinkIcon from '@mui/icons-material/Link';
import RuleIcon from '@mui/icons-material/Rule';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import type { IconType } from './formKit';

type PipelineStep = {
  icon: IconType;
  color: string;
  title: string;
  subtitle: string;
};

const PIPELINE_STEPS: PipelineStep[] = [
  {
    icon: DynamicFormIcon,
    color: ACCENT.blue,
    title: 'แบบฟอร์ม',
    subtitle: 'ผู้ประเมินกรอกช่องให้คะแนน',
  },
  {
    icon: AssignmentIndIcon,
    color: ACCENT.violet,
    title: 'การมอบหมาย',
    subtitle: 'จับคู่ฟอร์มและเกณฑ์ แล้วกระจายเป็นงาน',
  },
  {
    icon: RuleIcon,
    color: ACCENT.cyan,
    title: 'เกณฑ์ให้คะแนน',
    subtitle: 'ถ่วงน้ำหนักแต่ละช่องด้วยสูตรคำนวณ',
  },
  {
    icon: GradeIcon,
    color: ACCENT.green,
    title: 'คะแนน',
    subtitle: 'แปลงเป็น 0–100% พร้อมผลผ่านหรือไม่ผ่าน',
  },
];

function PipelineNode({
  icon: Icon,
  color,
  title,
  subtitle,
  step,
}: PipelineStep & { step: number }) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={(theme) => ({
        position: 'relative',
        alignItems: 'center',
        minWidth: 0,
        height: '100%',
        p: { xs: 1.5, sm: 1.75 },
        border: '1px solid',
        borderColor: alpha(color, 0.16),
        borderRadius: 2,
        bgcolor: alpha(theme.palette.background.paper, 0.76),
        boxShadow: `0 8px 22px -18px ${alpha(color, 0.48)}`,
        transition: 'transform .2s ease, border-color .2s ease, box-shadow .2s ease',
        ...theme.applyStyles('dark', {
          bgcolor: alpha('#172033', 0.9),
          borderColor: alpha(color, 0.24),
        }),
        '&:hover': {
          transform: 'translateY(-2px)',
          borderColor: alpha(color, 0.4),
          boxShadow: `0 10px 24px -16px ${alpha(color, 0.72)}`,
        },
      })}
    >
      <Avatar
        variant="rounded"
        sx={{
          bgcolor: alpha(color, 0.13),
          color,
          width: 46,
          height: 46,
          borderRadius: 2,
          boxShadow: `inset 0 0 0 1px ${alpha(color, 0.1)}`,
          flexShrink: 0,
          '& svg': { fontSize: 23 },
        }}
      >
        <Icon />
      </Avatar>

      <Box sx={{ minWidth: 0, pr: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 750, lineHeight: 1.3, mb: 0.35 }}>
          {title}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', lineHeight: 1.45 }}
        >
          {subtitle}
        </Typography>
      </Box>

      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: 9,
          right: 10,
          display: 'grid',
          placeItems: 'center',
          width: 22,
          height: 22,
          borderRadius: '50%',
          bgcolor: alpha(color, 0.1),
          color,
          fontSize: 11,
          fontWeight: 800,
        }}
      >
        {step}
      </Box>
    </Stack>
  );
}

function PipelineArrow() {
  return (
    <Box
      aria-hidden
      sx={(theme) => ({
        display: 'grid',
        placeItems: 'center',
        width: 28,
        height: 28,
        mx: { xs: 2.6, md: 0 },
        my: { xs: -0.25, md: 0 },
        borderRadius: '50%',
        bgcolor: alpha(theme.palette.primary.main, 0.08),
        color: 'primary.main',
      })}
    >
      <ArrowForwardIcon
        sx={{
          fontSize: 16,
          transform: { xs: 'rotate(90deg)', md: 'none' },
        }}
      />
    </Box>
  );
}

export default function PipelineStrip() {
  return (
    <Card
      sx={[
        softCard,
        (theme) => ({
          position: 'relative',
          overflow: 'hidden',
          background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.045)} 0%, ${alpha(ACCENT.violet, 0.025)} 48%, ${alpha(ACCENT.green, 0.035)} 100%)`,
          '&::after': {
            content: '""',
            position: 'absolute',
            top: -90,
            right: -70,
            width: 190,
            height: 190,
            borderRadius: '50%',
            background: alpha(theme.palette.primary.main, 0.05),
            pointerEvents: 'none',
          },
        }),
      ]}
    >
      <CardContent sx={{ position: 'relative', zIndex: 1, p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2 }}>
          <Box
            sx={(theme) => ({
              display: 'grid',
              placeItems: 'center',
              width: 34,
              height: 34,
              borderRadius: 1.5,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              color: 'primary.main',
            })}
          >
            <LinkIcon sx={{ fontSize: 19 }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 750, lineHeight: 1.25 }}>
              คะแนนถูกสร้างขึ้นอย่างไร
            </Typography>
            <Typography variant="caption" color="text.secondary">
              จากข้อมูลในแบบฟอร์ม สู่ผลคะแนนที่พร้อมใช้งาน
            </Typography>
          </Box>
        </Stack>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              md: 'minmax(0, 1fr) 28px minmax(0, 1fr) 28px minmax(0, 1fr) 28px minmax(0, 1fr)',
            },
            alignItems: 'stretch',
            gap: { xs: 0.75, md: 1 },
          }}
        >
          {PIPELINE_STEPS.map((pipelineStep, index) => [
            <PipelineNode key={pipelineStep.title} {...pipelineStep} step={index + 1} />,
            index < PIPELINE_STEPS.length - 1 ? <PipelineArrow key={`${pipelineStep.title}-arrow`} /> : null,
          ])}
        </Box>
      </CardContent>
    </Card>
  );
}
