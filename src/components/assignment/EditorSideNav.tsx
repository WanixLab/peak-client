'use client';

import * as React from 'react';
import { Box, Card, CardContent, Grid, Typography } from '@mui/material';

/** สรุปการมอบหมายที่เลือกไว้ แสดงในขั้นตรวจสอบก่อนบันทึก */
export function EditorSummary({ rows, footer }: {
  rows: Array<{ label: string; value: React.ReactNode; muted?: boolean }>;
  footer?: React.ReactNode;
}) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 1.5 }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Typography variant="subtitle2" sx={{ mb: 1.25 }}>สรุปการมอบหมาย</Typography>
        <Grid container spacing={1.5}>
          {rows.map((row) => (
            <Grid key={row.label} size={{ xs: 12, sm: 6, lg: 4 }} sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>{row.label}</Typography>
              <Typography
                variant={row.muted ? 'body2' : 'subtitle2'}
                sx={{ color: row.muted ? 'text.disabled' : 'text.primary', overflowWrap: 'anywhere' }}
              >
                {row.value}
              </Typography>
            </Grid>
          ))}
        </Grid>
        {footer && (
          <Box sx={{ mt: 1.75, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>{footer}</Box>
        )}
      </CardContent>
    </Card>
  );
}
