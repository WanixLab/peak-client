'use client';

import { Box } from '@mui/material';
import { StepConnector, stepConnectorClasses, type StepIconProps } from '@mui/material';
import { alpha, styled } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import GroupsIcon from '@mui/icons-material/Groups';
import RuleIcon from '@mui/icons-material/Rule';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import { RADIUS } from '@/theme/surfaces';
import { ACCENT } from '@/theme/accents';
import { uiPx } from '@/lib/fontScale';

// --- ตัวช่วยสร้าง (Wizard) ---------------------------------------------------

export const STEP_META = [
  {
    label: 'แบบฟอร์ม & เกณฑ์',
    description: 'เลือกแบบฟอร์ม เกณฑ์ และข้อมูลรายวิชา',
    icon: DynamicFormIcon,
  },
  {
    label: 'ผู้ประเมิน & ผู้ถูกประเมิน',
    description: 'กำหนดว่าใครเป็นผู้ประเมินและผู้ถูกประเมิน',
    icon: GroupsIcon,
  },
  {
    label: 'แบ่งหัวข้อการให้คะแนน',
    description: 'เลือกว่าจะให้คะแนนร่วมกันหรือแบ่งหัวข้อรับผิดชอบ',
    icon: RuleIcon,
  },
  {
    label: 'ตั้งค่า & ตรวจสอบ',
    description: 'กำหนดวันดำเนินการ การเปิดเผยชื่อ และเงื่อนไขการส่งคำตอบ',
    icon: FactCheckIcon,
  },
];

export const AssignmentStepConnector = styled(StepConnector)(() => ({
  [`&.${stepConnectorClasses.alternativeLabel}`]: {
    top: uiPx(22),
    left: `calc(-50% + ${uiPx(28)})`,
    right: `calc(50% + ${uiPx(28)})`,
  },
  [`& .${stepConnectorClasses.line}`]: {
    height: 4,
    border: 0,
    borderRadius: 999,
    background: alpha(ACCENT.violet, 0.12),
    transition: 'background-color .25s ease, box-shadow .25s ease',
  },
  [`&.${stepConnectorClasses.active} .${stepConnectorClasses.line},
    &.${stepConnectorClasses.completed} .${stepConnectorClasses.line}`]: {
    background: ACCENT.violet,
    boxShadow: `0 2px 8px ${alpha(ACCENT.violet, 0.22)}`,
  },
}));

export function AssignmentStepIcon({ active, completed, icon }: StepIconProps) {
  const index = Math.max(0, Number(icon) - 1);
  const Icon = STEP_META[index]?.icon ?? AssignmentIndIcon;

  return (
    <Box
      sx={(theme) => ({
        position: 'relative',
        display: 'grid',
        placeItems: 'center',
        width: uiPx(46),
        height: uiPx(46),
        borderRadius: RADIUS.card,
        color: completed || active ? theme.palette.common.white : alpha(ACCENT.violet, 0.78),
        background: completed
          ? ACCENT.green
          : active
            ? ACCENT.violet
            : alpha(ACCENT.violet, 0.08),
        border: '1px solid',
        borderColor: active
          ? alpha(ACCENT.violet, 0.5)
          : completed
            ? alpha(ACCENT.green, 0.45)
            : alpha(ACCENT.violet, 0.2),
        boxShadow: active
          ? `0 8px 20px -6px ${alpha(ACCENT.violet, 0.65)}`
          : completed
            ? `0 6px 16px -8px ${alpha(ACCENT.green, 0.6)}`
            : `inset 0 1px 0 ${alpha(theme.palette.common.white, 0.7)}, 0 6px 16px -10px ${alpha(ACCENT.violet, 0.45)}`,
        transform: active ? 'translateY(-2px)' : 'none',
        transition: 'all .25s ease',
      })}
    >
      <Icon sx={{ fontSize: 23 }} />
      {completed && (
        <Box
          sx={(theme) => ({
            position: 'absolute',
            right: -5,
            bottom: -5,
            display: 'grid',
            placeItems: 'center',
            width: 18,
            height: 18,
            borderRadius: '50%',
            bgcolor: ACCENT.green,
            color: theme.palette.common.white,
            border: '2px solid',
            borderColor: 'background.paper',
          })}
        >
          <CheckIcon sx={{ fontSize: 11 }} />
        </Box>
      )}
    </Box>
  );
}
