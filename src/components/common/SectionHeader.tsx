'use client';

import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import { ACCENT } from '@/theme/accents';
import { componentsConfig } from '@/config';
import { uiPx } from '@/lib/fontScale';

export interface SectionHeaderProps {
  title: ReactNode;
  /** Muted helper text beside the title (e.g. a hint or a lock note). */
  meta?: ReactNode;
  /** Trailing controls pinned right. */
  action?: ReactNode;
  /** ไอคอนในกรอบสีอ่อนหน้าหัวข้อ ใช้กับหัวข้อโซนในฟอร์มเพิ่ม/แก้ไขข้อมูล */
  icon?: SvgIconComponent;
  /** สีของไอคอน ค่าเริ่มต้น ACCENT.violet */
  color?: string;
  /** คำอธิบายบรรทัดใต้หัวข้อ */
  description?: ReactNode;
  /**
   * ระดับหัวข้อในฟอร์ม: `1` หัวข้อโซน (มีไอคอน) `2` หัวข้อย่อยในโซน
   * (ตัวเล็ก ป้ายจำนวน และเส้นคั่นบางลากถึงขอบขวา)
   */
  level?: 1 | 2;
}

/** Heading row for a section or card on feature pages: title, muted meta, optional action. */
export default function SectionHeader({ title, meta, action, icon: Icon, color = ACCENT.violet, description, level }: SectionHeaderProps) {
  if (level === 2) {
    // หัวข้อย่อยในโซน: หัวข้อ ป้ายจำนวน แล้วเส้นบางลากยาวถึงขอบขวา คำอธิบายบรรทัดล่าง
    return (
      <Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, flexShrink: 0 }}>
            {title}
          </Typography>
          {meta && (
            <Box
              component="span"
              sx={{ flexShrink: 0, px: 0.75, py: 0.125, borderRadius: 999, typography: 'caption', fontWeight: 600, lineHeight: 1.6, color, bgcolor: alpha(color, 0.1) }}
            >
              {meta}
            </Box>
          )}
          <Box sx={{ flex: 1, height: '1px', bgcolor: 'divider', ml: 0.5 }} />
          {action}
        </Stack>
        {description && (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
            {description}
          </Typography>
        )}
      </Box>
    );
  }
  if (Icon || description) {
    // หัวข้อโซนในฟอร์ม: ไอคอน หัวข้อ คำอธิบาย (มาตรฐานเดียวกันทุกหน้าเพิ่ม/แก้ไข)
    return (
      // จอเล็ก: ปุ่ม/ข้อมูลด้านขวา (action) ลงไปอยู่บรรทัดล่าง ไม่บีบหัวข้อให้แคบ
      <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 1.5, rowGap: 1 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', minWidth: 0, flex: '1 1 220px' }}>
          {Icon && (
            <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(36), height: uiPx(36), flexShrink: 0, borderRadius: 1.25, color, bgcolor: alpha(color, 0.1) }}>
              <Icon sx={{ fontSize: 20 }} />
            </Box>
          )}
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.4, color }}>
              {title}
              {meta && <Box component="span" sx={{ ml: 1, typography: 'body2', color: 'text.secondary' }}>{meta}</Box>}
            </Typography>
            {description && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {description}
              </Typography>
            )}
          </Box>
        </Stack>
        {action}
      </Stack>
    );
  }
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 0.5 }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0, flexWrap: 'wrap' }}>
        <Typography variant="h6" sx={{ fontWeight: componentsConfig.sectionHeader.titleWeight, lineHeight: 1.4 }}>
          {title}
        </Typography>
        {meta && (
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              typography: 'body2',
              color: 'text.secondary',
            }}
          >
            {meta}
          </Box>
        )}
      </Stack>
      {action}
    </Stack>
  );
}
