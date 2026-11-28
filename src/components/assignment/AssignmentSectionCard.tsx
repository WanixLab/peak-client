'use client';

import type { ReactNode } from 'react';
import { Card, Stack } from '@mui/material';
import { softCard } from '@/theme/surfaces';

/** Match the padded content cards used by system detail and list pages. */
export default function AssignmentSectionCard({ children }: { children: ReactNode }) {
  return <Card sx={[softCard, { p: { xs: 2, sm: 3 }, minWidth: 0 }]}><Stack spacing={2.5}>{children}</Stack></Card>;
}
