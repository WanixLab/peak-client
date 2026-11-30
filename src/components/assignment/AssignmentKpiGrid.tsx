'use client';

import { Children, cloneElement, isValidElement, type ReactNode } from 'react';
import { Grid } from '@mui/material';
import KpiCard, { type KpiCardProps } from '@/components/common/KpiCard';

/** Use the same responsive KPI layout as the My Evaluations page. */
export default function AssignmentKpiGrid({ children }: { children: ReactNode }) {
  return <Grid container spacing={2}>
    {Children.map(children, (child) => <Grid size={{ xs: 12, sm: 6, lg: 3 }} sx={{ minWidth: 0 }}>
      {isValidElement<KpiCardProps>(child) && child.type === KpiCard
        ? cloneElement(child, { caption: child.props.caption ?? '\u00a0' })
        : child}
    </Grid>)}
  </Grid>;
}
