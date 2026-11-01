'use client';

import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { componentsConfig } from '@/config';

export interface SectionHeaderProps {
  title: ReactNode;
  /** Muted helper text beside the title (e.g. a hint or a lock note). */
  meta?: ReactNode;
  /** Trailing controls pinned right. */
  action?: ReactNode;
}

/** Heading row for a section or card on feature pages: title, muted meta, optional action. */
export default function SectionHeader({ title, meta, action }: SectionHeaderProps) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 0.5 }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0, flexWrap: 'wrap' }}>
        <Typography variant="h6" sx={{ fontWeight: componentsConfig.sectionHeader.titleWeight, lineHeight: 1.4 }}>
          {title}
        </Typography>
        {meta && (
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              typography: 'body2',
              color: 'text.secondary',
            }}
          >
            {meta}
          </Box>
        )}
      </Stack>
      {action}
    </Stack>
  );
}
