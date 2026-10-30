'use client';

import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';

export interface FormSurfaceProps {
  children: ReactNode;
  /** Full width by default. Each consumer can set its own reading width. */
  maxWidth?: number | string;
  sx?: SxProps<Theme>;
  contentSx?: SxProps<Theme>;
}

/** Shared form canvas for drawers, pages, dialogs, and evaluation screens. */
export default function FormSurface({ children, maxWidth = 'none', sx = [], contentSx = [] }: FormSurfaceProps) {
  return (
    <Box sx={[
      {
        width: '100%',
        boxSizing: 'border-box',
        minWidth: 0,
        px: { xs: 1.5, sm: 4 },
        py: { xs: 2, sm: 5 },
        bgcolor: (theme) => theme.palette.mode === 'light' ? '#F7F7F8' : theme.palette.background.default,
      },
      ...(Array.isArray(sx) ? sx : [sx]),
    ]}>
      <Box sx={[
        { width: '100%', minWidth: 0, maxWidth, mx: 'auto' },
        ...(Array.isArray(contentSx) ? contentSx : [contentSx]),
      ]}>
        {children}
      </Box>
    </Box>
  );
}
