'use client';

import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import Button, { type AppButtonProps } from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';

/** Standard "ลองใหม่" button for failed loads: red solid with a refresh icon. */
export default function RetryButton({ children = 'ลองใหม่', ...props }: Omit<AppButtonProps, 'color' | 'variant' | 'startIcon'>) {
  return (
    <Button variant="solid" color={ACCENT.red} startIcon={RefreshRoundedIcon} {...props}>
      {children}
    </Button>
  );
}
