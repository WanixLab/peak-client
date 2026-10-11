'use client';

import { GlobalStyles } from '@mui/material';

/**
 * Field presentation shared by every Form Management route, including dialogs
 * rendered through a portal. Labels stay above the control and helper text is
 * reserved for validation errors only. Shared filter bars retain their standard
 * floating labels and field alignment across routes.
 */
export default function FormManagementFieldStyles() {
  return (
    <GlobalStyles
      styles={{
        '.MuiTextField-root:not([data-filter-bar] .MuiTextField-root)': {
          '& > .MuiInputLabel-root': {
            position: 'relative',
            inset: 'auto',
            transform: 'none',
            maxWidth: '100%',
            marginBottom: '6px',
            color: 'var(--mui-palette-text-primary)',
            fontSize: '0.875rem',
            fontWeight: 500,
            lineHeight: 1.5,
            pointerEvents: 'auto',
          },
          '& > .MuiInputLabel-root.Mui-focused': {
            color: 'var(--mui-palette-text-primary)',
          },
          '& > .MuiInputLabel-root.Mui-error': {
            color: 'var(--mui-palette-error-main)',
          },
          '& > .MuiInputLabel-root .MuiFormLabel-asterisk': {
            color: 'var(--mui-palette-error-main)',
          },
          '& > .MuiInputBase-root': {
            marginTop: '0 !important',
          },
          '& .MuiInputBase-input::placeholder': {
            color: 'var(--mui-palette-text-disabled)',
            opacity: '1 !important',
          },
          // MUI hides placeholders with an `!important` rule while its label is
          // not shrunk. Form Management renders labels above the controls, so
          // override the exact state selector (including browser-specific
          // placeholder selectors) to keep the hint visible before focus.
          '& > label[data-shrink="false"] + .MuiInputBase-formControl .MuiInputBase-input': {
            '&::placeholder': {
              color: 'var(--mui-palette-text-disabled)',
              opacity: '1 !important',
            },
            '&::-webkit-input-placeholder': {
              color: 'var(--mui-palette-text-disabled)',
              opacity: '1 !important',
            },
            '&::-moz-placeholder': {
              color: 'var(--mui-palette-text-disabled)',
              opacity: '1 !important',
            },
            '&::-ms-input-placeholder': {
              color: 'var(--mui-palette-text-disabled)',
              opacity: '1 !important',
            },
          },
          '& .MuiOutlinedInput-notchedOutline legend': {
            maxWidth: '0 !important',
          },
          '& .MuiFormHelperText-root': {
            marginLeft: 0,
            marginRight: 0,
            marginTop: '6px',
          },
          '& .MuiFormHelperText-root:not(.Mui-error)': {
            display: 'none',
          },
        },
      }}
    />
  );
}
