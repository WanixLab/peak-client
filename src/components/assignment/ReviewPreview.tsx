'use client';

import { Avatar, Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { RADIUS } from '@/theme/surfaces';
import type { IconType } from './formKit';
import { uiPx } from '@/lib/fontScale';

export function ReviewFlowNode({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: IconType;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        p: 1.5,
        border: '1px solid',
        borderColor: alpha(color, 0.16),
        borderRadius: RADIUS.card,
        background: alpha(color, 0.05),
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
        <Avatar
          variant="rounded"
          sx={{ width: uiPx(36), height: uiPx(36), bgcolor: alpha(color, 0.13), color, borderRadius: 1.75 }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            sx={{ display: 'block', color, lineHeight: 1.2, mb: 0.35 }}
          >
            {label}
          </Typography>
          <Typography variant="body2"  noWrap title={value}>
            {value}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}

