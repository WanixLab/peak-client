'use client';

import * as React from 'react';
import { useChartPalette } from './DashboardApexCharts';

/**
 * Pass marks drawn with ApexCharts' own bar "goals": a green dashed line across
 * each bar at that bar's pass mark. Apex places goals exactly on its bars, so
 * they never drift; the line's half-length is measured from the drawn bars so
 * it sticks out a little past each side.
 *
 *   const pass = usePassMarks();
 *   chart.events: { mounted: pass.measure, animationEnd: pass.measure, updated: pass.measure }
 *   data: values.map((y, i) => ({ x, y, goals: pass.goals(marks[i]) }))
 *   <Box sx={pass.haloSx}> around the chart
 */
export function usePassMarks() {
  const { paper, score: { passMark: color } } = useChartPalette();
  // half the goal line's length in px (Apex draws it from center − w to center + w)
  const [half, setHalf] = React.useState(24);

  const measure = React.useCallback((ctx: { el?: HTMLElement }) => {
    const bar = ctx?.el?.querySelector<SVGGraphicsElement>('.apexcharts-bar-area');
    if (!bar) return;
    const width = bar.getBBox().width;
    if (!width) return;
    const next = Math.round(width / 2 + Math.min(10, Math.max(5, width * 0.15)));
    setHalf((prev) => (Math.abs(prev - next) > 1 ? next : prev));
  }, []);

  const goals = React.useCallback(
    (mark: number | null | undefined) => (mark == null ? [] : [{
      name: 'เกณฑ์ผ่าน',
      value: mark,
      strokeWidth: half,
      strokeHeight: 4,
      strokeDashArray: 7,
      strokeLineCap: 'round' as const,
      strokeColor: color,
    }]),
    [half, color],
  );

  // ขอบสีพื้นการ์ดรอบขีดเกณฑ์ เส้น และตัวเลข ให้อ่านออกเมื่อทับแท่งหรือเส้นสีใดก็ได้
  const haloSx = React.useMemo(() => ({
    '& .apexcharts-bar-goals-markers, & .apexcharts-line-series': { filter: `drop-shadow(0 0 1px ${paper}) drop-shadow(0 0 1px ${paper})` },
    // Apex ไม่วาดขีดใหม่เมื่อสลับโหมดสว่าง/มืด จึงกำหนดสีผ่าน CSS ด้วย
    '& .apexcharts-bar-goals-markers line': { stroke: color },
    '& .apexcharts-datalabel': { paintOrder: 'stroke', stroke: paper, strokeWidth: 4, strokeLinejoin: 'round' },
  }), [paper, color]);

  return { measure, goals, half, haloSx };
}
