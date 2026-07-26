import { createTheme } from '@mui/material/styles';
import { themeConfig } from '@/config';

/**
 * System theme configuration.
 *
 * Uses MUI's CSS-variables engine with light/dark color schemes so the
 * app can switch modes without a flash and without re-rendering the tree.
 * `colorSchemeSelector: 'class'` means the active scheme is toggled via a
 * class on <html> (set by `InitColorSchemeScript` + `useColorScheme`).
 *
 * All the tunable tokens (brand colors, palette per scheme, radius, and the
 * font size/weight of every typography variant) live in
 * `src/config/theme.config.json`. Edit that file to reskin the whole app —
 * this module just maps it onto MUI's theme shape.
 */
const { colors, shape, typography } = themeConfig;
const { variants } = typography;

export const theme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'class',
  },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: colors.primary, contrastText: '#ffffff' },
        secondary: { main: colors.secondary },
        background: {
          default: colors.light.backgroundDefault,
          paper: colors.light.backgroundPaper,
        },
        divider: colors.light.divider,
        text: { primary: colors.light.textPrimary, secondary: colors.light.textSecondary },
      },
    },
    dark: {
      palette: {
        primary: { main: colors.primary, contrastText: '#ffffff' },
        secondary: { main: colors.secondary },
        background: {
          default: colors.dark.backgroundDefault,
          paper: colors.dark.backgroundPaper,
        },
        divider: colors.dark.divider,
        text: { primary: colors.dark.textPrimary, secondary: colors.dark.textSecondary },
      },
    },
  },
  shape: {
    borderRadius: shape.borderRadius,
  },
  typography: {
    // Kanit covers both Latin and Thai in a single family; the remaining entries
    // are system fallbacks used only until the webfont loads (or if it fails).
    // The stack and every variant's size/weight come from theme.config.json.
    fontFamily: typography.fontFamily.join(', '),
    fontSize: typography.baseFontSize,
    h1: variants.h1,
    h2: variants.h2,
    h3: variants.h3,
    h4: variants.h4,
    h5: variants.h5,
    h6: variants.h6,
    subtitle1: variants.subtitle1,
    subtitle2: variants.subtitle2,
    body1: variants.body1,
    body2: variants.body2,
    caption: variants.caption,
    overline: variants.overline,
    button: { ...variants.button, textTransform: 'none' },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
    MuiAppBar: {
      defaultProps: { color: 'default', elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.background.paper,
          backgroundImage: 'none',
        }),
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
  },
});
