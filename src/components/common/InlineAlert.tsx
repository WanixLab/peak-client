'use client';

import { Alert, AlertTitle, type AlertProps } from '@mui/material';

export interface InlineAlertProps extends AlertProps {
  /** Optional heading above the message. */
  title?: string;
}

/** In-page guidance, feedback, and warnings using the system alert styling. */
export default function InlineAlert({ title, children, severity = 'info', variant = 'standard', ...props }: InlineAlertProps) {
  return (
    <Alert severity={severity} variant={variant} {...props}>
      {title && <AlertTitle>{title}</AlertTitle>}
      {children}
    </Alert>
  );
}
