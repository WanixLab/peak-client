import * as React from 'react';
import { createTheme } from '@mui/material/styles';
import type { AutocompleteProps } from '@mui/material/Autocomplete';
import type { MenuItemProps } from '@mui/material/MenuItem';
import { thaiGridLocaleText } from './dataGrid';
import type {} from '@mui/x-data-grid/themeAugmentation';
import { componentsConfig, themeConfig } from '@/config';
import { spacePx } from '@/lib/fontScale';

declare module '@mui/material/styles' {
  interface BreakpointOverrides {
    /** Full desktop monitors only; laptops stay below it. Card lists go to 3 columns here. */
    wide: true;
  }
}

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
 * `src/config/theme/theme.config.json`. Edit that file to reskin the whole app —
 * this module just maps it onto MUI's theme shape.
 */
const { colors, shape, typography } = themeConfig;
const { card, input, table, tooltip, transition } = componentsConfig;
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
        primary: { main: colors.dark.primary, contrastText: '#ffffff' },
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
  // 8px grid that grows with the app font scale (see `lib/fontScale`).
  spacing: spacePx(8),
  breakpoints: { values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536, wide: 1800 } },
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
    // DataGrid ทุกตัวในระบบ: ภาษาไทย + ปุ่มไปหน้าแรก/หน้าสุดท้ายใน pagination
    MuiDataGrid: {
      defaultProps: {
        localeText: thaiGridLocaleText,
        slotProps: {
          basePagination: { material: { showFirstButton: true, showLastButton: true } },
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
    // ตัวเลือกของ Select / เมนูทุกตัว และของ Autocomplete ที่ไม่ได้วาดตัวเลือกเอง มี test id เดียวกัน (Playwright: select-option)
    MuiMenuItem: {
      defaultProps: { 'data-testid': 'select-option' } as Partial<MenuItemProps>,
    },
    MuiAutocomplete: {
      defaultProps: {
        renderOption: (props, option, _state, ownerState) => {
          const { key, ...optionProps } = props as React.HTMLAttributes<HTMLLIElement> & { key: React.Key };
          return React.createElement('li', { key, ...optionProps, 'data-testid': 'select-option' }, ownerState.getOptionLabel(option));
        },
      } as Partial<AutocompleteProps<unknown, boolean, boolean, boolean>>,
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
        root: ({ theme }) => ({
          backgroundImage: 'none',
          borderRadius: shape.borderRadius * card.radius,
          borderColor: theme.vars.palette.divider,
        }),
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        outlined: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
      },
    },
    // Flat tables: tinted header, no heavy rules, soft hover row.
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({ borderColor: theme.vars.palette.divider }),
        head: ({ theme }) => ({
          backgroundColor: theme.vars.palette.action.hover,
          color: theme.vars.palette.text.secondary,
          fontSize: table.headFontSize,
          fontWeight: table.headFontWeight,
        }),
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: ({ theme }) => ({
          transition: `background-color ${transition}`,
          '&.MuiTableRow-hover:hover': { backgroundColor: theme.vars.palette.action.hover },
        }),
      },
    },
    // Inputs: quiet border at rest, soft brand ring on focus.
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          transition: `box-shadow ${transition}`,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: theme.vars.palette.divider },
          '&.Mui-focused': {
            boxShadow: `0 0 0 ${input.focusRingWidth}px rgba(${theme.vars.palette.primary.mainChannel} / ${input.focusRingOpacity})`,
          },
        }),
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { fontSize: tooltip.fontSize, borderRadius: tooltip.radius },
      },
    },
  },
});
