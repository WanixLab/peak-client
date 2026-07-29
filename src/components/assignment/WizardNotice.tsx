'use client';

import * as React from 'react';
import { Avatar, Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import type { IconType } from './formKit';

export type NoticeTone = 'info' | 'success' | 'warning';

export const NOTICE_META: Record<NoticeTone, { color: string; label: string }> = {
  info: { color: ACCENT.blue, label: 'ข้อมูล' },
  success: { color: ACCENT.green, label: 'พร้อมใช้งาน' },
  warning: { color: ACCENT.amber, label: 'ควรตรวจสอบ' },
};

export default function WizardNotice({
  tone,
  icon: Icon,
  title,
  children,
}: {
  tone: NoticeTone;
  icon: IconType;
  title: string;
  children: React.ReactNode;
}) {
  const meta = NOTICE_META[tone];

  return (
    <Box
      role="status"
      sx={{
        position: 'relative',
        overflow: 'hidden',
        p: { xs: 1.5, sm: 2 },
        pl: { xs: 1.75, sm: 2.25 },
        border: '1px solid',
        borderColor: alpha(meta.color, 0.2),
        borderRadius: 2.25,
        background: `linear-gradient(135deg, ${alpha(meta.color, 0.09)}, ${alpha(meta.color, 0.025)})`,
        boxShadow: `0 10px 28px -22px ${alpha(meta.color, 0.8)}`,
        '&::before': {
          content: '""',
          position: 'absolute',
          inset: '0 auto 0 0',
          width: 4,
          bgcolor: meta.color,
        },
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        <Avatar
          variant="rounded"
          sx={{
            width: 38,
            height: 38,
            flexShrink: 0,
            bgcolor: alpha(meta.color, 0.14),
            color: meta.color,
            borderRadius: 1.75,
          }}
        >
          <Icon sx={{ fontSize: 21 }} />
        </Avatar>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.25 }}
          >
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
              {title}
            </Typography>
            <Chip label={meta.label} color={meta.color} variant="soft" size="sm" />
          </Stack>
          <Typography component="div" variant="body2" color="text.secondary">
            {children}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
