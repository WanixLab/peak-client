'use client';

import { Avatar, Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { IconType } from './formKit';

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
        borderRadius: 2,
        background: `linear-gradient(135deg, ${alpha(color, 0.09)}, ${alpha(color, 0.025)})`,
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
        <Avatar
          variant="rounded"
          sx={{ width: 36, height: 36, bgcolor: alpha(color, 0.13), color, borderRadius: 1.75 }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="caption"
            sx={{ display: 'block', color, fontWeight: 700, lineHeight: 1.2, mb: 0.35 }}
          >
            {label}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap title={value}>
            {value}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}

export function ReviewStatTile({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: IconType;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <Box
      sx={{
        p: 1.5,
        height: '100%',
        border: '1px solid',
        borderColor: alpha(color, 0.13),
        borderRadius: 2,
        bgcolor: alpha(color, 0.045),
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
        <Avatar
          variant="rounded"
          sx={{ width: 36, height: 36, bgcolor: alpha(color, 0.12), color, borderRadius: 1.75 }}
        >
          <Icon sx={{ fontSize: 19 }} />
        </Avatar>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.05, color }}>
            {value}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {label}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}
