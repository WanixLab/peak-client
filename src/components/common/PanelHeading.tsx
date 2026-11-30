import { Box, Typography } from '@mui/material';
import type * as React from 'react';

/** Panel heading matching the dashboard panels: eyebrow, title, caption. */
export default function PanelHeading({ eyebrow, title, caption }: { eyebrow: string; title: string; caption?: React.ReactNode }) {
  return (
    <Box sx={{ minWidth: 0, mb: 1 }}>
      <Typography variant="caption" sx={{ display: 'block', color: 'primary.main', fontWeight: 600, lineHeight: 1.2 }}>{eyebrow}</Typography>
      <Typography variant="h6" sx={{ mt: 0.35, fontWeight: 600 }}>{title}</Typography>
      {caption && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>{caption}</Typography>}
    </Box>
  );
}
