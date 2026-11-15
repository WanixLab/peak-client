'use client';

import { IconButton, Tooltip } from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';

/**
 * Toggles between light and dark color schemes via MUI's CSS-variables engine.
 */
export default function ThemeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();

  // `mode` is undefined during SSR and on the first client render (matching,
  // so no hydration mismatch), then resolves once mounted.
  const resolved = mode === 'system' ? systemMode : mode;
  const isDark = resolved === 'dark';

  // Until the scheme is known, render a disabled placeholder.
  if (!mode) {
    return (
      <IconButton color="inherit" aria-label="เปลี่ยนธีม" data-testid="theme-toggle-button" disabled>
        <DarkModeIcon />
      </IconButton>
    );
  }

  return (
    <Tooltip title={isDark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}>
      <IconButton
        color="inherit"
        aria-label={isDark ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
        data-testid="theme-toggle-button"
        onClick={() => setMode(isDark ? 'light' : 'dark')}
      >
        {isDark ? <LightModeIcon /> : <DarkModeIcon />}
      </IconButton>
    </Tooltip>
  );
}
