'use client';

import { Box } from '@mui/material';
import ThemeToggle from '@/components/layout/ThemeToggle';

/**
 * Shared shell for the auth screens (login, register, reset password) and the
 * consent step shown right after signing in.
 *
 * Renders a layered, animated "aurora mesh" background: a deep base gradient
 * that slowly breathes, a rotating aurora veil, several soft drifting colour
 * orbs, a slowly panning dot grid, a diagonal light sweep and a vignette.
 * The page's card is centered on top.
 *
 * Every colour is published as a CSS variable on the root element, with the
 * dark scheme overriding it through `theme.applyStyles('dark', …)`. The layers
 * themselves just read `var(--auth-*)`, so light and dark share one DOM.
 * Palette is derived from `src/config/theme/theme.config.json` (primary #6D28D9 /
 * secondary #8B5CF6).
 *
 * All motion uses only `transform` / `opacity` so it stays on the compositor,
 * and every animated layer is disabled under `prefers-reduced-motion`.
 */
export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={(theme) => ({
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        position: 'relative',
        overflow: 'hidden',
        isolation: 'isolate',

        /* ---- Light scheme tokens ------------------------------------- */
        '--auth-veil': `conic-gradient(
          from 0deg,
          rgba(109, 40, 217, 0.00) 0deg,
          rgba(109, 40, 217, 0.20) 55deg,
          rgba(124, 58, 237, 0.00) 120deg,
          rgba(99, 102, 241, 0.18) 190deg,
          rgba(217, 70, 239, 0.00) 250deg,
          rgba(217, 70, 239, 0.16) 310deg,
          rgba(109, 40, 217, 0.00) 360deg
        )`,
        '--auth-orb-a':
          'radial-gradient(circle at 30% 30%, rgba(139, 92, 246, 0.55), rgba(109, 40, 217, 0.10) 60%, transparent 72%)',
        '--auth-orb-b':
          'radial-gradient(circle at 60% 40%, rgba(217, 70, 239, 0.40), rgba(124, 58, 237, 0.10) 60%, transparent 72%)',
        '--auth-orb-c':
          'radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.38), rgba(79, 70, 229, 0.08) 60%, transparent 72%)',
        '--auth-orb-d':
          'radial-gradient(circle at 45% 55%, rgba(56, 189, 248, 0.30), rgba(14, 165, 233, 0.06) 60%, transparent 72%)',
        '--auth-dot': 'rgba(15, 23, 42, 0.16)',
        '--auth-sweep':
          'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent)',
        '--auth-glow':
          'radial-gradient(620px 420px at 50% 42%, rgba(255, 255, 255, 0.85), transparent 70%)',
        '--auth-vignette':
          'radial-gradient(120% 90% at 50% 50%, transparent 45%, rgba(76, 29, 149, 0.10) 100%)',
        background: `
          radial-gradient(1100px 700px at 12% 8%, rgba(139, 92, 246, 0.22), transparent 60%),
          radial-gradient(900px 700px at 88% 12%, rgba(217, 70, 239, 0.18), transparent 58%),
          radial-gradient(1000px 900px at 50% 110%, rgba(99, 102, 241, 0.20), transparent 55%),
          linear-gradient(160deg, #f8fafc 0%, #eef2ff 52%, #faf5ff 100%)
        `,

        /* ---- Dark scheme overrides ----------------------------------- */
        ...theme.applyStyles('dark', {
          '--auth-veil': `conic-gradient(
            from 0deg,
            rgba(109, 40, 217, 0.00) 0deg,
            rgba(139, 92, 246, 0.32) 55deg,
            rgba(124, 58, 237, 0.00) 120deg,
            rgba(99, 102, 241, 0.28) 190deg,
            rgba(217, 70, 239, 0.00) 250deg,
            rgba(217, 70, 239, 0.24) 310deg,
            rgba(109, 40, 217, 0.00) 360deg
          )`,
          '--auth-orb-a':
            'radial-gradient(circle at 30% 30%, rgba(167, 139, 250, 0.85), rgba(109, 40, 217, 0.16) 60%, transparent 72%)',
          '--auth-orb-b':
            'radial-gradient(circle at 60% 40%, rgba(232, 121, 249, 0.70), rgba(124, 58, 237, 0.15) 60%, transparent 72%)',
          '--auth-orb-c':
            'radial-gradient(circle at 50% 50%, rgba(129, 140, 248, 0.65), rgba(79, 70, 229, 0.12) 60%, transparent 72%)',
          '--auth-orb-d':
            'radial-gradient(circle at 45% 55%, rgba(56, 189, 248, 0.45), rgba(14, 165, 233, 0.10) 60%, transparent 72%)',
          '--auth-dot': 'rgba(255, 255, 255, 0.14)',
          '--auth-sweep':
            'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.06), transparent)',
          '--auth-glow':
            'radial-gradient(620px 420px at 50% 42%, rgba(167, 139, 250, 0.12), transparent 70%)',
          '--auth-vignette':
            'radial-gradient(120% 90% at 50% 50%, transparent 45%, rgba(3, 6, 18, 0.60) 100%)',
          background: `
            radial-gradient(1100px 700px at 12% 8%, rgba(109, 40, 217, 0.55), transparent 60%),
            radial-gradient(900px 700px at 88% 12%, rgba(124, 58, 237, 0.45), transparent 58%),
            radial-gradient(1000px 900px at 50% 110%, rgba(79, 70, 229, 0.40), transparent 55%),
            linear-gradient(160deg, #0b0f1a 0%, #150f2e 55%, #0b0f1a 100%)
          `,
        }),

        '@keyframes authFloatA': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '33%': { transform: 'translate3d(50px, -34px, 0) scale(1.10)' },
          '66%': { transform: 'translate3d(18px, 30px, 0) scale(0.96)' },
        },
        '@keyframes authFloatB': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '33%': { transform: 'translate3d(-42px, 26px, 0) scale(1.12)' },
          '66%': { transform: 'translate3d(-14px, -32px, 0) scale(0.94)' },
        },
        '@keyframes authFloatC': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(34px, 40px, 0) scale(1.08)' },
        },
        '@keyframes authFloatD': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(0.95)' },
          '50%': { transform: 'translate3d(-30px, -46px, 0) scale(1.15)' },
        },
        // Slow rotation of the aurora veil.
        '@keyframes authAurora': {
          '0%': { transform: 'rotate(0deg) scale(1.25)' },
          '100%': { transform: 'rotate(360deg) scale(1.25)' },
        },
        // Gentle "breathing" of the overall glow.
        '@keyframes authBreathe': {
          '0%, 100%': { opacity: 0.35 },
          '50%': { opacity: 0.6 },
        },
        // Dot grid drifts by exactly one tile so it loops seamlessly.
        '@keyframes authGridPan': {
          '0%': { transform: 'translate3d(0, 0, 0)' },
          '100%': { transform: 'translate3d(28px, 28px, 0)' },
        },
        // Diagonal specular sweep across the whole screen.
        '@keyframes authSweep': {
          '0%': { transform: 'translate3d(-60%, -10%, 0) rotate(18deg)', opacity: 0 },
          '15%': { opacity: 0.5 },
          '55%': { opacity: 0.5 },
          '100%': { transform: 'translate3d(160%, 10%, 0) rotate(18deg)', opacity: 0 },
        },
        // Card entrance.
        '@keyframes authRise': {
          from: { opacity: 0, transform: 'translate3d(0, 18px, 0) scale(0.985)' },
          to: { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        },
        '@media (prefers-reduced-motion: reduce)': {
          '& .auth-animated': { animation: 'none !important' },
        },
      })}
    >
      {/* Rotating aurora veil — wide conic ribbons of colour, heavily blurred. */}
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '160vmax',
          height: '160vmax',
          marginTop: '-80vmax',
          marginLeft: '-80vmax',
          borderRadius: '50%',
          pointerEvents: 'none',
          background: 'var(--auth-veil)',
          filter: 'blur(90px)',
          opacity: 0.7,
          maskImage: 'radial-gradient(closest-side, black 20%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(closest-side, black 20%, transparent 72%)',
          willChange: 'transform',
          animation: 'authAurora 70s linear infinite',
        }}
      />

      {/* Drifting colour orbs for depth and motion. */}
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          top: '-12%',
          left: '-8%',
          width: 440,
          height: 440,
          borderRadius: '50%',
          pointerEvents: 'none',
          background: 'var(--auth-orb-a)',
          filter: 'blur(70px)',
          willChange: 'transform',
          animation: 'authFloatA 24s ease-in-out infinite',
        }}
      />
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          bottom: '-14%',
          right: '-6%',
          width: 500,
          height: 500,
          borderRadius: '50%',
          pointerEvents: 'none',
          background: 'var(--auth-orb-b)',
          filter: 'blur(80px)',
          willChange: 'transform',
          animation: 'authFloatB 30s ease-in-out infinite',
        }}
      />
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          top: '38%',
          left: '52%',
          width: 380,
          height: 380,
          borderRadius: '50%',
          pointerEvents: 'none',
          background: 'var(--auth-orb-c)',
          filter: 'blur(75px)',
          willChange: 'transform',
          animation: 'authFloatC 26s ease-in-out infinite',
        }}
      />
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          bottom: '4%',
          left: '18%',
          width: 320,
          height: 320,
          borderRadius: '50%',
          pointerEvents: 'none',
          background: 'var(--auth-orb-d)',
          filter: 'blur(85px)',
          willChange: 'transform',
          animation: 'authFloatD 34s ease-in-out infinite',
        }}
      />

      {/* Fine dot grid, slowly panning, faded toward the edges with a radial mask. */}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          maskImage: 'radial-gradient(ellipse at center, black 28%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 28%, transparent 78%)',
          opacity: 0.5,
        }}
      >
        <Box
          className="auth-animated"
          sx={{
            position: 'absolute',
            inset: '-40px',
            backgroundImage: 'radial-gradient(var(--auth-dot) 1px, transparent 1.4px)',
            backgroundSize: '28px 28px',
            willChange: 'transform',
            animation: 'authGridPan 12s linear infinite',
          }}
        />
      </Box>

      {/* Diagonal light sweep passing over the scene now and then. */}
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          top: '-25%',
          left: 0,
          width: '35%',
          height: '150%',
          pointerEvents: 'none',
          background: 'var(--auth-sweep)',
          filter: 'blur(28px)',
          willChange: 'transform, opacity',
          animation: 'authSweep 14s ease-in-out infinite',
          animationDelay: '3s',
        }}
      />

      {/* Soft highlight behind the card so it lifts off the background. */}
      <Box
        className="auth-animated"
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'var(--auth-glow)',
          willChange: 'opacity',
          animation: 'authBreathe 11s ease-in-out infinite',
        }}
      />

      {/* Vignette to keep focus on the centre. */}
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'var(--auth-vignette)',
        }}
      />

      {/* Light/dark switch — follows the OS by default until it's touched. */}
      <Box
        sx={(theme) => ({
          position: 'absolute',
          top: { xs: 12, sm: 20 },
          right: { xs: 12, sm: 20 },
          zIndex: 2,
          borderRadius: '50%',
          color: (theme.vars ?? theme).palette.text.secondary,
          border: '1px solid rgba(15, 23, 42, 0.10)',
          backgroundColor: 'rgba(255, 255, 255, 0.55)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          ...theme.applyStyles('dark', {
            border: '1px solid rgba(255, 255, 255, 0.14)',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
          }),
        })}
      >
        <ThemeToggle />
      </Box>

      <Box
        className="auth-animated"
        sx={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          animation: 'authRise 700ms cubic-bezier(0.22, 1, 0.36, 1) both',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
