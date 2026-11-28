'use client';

import { Box, Dialog, type DialogProps } from '@mui/material';

/** Reuse assignment views as either a dialog or an in-page tab panel. */
export default function AssignmentPanelFrame({ embedded, children, ...props }: DialogProps & { embedded?: boolean }) {
  if (embedded) return <Box sx={{ minWidth: 0, '& > .MuiDialogTitle-root': { display: 'none' }, '& > .MuiDialogContent-root': { overflow: 'visible', p: 0, border: 0 }, '& > .MuiBox-root:first-of-type': { display: 'none' } }}>{children}</Box>;
  return <Dialog {...props}>{children}</Dialog>;
}
