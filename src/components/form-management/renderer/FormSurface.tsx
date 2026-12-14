'use client';

import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import { uiPx } from '@/lib/fontScale';

/** ความกว้างฟอร์มมาตรฐาน (แบบ Google Forms) ใช้ร่วมกันทั้งหน้าประเมินและตัวอย่างฟอร์ม ให้เห็นหน้าตาตรงกัน */
export const FORM_READING_WIDTH = uiPx(768);

export interface FormSurfaceProps {
  children: ReactNode;
  /** Centered at the standard form width by default; pass 'none' to fill the parent. */
  maxWidth?: number | string;
  sx?: SxProps<Theme>;
  contentSx?: SxProps<Theme>;
}

/** Shared form canvas for drawers, pages, dialogs, and evaluation screens. */
export default function FormSurface({ children, maxWidth = FORM_READING_WIDTH, sx = [], contentSx = [] }: FormSurfaceProps) {
  return (
    <Box sx={[
      {
        width: '100%',
        boxSizing: 'border-box',
        minWidth: 0,
        px: { xs: 1.5, sm: 4 },
        py: { xs: 2, sm: 5 },
        // สีพื้นเดียวกับหน้าเว็บ ตัวอย่างจึงเหมือนตอนประเมินจริง
        bgcolor: 'background.default',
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
