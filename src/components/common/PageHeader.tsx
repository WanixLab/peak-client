'use client';

import type { ReactNode } from 'react';
import type { SvgIconComponent } from '@mui/icons-material';
import { Box, Card, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ACCENT } from '@/theme/accents';
import { componentsConfig } from '@/config';

const HEADER = componentsConfig.pageHeader;

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** ข้อความสั้นเหนือหัวข้อ เช่นชื่อโมดูล */
  eyebrow?: string;
  /** ไอคอนประจำหน้า */
  icon?: SvgIconComponent;
  /** สีเริ่มต้นของพื้นหลังแบบไล่สี */
  color?: string;
  /** สีปลายของพื้นหลังแบบไล่สี */
  gradientTo?: string;
  /** `card` เหมาะกับหัวหน้าหลักของระบบ ส่วน `plain` ใช้ในหน้าที่ต้องการพื้นที่กะทัดรัด */
  variant?: 'card' | 'plain';
  /** ลดระยะ padding และขนาดหัวข้อสำหรับหน้าที่มีข้อมูลหนาแน่น */
  compact?: boolean;
  /** พื้นหลังของกลุ่มปุ่ม เพื่อให้อ่านง่ายบน gradient */
  actionsSurface?: 'glass' | 'none';
  /** ให้กลุ่มปุ่มชิดขวาและขึ้นบรรทัดใหม่เมื่อพื้นที่ไม่พอ */
  wrapActions?: boolean;
  /** แถวข้อมูลสั้นๆ ใต้คำอธิบาย เช่น หมวด, ผู้สร้าง, วันที่ */
  meta?: Array<{ label: string; value: ReactNode }>;
}

/**
 * Standard page header: a title, an optional description, and an optional
 * cluster of action controls pinned to the right (buttons stack below the text
 * on narrow screens). Shared by the feature pages so headings stay consistent.
 */
export default function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  icon: Icon,
  color,
  gradientTo = HEADER.gradientTo,
  variant = 'card',
  compact = false,
  actionsSurface = 'glass',
  wrapActions = false,
  meta,
}: PageHeaderProps) {
  const content = (
    <Stack
      direction={wrapActions ? { xs: 'column', lg: 'row' } : { xs: 'column', sm: 'row' }}
      spacing={2.5}
      sx={{
        position: 'relative',
        zIndex: 1,
        justifyContent: 'space-between',
        alignItems: wrapActions ? { xs: 'stretch', lg: 'center' } : { sm: 'center' },
      }}
    >
      <Stack direction="row" spacing={1.75} sx={{ minWidth: 0, alignItems: 'center', ...(wrapActions && { flex: 1 }) }}>
        {Icon && (
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              width: compact ? 44 : 52,
              height: compact ? 44 : 52,
              borderRadius: 2.25,
              bgcolor: variant === 'card' ? alpha('#fff', 0.14) : alpha(color ?? ACCENT.indigo, 0.1),
              color: variant === 'card' ? '#fff' : color ?? ACCENT.indigo,
              flexShrink: 0,
            }}
          >
            <Icon sx={{ fontSize: compact ? 23 : 27 }} />
          </Box>
        )}
        <Box sx={{ minWidth: 0 }}>
          {eyebrow && (
            <Typography
              variant="overline"
              sx={{
                display: 'block',
                mb: 0.15,
                color: variant === 'card' ? alpha('#fff', 0.72) : 'text.secondary',
                fontWeight: 800,
                letterSpacing: '.12em',
                lineHeight: 1.3,
              }}
            >
              {eyebrow}
            </Typography>
          )}
          <Typography
            variant={compact ? 'h5' : 'h4'}
            sx={{
              fontWeight: HEADER.titleWeight,
              letterSpacing: '-0.02em',
              lineHeight: 1.25,
              ...(wrapActions && {
                fontSize: { xs: compact ? '1.25rem' : '1.5rem', sm: compact ? '1.5rem' : '2.125rem' },
                overflowWrap: 'anywhere',
              }),
            }}
          >
            {title}
          </Typography>
          {description && (
            <Typography
              variant={compact ? 'body2' : 'body1'}
              sx={{
                mt: 0.5,
                maxWidth: 760,
                color: variant === 'card' ? alpha('#fff', 0.8) : 'text.secondary',
                lineHeight: 1.65,
                ...(wrapActions && { overflowWrap: 'anywhere' }),
              }}
            >
              {description}
            </Typography>
          )}
          {meta && meta.length > 0 && (
            <Stack
              direction="row"
              sx={{ mt: 1.25, flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.75 }}
            >
              {meta.map((item) => (
                <Stack key={item.label} direction="row" spacing={0.75} sx={{ alignItems: 'center', typography: 'body2' }}>
                  <Box component="span" sx={{ color: variant === 'card' ? alpha('#fff', 0.68) : 'text.secondary' }}>
                    {item.label}
                  </Box>
                  <Box component="span" sx={{ fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
                    {item.value}
                  </Box>
                </Stack>
              ))}
            </Stack>
          )}
        </Box>
      </Stack>
      {actions && (
        <Stack
          direction="row"
          spacing={1}
          useFlexGap={wrapActions}
          sx={{
            flexShrink: 0,
            alignSelf: { xs: wrapActions ? 'flex-end' : 'stretch', sm: 'center' },
            ...(wrapActions && {
              minWidth: 0,
              alignSelf: { xs: 'flex-end', lg: 'center' },
              display: { xs: 'grid', lg: 'flex' },
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
              width: { xs: 240, sm: 480, lg: 'auto' },
              maxWidth: { xs: '100%', lg: '60%' },
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              '& > *': {
                maxWidth: '100%',
                minWidth: 0,
                display: 'flex',
                '&:last-child:nth-child(odd)': {
                  gridColumn: { sm: '2', lg: 'auto' },
                },
              },
              '& button': {
                width: { xs: '100%', lg: 'auto' },
                maxWidth: '100%',
                height: { xs: '100%', lg: 'auto' },
                minHeight: { xs: 44, lg: 40 },
                py: 1,
                whiteSpace: 'normal',
                overflowWrap: 'anywhere',
              },
            }),
            ...(variant === 'card' && actionsSurface === 'glass' && {
              p: 0.75,
              border: '1px solid',
              borderColor: alpha('#fff', 0.15),
              borderRadius: 2,
              bgcolor: alpha('#fff', 0.1),
              color: '#fff',
              '& .MuiTypography-root': { color: 'inherit' },
            }),
          }}
        >
          {actions}
        </Stack>
      )}
    </Stack>
  );

  if (variant === 'plain') return content;

  return (
    <Card
      sx={(theme) => ({
        position: 'relative',
        overflow: 'hidden',
        p: compact ? { xs: 2.25, sm: 2.75 } : { xs: 2.5, sm: 3.5 },
        border: 'none',
        borderRadius: HEADER.radius,
        color: '#fff',
        background: `linear-gradient(125deg, ${color ?? theme.palette.primary.dark} 0%, ${gradientTo} 100%)`,
        boxShadow: `0 22px 55px -30px ${alpha(gradientTo, 0.9)}`,
        '&::before': {
          content: '""',
          position: 'absolute',
          width: 230,
          height: 230,
          borderRadius: '50%',
          top: -132,
          right: -44,
          bgcolor: alpha('#fff', 0.09),
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          width: 130,
          height: 130,
          borderRadius: '50%',
          right: 210,
          bottom: -82,
          bgcolor: alpha('#fff', 0.06),
        },
      })}
    >
      {content}
    </Card>
  );
}
