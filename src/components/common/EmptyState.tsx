'use client';

import * as React from 'react';
import { Box, Card, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

export type EmptyStateSize = 'sm' | 'md' | 'lg';

/**
 * หน้าว่างกลางของระบบ: ไอคอนวงกลม หัวข้อ คำอธิบาย และปุ่ม (ถ้ามี)
 *
 * - `size` ใช้ `sm` ในการ์ดย่อยหรือ dialog, `md` ในส่วนของหน้า, `lg` เมื่อทั้งหน้าว่าง
 * - `actions` ใส่ปุ่มกี่ปุ่มก็ได้ ไม่ใส่ก็ไม่มีปุ่ม
 * - `card` ห่อด้วยกรอบเส้นประ พื้นหลังโปร่ง ให้ดูเป็นช่องว่างรอใส่ของ
 *   (ค่าเริ่มต้นเปิด เป็นมาตรฐานของทั้งระบบ ใช้ `card={false}` เฉพาะที่มีกรอบอยู่แล้ว)
 * - `panel` วางในการ์ดขาวแบบเดียวกับกล่องตาราง (กรอบเส้นประเต็มกล่อง) ใช้กับหน้ารายการ
 *   ที่สลับมุมมองการ์ด/ตารางได้ ให้หน้าว่างของทั้งสองมุมมองหน้าตาเหมือนกัน
 *
 * @example
 * <EmptyState card size="lg" icon={AssignmentIndIcon} title="ยังไม่มีการมอบหมาย"
 *   description="..." actions={<Button variant="solid">มอบหมายใหม่</Button>} />
 */
export interface EmptyStateProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: SvgIconComponent;
  /** สีของไอคอน ค่าเริ่มต้น ACCENT.violet */
  color?: string;
  size?: EmptyStateSize;
  actions?: React.ReactNode;
  card?: boolean;
  /** ยืดเต็มพื้นที่ของกล่องแม่ (สูงเต็ม เนื้อหาอยู่กลาง) ใช้ในแผง/ตารางที่กำหนดความสูงไว้ */
  fill?: boolean;
  /** ห่อด้วยการ์ดขาวเหมือนกล่องตาราง สูงอย่างน้อย 240px (ใช้ขนาด sm เป็นค่าเริ่มต้น) */
  panel?: boolean;
  testId?: string;
}

const SIZES: Record<EmptyStateSize, { py: object; circle: number; icon: number; title: 'body1' | 'subtitle1' | 'h6'; maxWidth: number }> = {
  sm: { py: { xs: 3, sm: 4 }, circle: 40, icon: 20, title: 'body1', maxWidth: 320 },
  md: { py: { xs: 5, sm: 6 }, circle: 48, icon: 24, title: 'subtitle1', maxWidth: 380 },
  lg: { py: { xs: 6, sm: 9 }, circle: 56, icon: 28, title: 'h6', maxWidth: 440 },
};

export default function EmptyState({
  title,
  description,
  icon: Icon = InboxOutlinedIcon,
  color = ACCENT.violet,
  size,
  actions,
  card = true,
  fill = false,
  panel = false,
  testId,
}: EmptyStateProps) {
  if (panel) {
    return (
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <Box sx={{ minHeight: 240, display: 'flex' }}>
          <EmptyState fill title={title} description={description} icon={Icon} color={color} size={size ?? 'sm'} actions={actions} testId={testId} />
        </Box>
      </Card>
    );
  }
  const s = SIZES[size ?? 'md'];
  const content = (
    <Stack
      spacing={0.75}
      data-testid={testId}
      sx={{ py: s.py, px: 2, alignItems: 'center', justifyContent: 'center', textAlign: 'center', ...(fill && { flex: 1 }) }}
    >
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: s.circle,
          height: s.circle,
          mb: 1,
          borderRadius: '50%',
          color,
          bgcolor: alpha(color, 0.08),
        }}
      >
        <Icon sx={{ fontSize: s.icon }} />
      </Box>
      <Typography variant={s.title} sx={{ fontWeight: 500 }} data-testid={testId ? `${testId}-title` : undefined}>
        {title}
      </Typography>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: s.maxWidth, textWrap: 'balance' }}>
          {description}
        </Typography>
      )}
      {actions && (
        <Stack direction="row" spacing={1} sx={{ pt: 1.5, flexWrap: 'wrap', justifyContent: 'center', rowGap: 1 }}>
          {actions}
        </Stack>
      )}
    </Stack>
  );

  return card ? (
    <Box
      sx={(theme) => {
        // เส้นประสั้น 6px เว้น 6px (CSS dashed กำหนดความยาวขีดไม่ได้ จึงวาดด้วย SVG) สีหลักของระบบ
        const stroke = encodeURIComponent(theme.palette.primary.main);
        const opacity = theme.palette.mode === 'dark' ? 0.55 : 0.4;
        return {
          ...(fill && { flex: 1, alignSelf: 'stretch', display: 'flex', flexDirection: 'column' }),
          borderRadius: '24px',
          bgcolor: 'transparent',
          backgroundImage: `url("data:image/svg+xml,%3csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='100%25' height='100%25' fill='none' rx='24' ry='24' stroke='${stroke}' stroke-opacity='${opacity}' stroke-width='3' stroke-dasharray='6%2c 6' stroke-linecap='round'/%3e%3c/svg%3e")`,
        };
      }}
    >
      {content}
    </Box>
  ) : content;
}
