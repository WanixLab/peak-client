'use client';

import * as React from 'react';
import { Box } from '@mui/material';
import { ThemeProvider, type Breakpoint, type Theme } from '@mui/material/styles';

/**
 * ให้ responsive styles ของฟอร์ม (`sx={{ xs, sm, ... }}`, `theme.breakpoints.*`) อิงความกว้างของ
 * กล่องฟอร์มแทนความกว้างหน้าจอ — ฟอร์มที่อยู่ในกล่องแคบ (เช่น ตัวอย่างแบบฟอร์มที่ย่อเป็นขนาดมือถือ)
 * จึงจัดวางแบบเดียวกับหน้าประเมินบนมือถือจริง ทุกที่ที่ render ฟอร์มได้พฤติกรรมเดียวกัน
 *
 * ทำโดยครอบด้วย theme ที่ breakpoints สร้าง `@container` query แทน `@media` และตั้ง
 * `container-type: inline-size` ที่กล่องนอกสุด
 */
const CONTAINER_NAME = 'peak-form';

function containerTheme(outer: Theme): Theme {
  const { values, unit = 'px' } = outer.breakpoints;
  const step = 5;
  const keys = outer.breakpoints.keys;
  const value = (key: Breakpoint | number) => (typeof key === 'number' ? key : values[key]);
  const query = (condition: string) => `@container ${CONTAINER_NAME} ${condition}`;
  const up = (key: Breakpoint | number) => query(`(min-width:${value(key)}${unit})`);
  const down = (key: Breakpoint | number) => query(`(max-width:${value(key) - step / 100}${unit})`);
  const between = (start: Breakpoint | number, end: Breakpoint | number) =>
    query(`(min-width:${value(start)}${unit}) and (max-width:${value(end) - step / 100}${unit})`);
  const only = (key: Breakpoint) => {
    const next = keys[keys.indexOf(key) + 1];
    return next ? between(key, next) : up(key);
  };
  const not = (key: Breakpoint) => {
    const index = keys.indexOf(key);
    if (index === 0) return up(keys[1]);
    if (index === keys.length - 1) return down(key);
    return query(`not ((min-width:${values[key]}${unit}) and (max-width:${values[keys[index + 1]] - step / 100}${unit}))`);
  };
  return { ...outer, breakpoints: { ...outer.breakpoints, up, down, between, only, not } };
}

export default function ContainerBreakpoints({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ containerType: 'inline-size', containerName: CONTAINER_NAME, minWidth: 0, width: '100%' }}>
      <ThemeProvider theme={containerTheme}>{children}</ThemeProvider>
    </Box>
  );
}
