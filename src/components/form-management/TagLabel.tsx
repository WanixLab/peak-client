'use client';

import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { ACCENT } from '@/theme/accents';

/** A form tag drawn as a hang tag: pointed left end with a punched hole. */
export default function TagLabel({
  name,
  color = ACCENT.cyan,
  size = 'sm',
  maxWidth = 140,
  testId,
}: {
  name: string;
  color?: string;
  size?: 'sm' | 'md';
  maxWidth?: number | string;
  testId?: string;
}) {
  const height = size === 'md' ? 28 : 22;
  return (
    <Box
      component="span"
      data-testid={testId}
      sx={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        height,
        pl: size === 'md' ? 2.25 : 1.75,
        pr: size === 'md' ? 1.25 : 1,
        maxWidth,
        flexShrink: 0,
        bgcolor: alpha(color, 0.12),
        color,
        typography: size === 'md' ? 'body2' : 'caption',
        fontWeight: 600,
        borderRadius: '0 6px 6px 0',
        clipPath: `polygon(${height / 2.75}px 0, 100% 0, 100% 100%, ${height / 2.75}px 100%, 0 50%)`,
        '&::before': {
          content: '""',
          position: 'absolute',
          left: size === 'md' ? 9 : 7,
          top: '50%',
          width: 4,
          height: 4,
          mt: '-2px',
          borderRadius: '50%',
          bgcolor: 'background.paper',
        },
      }}
    >
      <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        #{name}
      </Box>
    </Box>
  );
}
