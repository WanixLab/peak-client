'use client';

import * as React from 'react';
import { Box } from '@mui/material';

import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';
import { axisTitle } from './axisTitle';
import { useChartPalette } from './DashboardApexCharts';

export interface CategoryDatum {
  label: string;
  value: number;
  /** Per-bar colour. When omitted for every datum, the single `color` is used. */
  color?: string;
}

/**
 * A flexible categorical bar chart (ApexCharts) for counts or percentages —
 * vertical columns by default, horizontal when `horizontal`. Bars can share one
 * `color` or carry their own (`datum.color`, distributed). Axis/grid colours
 * track the MUI theme for light/dark mode.
 */
export default function CategoryBarChart({
  data,
  color,
  horizontal = false,
  height = 280,
  max,
  valueSuffix = '',
  valueLabel,
  categoryTitle,
  valueTitle,
}: {
  /** Axis titles: the category axis and the value axis (swapped onto x/y by `horizontal`). */
  categoryTitle?: string;
  valueTitle?: string;
  data: CategoryDatum[];
  /** Fallback bar colour when data carry no per-bar colour. */
  color: string;
  horizontal?: boolean;
  height?: number;
  /** Fixed axis maximum (e.g. 100 for percentages). */
  max?: number;
  /** Appended to data labels and tooltips, e.g. `'%'`. */
  valueSuffix?: string;
  /** Custom data label / tooltip text per bar, e.g. `42 / 50`. Overrides `valueSuffix`. */
  valueLabel?: (value: number, index: number) => string;
}) {
  const chart = useChartPalette();
  const perBar = data.some((d) => d.color);
  const colors = perBar ? data.map((d) => d.color ?? color) : [color];
  const fmt = (v: number, index = 0) => (valueLabel ? valueLabel(v, index) : `${Math.round(v)}${valueSuffix}`);

  const options = React.useMemo<ApexOptions>(
    () => ({
      chart: { type: 'bar', background: 'transparent', toolbar: { show: false }, fontFamily: 'inherit' },
      plotOptions: {
        bar: {
          horizontal,
          distributed: perBar,
          borderRadius: 6,
          borderRadiusApplication: 'end',
          columnWidth: '58%',
          barHeight: '62%',
          dataLabels: { position: horizontal ? 'center' : 'top' },
        },
      },
      colors,
      fill: { opacity: 1 },
      dataLabels: {
        enabled: true,
        offsetY: horizontal ? 0 : -20,
        formatter: (v, opts) => fmt(Number(v), opts?.dataPointIndex ?? 0),
        style: {
          colors: [horizontal ? '#fff' : chart.textPrimary],
          fontWeight: 700,
          fontSize: '12px',
        },
      },
      grid: { borderColor: chart.grid, strokeDashArray: 4, padding: { top: 8 } },
      // The numeric (value) axis is x when horizontal, y otherwise — format only
      // that side so category labels stay as text (avoids NaN on the label axis).
      xaxis: {
        ...((horizontal ? valueTitle : categoryTitle) ? { title: axisTitle((horizontal ? valueTitle : categoryTitle)!, chart.textSecondary) } : {}),
        categories: data.map((d) => d.label),
        labels: {
          style: { colors: chart.textSecondary },
          ...(horizontal ? { formatter: (v: string) => (valueLabel ? String(Math.round(Number(v))) : fmt(Number(v))) } : {}),
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
        ...(horizontal && max != null ? { max } : {}),
      },
      yaxis: {
        ...((horizontal ? categoryTitle : valueTitle) ? { title: axisTitle((horizontal ? categoryTitle : valueTitle)!, chart.textSecondary) } : {}),
        ...(!horizontal && max != null ? { min: 0, max } : {}),
        labels: {
          style: { colors: chart.textSecondary },
          ...(horizontal ? {} : { formatter: (v: number) => (valueLabel ? String(Math.round(Number(v))) : fmt(Number(v))) }),
        },
      },
      legend: { show: false },
      states: { active: { filter: { type: 'none' } } },
      tooltip: {
        theme: chart.mode,
        y: { formatter: (v, opts) => fmt(Number(v), opts?.dataPointIndex ?? 0) },
      },
      theme: { mode: chart.mode },
    }),
    // fmt is rebuilt from valueLabel/valueSuffix each render
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, colors, perBar, horizontal, max, chart, valueLabel, valueSuffix, categoryTitle, valueTitle],
  );

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart
        type="bar"
        options={options}
        series={[{ name: 'value', data: data.map((d) => d.value) }]}
        height={height}
        width="100%"
      />
    </Box>
  );
}
