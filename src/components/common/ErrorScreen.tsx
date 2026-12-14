'use client';

import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import { ACCENT } from '@/theme/accents';
import { uiPx } from '@/lib/fontScale';

/**
 * Full-screen, centered error layout used by the 404 and 500 pages. Rendered
 * outside the app shell (no sidebar/header) — it only relies on the root
 * providers for MUI theming.
 */
export default function ErrorScreen({
  code,
  title,
  description,
  detail,
  detailLabel = 'รายละเอียดจากระบบ',
  actions,
}: {
  code: string;
  title: string;
  description: string;
  detail?: string;
  detailLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <Box
      role="alert"
      data-testid="error-screen"
      sx={(theme) => ({
        position: 'relative',
        boxSizing: 'border-box',
        minHeight: '100vh',
        height: '100dvh',
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
        p: { xs: 2.5, sm: 4 },
        bgcolor: 'background.default',
        backgroundImage: `
          radial-gradient(circle at 12% 16%, ${alpha(theme.palette.primary.main, 0.09)} 0, transparent 30%),
          radial-gradient(circle at 88% 84%, ${alpha(ACCENT.blue, 0.07)} 0, transparent 32%)
        `,
        textAlign: 'center',
        ...theme.applyStyles('dark', {
          backgroundImage: `
            radial-gradient(circle at 12% 16%, ${alpha(theme.palette.primary.main, 0.16)} 0, transparent 32%),
            radial-gradient(circle at 88% 84%, ${alpha(ACCENT.blue, 0.1)} 0, transparent 34%)
          `,
        }),
      })}
    >
      <Box
        aria-hidden="true"
        sx={(theme) => ({
          position: 'absolute',
          top: '8%',
          left: '7%',
          width: { xs: 140, sm: 220 },
          height: { xs: 140, sm: 220 },
          border: `1px solid ${alpha(theme.palette.primary.main, 0.08)}`,
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
        })}
      />
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: '5%',
          bottom: '7%',
          width: { xs: 180, sm: 300 },
          height: { xs: 180, sm: 300 },
          border: `1px solid ${alpha(ACCENT.blue, 0.07)}`,
          borderRadius: '50%',
          transform: 'translate(50%, 50%)',
        }}
      />

      <Stack
        spacing={2}
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: 560,
          alignItems: 'center',
          '@keyframes errorScreenIn': {
            from: { opacity: 0, transform: 'translateY(12px)' },
            to: { opacity: 1, transform: 'none' },
          },
          animation: 'errorScreenIn 420ms ease-out both',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        <Box
          component="img"
          src="/PEAK-icon.png"
          alt=""
          sx={{ width: uiPx(60), height: uiPx(60), mb: 0.5, maxWidth: 'none' }}
        />
        <Typography
          component="p"
          sx={(theme) => ({
            fontSize: { xs: 88, sm: 116 },
            fontWeight: 800,
            lineHeight: 0.9,
            letterSpacing: -4,
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 20%, ${code === '404' ? ACCENT.blue : ACCENT.red} 100%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            filter: `drop-shadow(0 10px 22px ${alpha(theme.palette.primary.main, 0.2)})`,
          })}
        >
          <span data-testid="error-screen-code">{code}</span>
        </Typography>

        <Stack spacing={1} sx={{ alignItems: 'center' }}>
          <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }} data-testid="error-screen-title">
            {title}
          </Typography>
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ maxWidth: 500, lineHeight: 1.7 }}
          >
            {description}
          </Typography>
        </Stack>

        {detail && (
          <Box
            sx={(theme) => ({
              display: 'flex',
              width: '100%',
              maxWidth: 480,
              alignItems: 'flex-start',
              gap: 1.25,
              mt: 0.5,
              p: 1.5,
              border: '1px solid',
              borderColor: alpha(ACCENT.red, 0.13),
              borderRadius: 1.25,
              bgcolor: alpha(ACCENT.red, 0.045),
              color: 'text.secondary',
              textAlign: 'left',
              ...theme.applyStyles('dark', {
                borderColor: alpha(ACCENT.red, 0.22),
                bgcolor: alpha(ACCENT.red, 0.08),
              }),
            })}
          >
            <ErrorOutlineRoundedIcon
              aria-hidden="true"
              sx={{ mt: 0.15, flexShrink: 0, color: ACCENT.red, fontSize: 19 }}
            />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="caption" sx={{ display: 'block', mb: 0.25, fontWeight: 600 }}>
                {detailLabel}
              </Typography>
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere', lineHeight: 1.5 }}>
                {detail}
              </Typography>
            </Box>
          </Box>
        )}

        {actions && (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.25}
            sx={{
              width: '100%',
              mt: 1,
              justifyContent: 'center',
              '& > *': { minWidth: { sm: 170 } },
            }}
          >
            {actions}
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
