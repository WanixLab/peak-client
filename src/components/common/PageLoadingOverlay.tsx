'use client';

import * as React from 'react';
import { Backdrop, Box, CircularProgress, Paper, Portal, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { uiPx } from '@/lib/fontScale';

export interface PageLoadingOverlayProps {
  /** Controls whether the blocking loading layer is visible. */
  open?: boolean;
  /** Short description of the work currently in progress. */
  title?: string;
  /** Optional supporting text below the title. */
  description?: string;
  /** `data-testid` for Playwright: the layer gets `<testId>`, its title `<testId>-title`. */
  testId?: string;
}

/**
 * Blocking loading feedback for route changes and page-level data requests.
 *
 * The translucent backdrop keeps the current screen as context while making
 * it clear that the page is busy and temporarily unavailable.
 */
export default function PageLoadingOverlay({
  open = true,
  title = 'กำลังโหลดข้อมูล',
  description = 'กรุณารอสักครู่ ระบบกำลังเตรียมข้อมูลให้คุณ',
  testId,
}: PageLoadingOverlayProps) {
  return (
    <Portal>
    <Backdrop
      open={open}
      role="status"
      data-testid={testId}
      aria-live="polite"
      aria-label={title}
      sx={(theme) => ({
        zIndex: theme.zIndex.modal + 20,
        color: 'text.primary',
        backgroundColor: alpha('#0f172a', 0.42),
        backdropFilter: 'blur(5px)',
        WebkitBackdropFilter: 'blur(5px)',
        ...theme.applyStyles('dark', {
          backgroundColor: alpha('#020617', 0.68),
        }),
      })}
    >
      <Paper
        elevation={0}
        sx={(theme) => ({
          width: 'min(88vw, 340px)',
          px: { xs: 3, sm: 4 },
          py: { xs: 3, sm: 3.5 },
          border: '1px solid',
          borderColor: alpha(theme.palette.primary.main, 0.16),
          borderRadius: 1.5,
          backgroundColor: alpha(theme.palette.background.paper, 0.96),
          boxShadow: `0 24px 70px ${alpha('#0f172a', 0.24)}`,
          textAlign: 'center',
          ...theme.applyStyles('dark', {
            borderColor: alpha(theme.palette.primary.light, 0.22),
            backgroundColor: alpha('#111827', 0.96),
            boxShadow: `0 24px 70px ${alpha('#000000', 0.52)}`,
          }),
        })}
      >
        <Stack spacing={2.25} sx={{ alignItems: 'center' }}>
          <Box sx={{ position: 'relative', display: 'grid', width: 76, height: 76, placeItems: 'center' }}>
            <CircularProgress
              variant="determinate"
              value={100}
              size={76}
              thickness={2.4}
              aria-hidden="true"
              sx={{ position: 'absolute', color: 'action.hover' }}
            />
            <CircularProgress
              size={76}
              thickness={2.4}
              aria-hidden="true"
              sx={{
                position: 'absolute',
                color: 'primary.main',
                '@media (prefers-reduced-motion: reduce)': {
                  animation: 'none',
                  '& .MuiCircularProgress-circleIndeterminate': {
                    animation: 'none',
                    strokeDasharray: '80px 200px',
                    strokeDashoffset: 0,
                  },
                },
              }}
            />
            <Box
              sx={(theme) => ({
                display: 'grid',
                width: uiPx(54),
                height: uiPx(54),
                placeItems: 'center',
                borderRadius: '50%',
                bgcolor: alpha(theme.palette.primary.main, 0.08),
              })}
            >
              <Box component="img" src="/PEAK-icon.png" alt="" sx={{ width: uiPx(38), height: uiPx(38) }} />
            </Box>
          </Box>

          <Stack spacing={0.5}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }} data-testid={testId ? `${testId}-title` : undefined}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
              {description}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0.75} aria-hidden="true">
            {[0, 1, 2].map((index) => (
              <Box
                key={index}
                sx={(theme) => ({
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  animation: 'page-loading-pulse 1.2s ease-in-out infinite',
                  animationDelay: `${index * 160}ms`,
                  '@keyframes page-loading-pulse': {
                    '0%, 80%, 100%': { opacity: 0.28, transform: 'scale(0.8)' },
                    '40%': { opacity: 1, transform: 'scale(1)' },
                  },
                  '@media (prefers-reduced-motion: reduce)': {
                    animation: 'none',
                    opacity: 0.65,
                    ...(index === 1 && { opacity: 1 }),
                  },
                  ...theme.applyStyles('dark', {
                    bgcolor: 'primary.light',
                  }),
                })}
              />
            ))}
          </Stack>
        </Stack>
      </Paper>
    </Backdrop>
    </Portal>
  );
}
