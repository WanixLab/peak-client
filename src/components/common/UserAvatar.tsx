'use client';

import * as React from 'react';
import { Avatar, type SxProps, type Theme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ACCENT } from '@/theme/accents';
import { uiPx } from '@/lib/fontScale';

export interface UserAvatarProps {
  /** ชื่อที่ใช้ทำอักษรย่อและ alt ของรูป */
  name?: string | null;
  /** รูปโปรไฟล์ — ไม่มีรูปจะแสดงอักษรย่อ (หรือ children) บนพื้นสีอ่อน */
  src?: string | null;
  /** สีของ avatar เมื่อไม่มีรูป (มักมาจาก `userTypeColor(...)`) */
  color?: string;
  size?: number;
  /** แทนอักษรย่อ เช่น ไอคอนกลุ่ม หรือ "+3" */
  children?: React.ReactNode;
  /** ไม่ใส่วงขอบ — ใช้ใน AvatarGroup ที่จัดขอบเอง */
  plain?: boolean;
  sx?: SxProps<Theme>;
  className?: string;
}

/** อักษรย่อสูงสุด 2 ตัวจากคำแรกของแต่ละส่วนของชื่อ */
export function avatarInitials(name?: string | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '-';
  return parts.map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

/**
 * Avatar บุคคลของทั้งระบบ: วงกลม มีวงขอบ (ขอบสีพื้น 2px + เส้น divider 1px)
 * มีรูปแสดงรูป ไม่มีรูปแสดงอักษรย่อสีอ่อนตาม `color`
 */
export default function UserAvatar({ name, src, color = ACCENT.slate, size = 40, children, plain = false, sx, className }: UserAvatarProps) {
  const fontSize = Math.max(10, Math.round(size * 0.36));
  return (
    <Avatar
      src={src || undefined}
      alt={name ?? undefined}
      className={className}
      sx={[
        {
          width: uiPx(size),
          height: uiPx(size),
          flexShrink: 0,
          fontSize,
          fontWeight: 600,
          letterSpacing: 0.2,
          // พื้นทึบ (สีอ่อนทับบนพื้นการ์ด) — avatar ที่วางซ้อนกันจะไม่โปร่งทะลุกัน
          ...(src
            ? { bgcolor: 'background.paper' }
            : { color, background: (theme: Theme) => `linear-gradient(${alpha(color, 0.1)}, ${alpha(color, 0.1)}), ${theme.palette.background.paper}` }),
          ...(!plain && {
            border: '2px solid',
            borderColor: 'background.paper',
            boxShadow: (theme: Theme) => `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
          }),
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children ?? avatarInitials(name)}
    </Avatar>
  );
}
