'use client';

import * as React from 'react';
import { Alert, Typography } from '@mui/material';
import type { IconType } from './formKit';

export type NoticeTone = 'info' | 'success' | 'warning';

/**
 * Plain MUI `Alert` with a one-line title — the same notice style the other
 * feature pages use (no side bar, badge or shadow).
 */
export default function WizardNotice({
  tone,
  icon: Icon,
  title,
  children,
  testId,
}: {
  /** `data-testid` for Playwright: the notice gets `<testId>`, its title `<testId>-title`. */
  testId?: string;
  tone: NoticeTone;
  icon: IconType;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Alert severity={tone} icon={<Icon fontSize="inherit" />} sx={{ alignItems: 'flex-start' }} data-testid={testId}>
      <Typography variant="subtitle2" sx={{ color: 'inherit' }} data-testid={testId ? `${testId}-title` : undefined}>{title}</Typography>
      <Typography component="div" variant="body2" sx={{ color: 'inherit' }}>{children}</Typography>
    </Alert>
  );
}
