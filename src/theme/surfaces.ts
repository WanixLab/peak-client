import type { Theme } from '@mui/material/styles';
import type { SystemStyleObject } from '@mui/system';
import { componentsConfig } from '@/config';

/**
 * Soft, layered card shadow shared across the app so raised surfaces read the
 * same in light and dark mode. Mirrors the treatment used on the home page.
 */
export const SHADOW = componentsConfig.shadow;

/**
 * Shared corner radii (theme units) for content inside cards — tiles, panels,
 * icon badges — and for small pill/badge labels. Use instead of ad-hoc values.
 */
export const RADIUS = {
  card: componentsConfig.card.radius,
  chip: componentsConfig.chip.sizes.sm.radius,
} as const;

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

/**
 * List item drawn as its own card: hairline border on white, a soft shadow on
 * hover, and a brand-coloured border when `active`. `sx={selectableCard(active)}`.
 */
export const selectableCard =
  (active: boolean) =>
  (theme: Theme): SystemStyleObject<Theme> => {
    const brand = (opacity: number) =>
      `rgba(${theme.vars?.palette.primary.mainChannel ?? '109 40 217'} / ${opacity})`;
    const t = componentsConfig.transition;
    return {
      border: '1px solid',
      borderColor: active ? brand(1) : 'divider',
      borderRadius: componentsConfig.card.radius,
      bgcolor: 'background.paper',
      // A 1px ring on top of the border reads as 2px when selected, without shifting content.
      boxShadow: active ? `0 0 0 1px ${brand(1)}, 0 4px 14px -6px ${brand(0.35)}` : 'none',
      transition: `border-color ${t}, box-shadow ${t}`,
      ...(!active && {
        '&:hover': {
          borderColor: brand(0.35),
          boxShadow: SHADOW.base,
          ...theme.applyStyles('dark', { boxShadow: SHADOW.baseDark }),
        },
      }),
    };
  };
