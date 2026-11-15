import type { Theme } from '@mui/material/styles';
import type { SystemStyleObject } from '@mui/system';

/**
 * Shared styling for the public auth cards (login, register).
 *
 * Each card is a pane of glass over the animated background from the (auth)
 * layout. Its palette is published as `--auth-card-*` CSS variables on the Card
 * itself (light values first, dark ones via `theme.applyStyles('dark', …)`), so
 * every nested element — inputs, links, helper text — just reads a variable and
 * both schemes share a single set of style rules.
 *
 * Accent colours come from `src/config/theme/theme.config.json`: primary #6D28D9 in
 * light, lightened to #c4b5fd in dark so it stays readable on the dark glass.
 */
export const glassCard = (theme: Theme): SystemStyleObject<Theme> => {
  // `theme.vars` is typed optional; fall back to the plain palette so the
  // helper stays valid whether or not the CSS-variables engine is on.
  const palette = (theme.vars ?? theme).palette;

  return {
    '--auth-card-text': palette.text.primary,
    '--auth-card-muted': palette.text.secondary,
    '--auth-card-border': 'rgba(15, 23, 42, 0.10)',
    '--auth-card-border-strong': 'rgba(109, 40, 217, 0.35)',
    '--auth-card-bg': 'rgba(255, 255, 255, 0.72)',
    '--auth-card-field': 'rgba(255, 255, 255, 0.55)',
    '--auth-card-field-hover': 'rgba(255, 255, 255, 0.85)',
    '--auth-card-accent': palette.primary.main,
    '--auth-card-ring': 'rgba(109, 40, 217, 0.15)',
    '--auth-card-autofill': 'rgba(255, 255, 255, 0.92)',
    '--auth-card-danger': palette.error.main,
    '--auth-card-edge':
      'linear-gradient(90deg, transparent, rgba(109, 40, 217, 0.35), transparent)',
    '--auth-card-shadow': '0 30px 70px -24px rgba(76, 29, 149, 0.35)',
    ...theme.applyStyles('dark', {
      '--auth-card-border': 'rgba(255, 255, 255, 0.14)',
      '--auth-card-border-strong': 'rgba(255, 255, 255, 0.30)',
      '--auth-card-bg': 'rgba(17, 24, 39, 0.55)',
      '--auth-card-field': 'rgba(255, 255, 255, 0.05)',
      '--auth-card-field-hover': 'rgba(255, 255, 255, 0.09)',
      '--auth-card-accent': '#c4b5fd',
      '--auth-card-ring': 'rgba(167, 139, 250, 0.22)',
      '--auth-card-autofill': 'rgba(30, 27, 60, 0.95)',
      '--auth-card-danger': '#fca5a5',
      '--auth-card-edge':
        'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.55), transparent)',
      '--auth-card-shadow': '0 30px 80px -20px rgba(2, 8, 40, 0.85)',
    }),

    width: '100%',
    maxWidth: 448,
    borderRadius: 4,
    position: 'relative',
    overflow: 'hidden',
    border: '1px solid var(--auth-card-border)',
    backgroundColor: 'var(--auth-card-bg)',
    backdropFilter: 'blur(22px) saturate(150%)',
    WebkitBackdropFilter: 'blur(22px) saturate(150%)',
    boxShadow: 'var(--auth-card-shadow)',
    // Gradient hairline along the top edge — the "lit" edge of the glass.
    '&::before': {
      content: '""',
      position: 'absolute',
      top: 0,
      left: '12%',
      right: '12%',
      height: '1px',
      background: 'var(--auth-card-edge)',
    },
  };
};

/** Soft filled field with a glowing focus ring. Pass as a `TextField`'s `sx`. */
export const fieldSx = {
  '& .MuiInputLabel-root': {
    color: 'var(--auth-card-muted)',
    '&.Mui-focused': { color: 'var(--auth-card-accent)' },
    '&.Mui-error': { color: 'var(--auth-card-danger)' },
  },
  '& .MuiOutlinedInput-root': {
    color: 'var(--auth-card-text)',
    borderRadius: 2.5,
    backgroundColor: 'var(--auth-card-field)',
    transition: 'background-color 200ms ease, box-shadow 200ms ease',
    '& fieldset': { borderColor: 'var(--auth-card-border)', transition: 'border-color 200ms ease' },
    '&:hover': { backgroundColor: 'var(--auth-card-field-hover)' },
    '&:hover fieldset': { borderColor: 'var(--auth-card-border-strong)' },
    '&.Mui-focused': {
      backgroundColor: 'var(--auth-card-field-hover)',
      boxShadow: '0 0 0 4px var(--auth-card-ring)',
    },
    '&.Mui-focused fieldset': { borderColor: 'var(--auth-card-accent)', borderWidth: 1 },
    '&.Mui-error fieldset': { borderColor: 'var(--auth-card-danger)' },
    // Kill Chrome's yellow autofill wash.
    '& input:-webkit-autofill': {
      WebkitTextFillColor: 'var(--auth-card-text)',
      WebkitBoxShadow: '0 0 0 1000px var(--auth-card-autofill) inset',
      caretColor: 'var(--auth-card-text)',
      borderRadius: 'inherit',
    },
  },
  '& .MuiFormHelperText-root': {
    marginLeft: 1.5,
    '&.Mui-error': { color: 'var(--auth-card-danger)' },
  },
};

/**
 * Primary call-to-action: a brand gradient that slides on hover and lifts a
 * pixel. Built from the configured brand colours, so reskinning
 * `theme.config.json` carries the button along with it.
 */
export const submitButtonSx = (theme: Theme): SystemStyleObject<Theme> => {
  const palette = (theme.vars ?? theme).palette;
  const primary = palette.primary.main;
  const secondary = palette.secondary.main;
  const gradient = `linear-gradient(100deg, color-mix(in srgb, ${primary} 80%, #000) 0%, ${primary} 48%, ${secondary} 100%)`;

  return {
    mt: 0.5,
    py: 1.4,
    borderRadius: 2.5,
    fontWeight: 600,
    fontSize: 15,
    letterSpacing: 0.2,
    color: palette.primary.contrastText,
    background: gradient,
    backgroundSize: '160% 100%',
    boxShadow: `0 12px 28px -10px color-mix(in srgb, ${primary} 75%, transparent)`,
    transition: 'background-position 450ms ease, transform 180ms ease, box-shadow 220ms ease',
    '&:hover': {
      backgroundPosition: '100% 0',
      transform: 'translateY(-1px)',
      boxShadow: `0 18px 34px -10px color-mix(in srgb, ${primary} 90%, transparent)`,
    },
    '&:active': { transform: 'translateY(0)' },
    '&.Mui-disabled': {
      color: 'rgba(255, 255, 255, 0.75)',
      background: gradient,
      opacity: 0.6,
      boxShadow: 'none',
    },
    '@media (prefers-reduced-motion: reduce)': {
      transition: 'none',
      '&:hover': { transform: 'none' },
    },
  };
};

/** Hairline separator used above each card's footer link. */
export const hairlineSx = {
  height: '1px',
  background: 'linear-gradient(90deg, transparent, var(--auth-card-border), transparent)',
};
