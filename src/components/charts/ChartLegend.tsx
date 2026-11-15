'use client';

import * as React from 'react';
import { Box, Stack, Typography } from '@mui/material';

export interface ChartLegendItem {
  label: string;
  color?: string;
  /** Custom swatch (e.g. a threshold tick); defaults to a rounded square in `color`. */
  swatch?: React.ReactNode;
}

/** Legend มาตรฐานของกราฟ: อยู่ใต้กราฟ จัดกึ่งกลาง จุดกลม 10px + ข้อความ caption (แบบเดียวกับกราฟหน้า score/my-scores) */
export default function ChartLegend({ items }: { items: ChartLegendItem[] }) {
  return (
    <Stack direction="row" spacing={2} sx={{ mt: 1, flexWrap: 'wrap', justifyContent: 'center', rowGap: 0.5 }}>
      {items.map((item) => (
        <Stack key={item.label} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          {item.swatch ?? <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />}
          <Typography variant="caption" color="text.secondary">{item.label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
