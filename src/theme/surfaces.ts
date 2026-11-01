import type { Theme } from '@mui/material/styles';
import type { SystemStyleObject } from '@mui/system';
import { componentsConfig } from '@/config';

/**
 * Soft, layered card shadow shared across the app so raised surfaces read the
 * same in light and dark mode. Mirrors the treatment used on the home page.
 */
export const SHADOW = componentsConfig.shadow;

/**
 * Borderless card with the shared soft shadow — the standard "home style"
 * surface. Pass directly as a `Card`'s `sx` (it's a theme callback):
 * `sx={softCard}`.
 */
export const softCard = (theme: Theme): SystemStyleObject<Theme> => ({
  border: 'none',
  borderRadius: componentsConfig.card.softRadius,
  boxShadow: SHADOW.base,
  ...theme.applyStyles('dark', { boxShadow: SHADOW.baseDark }),
});

/**
 * Interactive variant of {@link softCard}: lifts and deepens its shadow on
 * hover. Use for clickable cards or list rows — `sx={softCardHover}`.
 */
export const softCardHover = (theme: Theme): SystemStyleObject<Theme> => ({
  ...softCard(theme),
  transition: `box-shadow ${componentsConfig.transition}, transform ${componentsConfig.transition}`,
  '&:hover': {
    transform: `translateY(-${SHADOW.hoverLift}px)`,
    boxShadow: SHADOW.hover,
    ...theme.applyStyles('dark', { boxShadow: SHADOW.hoverDark }),
  },
});
