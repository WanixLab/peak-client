'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Box } from '@mui/material';

import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';
import { axisTitle } from './axisTitle';
import { useChartPalette } from './DashboardApexCharts';
import { usePassMarks } from './passMarks';
import { ACCENT } from '@/theme/accents';

export interface SeriesRoundBar {
  label: string;
  title: string;
  /** Page of this round's result — clicking the bar opens it. */
  href?: string;
  /** Round score in percent, null when not graded yet. */
  score: number | null;
  /** Running total after this round, null when not graded yet. */
  running: number | null;
  passed: boolean | null;
  threshold: number | null;
  /** Raw points (sum formulas): round score / max and the running sum / its max. */
  raw?: { got: number | null; max: number | null; running: number | null; runningMax: number | null };
}

export const ROUND_COLOR = { pass: ACCENT.green, fail: ACCENT.red, scored: ACCENT.violet } as const;

/**
 * One series' rounds: a bar per round in one colour (`color`, default by result),
 * the running total as a neutral line over the bars and the pass mark as a dashed line.
 * Rounds not graded yet keep their slot on the axis with no bar.
 */
export default function SeriesRoundsBarChart({ rounds, height = 260, color, raw = false }: { rounds: SeriesRoundBar[]; height?: number; color?: string; /** plot raw points instead of percent */ raw?: boolean }) {
  // raw mode: bars on the left axis (0..largest round max), running sum on the right axis (0..total max)
  const barMax = raw ? Math.max(1, ...rounds.map((r) => r.raw?.max ?? 0)) : 100;
  const runMax = raw ? Math.max(1, ...rounds.map((r) => r.raw?.runningMax ?? 0)) : 100;
  const fmt = (v: number) => v.toLocaleString('th-TH', { maximumFractionDigits: 2 });
  // whole-number ticks on small raw scales (0–5 → 0,1,2,3,4,5) so labels never skip or round wrongly
  const ticksFor = (top: number) => (Number.isInteger(top) && top <= 10 ? top : 5);
  const router = useRouter();
  const pass = usePassMarks();
  const open = (index: number) => { const href = rounds[index]?.href; if (href) router.push(href); };
  const chart = useChartPalette();
  const colors = rounds.map((r) => color ?? (r.passed === true ? ROUND_COLOR.pass : r.passed === false ? ROUND_COLOR.fail : ROUND_COLOR.scored));
  const lineColor = ACCENT.violet;
  // pass mark as its own dashed step line whenever one line on the axis can't say it
  // (marks differ per round, or raw points where the % mark depends on each round's max)
  // each round's pass mark in the bar axis' unit, drawn as a green dashed tick across its bar
  const passData = rounds.map((r) => (r.threshold == null ? null : raw ? (r.raw?.max ? Math.round(r.threshold * r.raw.max) / 100 : null) : r.threshold));

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { type: 'line', background: 'transparent', toolbar: { show: false }, zoom: { enabled: false }, fontFamily: 'inherit', animations: { speed: 400 }, events: { dataPointSelection: (_e, _c, opts) => open(opts?.dataPointIndex ?? -1), mounted: (ctx: never) => pass.measure(ctx), animationEnd: (ctx: never) => pass.measure(ctx), updated: (ctx: never) => pass.measure(ctx) } },
    plotOptions: { bar: { columnWidth: rounds.length <= 3 ? '28%' : '42%', borderRadius: color ? 4 : 8, borderRadiusApplication: 'end' } },
    colors: [
      ({ dataPointIndex, seriesIndex }: { dataPointIndex: number; seriesIndex: number }) => (seriesIndex === 0 ? colors[dataPointIndex] : lineColor),
      lineColor,
    ],
    fill: color ? { type: 'solid', opacity: 1 } : { type: ['gradient', 'solid'], gradient: { shade: 'light', type: 'vertical', shadeIntensity: 0.2, opacityFrom: 1, opacityTo: 0.75, stops: [0, 100] } },
    stroke: { width: [0, color ? 2 : 3], curve: 'smooth', dashArray: [0, 0] },
    markers: { size: [0, color ? 4 : 5], strokeColors: chart.paper, strokeWidth: 2, hover: { size: 7 } },
    dataLabels: {
      enabled: true,
      enabledOnSeries: [0],
      formatter: (v) => (v == null ? '' : raw ? fmt(Number(v)) : Number(v).toFixed(1)),
      offsetY: -22,
      style: { fontSize: '12px', fontWeight: 700, colors: [chart.textPrimary] },
      background: { enabled: false },
    },
    grid: { borderColor: chart.grid, strokeDashArray: 4, xaxis: { lines: { show: false } }, padding: { left: 8, right: 8, top: 4 } },
    xaxis: {
      title: axisTitle('รอบการประเมิน', chart.textSecondary),
      categories: rounds.map((r) => r.label),
      labels: { style: { colors: chart.textSecondary, fontSize: '12px', fontWeight: 600 } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
    },
    yaxis: raw ? [
      { seriesName: 'คะแนนรอบนี้', min: 0, max: barMax, tickAmount: ticksFor(barMax), title: axisTitle('คะแนนรอบ', chart.textSecondary), labels: { formatter: (v) => fmt(Number(v.toFixed(2))), style: { colors: chart.textSecondary } } },
      { seriesName: 'คะแนนรวมถึงรอบนั้น', opposite: true, min: 0, max: runMax, tickAmount: ticksFor(runMax), title: axisTitle('คะแนนรวมถึงรอบนั้น', chart.textSecondary), labels: { formatter: (v) => fmt(Number(v.toFixed(2))), style: { colors: chart.textSecondary } } },
    ] : { title: axisTitle('คะแนน (%)', chart.textSecondary), min: 0, max: 100, tickAmount: 4, labels: { formatter: (v) => `${Math.round(v)}%`, style: { colors: chart.textSecondary } } },
    legend: { show: false },
    tooltip: {
      theme: chart.mode,
      shared: true,
      intersect: false,
      x: { formatter: (_v, opts) => rounds[opts?.dataPointIndex ?? 0]?.title ?? '' },
      y: { formatter: (v, opts) => {
        if (v == null) return 'ยังไม่ประเมิน';
        if (!raw) return `${v.toFixed(1)}%`;
        const r = rounds[opts?.dataPointIndex ?? 0]?.raw;
        const max = opts?.seriesIndex === 0 ? r?.max : r?.runningMax;
        return max ? `${fmt(v)} / ${fmt(max)}` : fmt(v);
      } },
    },
    // phones: drop data labels and shrink axis text so the bars have room (titles stay)
    responsive: [{ breakpoint: 600, options: {
      dataLabels: { enabled: false },
      plotOptions: { bar: { columnWidth: '60%' } },
      yaxis: raw ? [
        { seriesName: 'คะแนนรอบนี้', min: 0, max: barMax, tickAmount: ticksFor(barMax), title: axisTitle('คะแนนรอบ', chart.textSecondary), labels: { formatter: (v: number) => fmt(Number(v.toFixed(2))), style: { colors: chart.textSecondary, fontSize: '10px' } } },
        { seriesName: 'คะแนนรวมถึงรอบนั้น', opposite: true, min: 0, max: runMax, tickAmount: ticksFor(runMax), title: axisTitle('คะแนนรวม', chart.textSecondary), labels: { formatter: (v: number) => fmt(Number(v.toFixed(2))), style: { colors: chart.textSecondary, fontSize: '10px' } } },
        ] : { title: axisTitle('คะแนน (%)', chart.textSecondary), min: 0, max: 100, tickAmount: 4, labels: { formatter: (v: number) => `${Math.round(v)}%`, style: { colors: chart.textSecondary, fontSize: '10px' } } },
      xaxis: { title: axisTitle('รอบการประเมิน', chart.textSecondary), labels: { style: { fontSize: '10px' } } },
    } }],
    theme: { mode: chart.mode },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [rounds, chart, raw, barMax, runMax, pass]);

  return (
    <Box sx={{ mx: -1, '& .apexcharts-bar-area': { cursor: 'pointer' } }}>
      <ApexChart
        type="line"
        height={height}
        options={options}
        series={[
          { name: 'คะแนนรอบนี้', type: 'bar', data: rounds.map((r, i) => { const y = raw ? r.raw?.got ?? null : r.score; return y == null ? { x: r.label, y: null } : { x: r.label, y, goals: pass.goals(passData[i]) }; }) },
          { name: 'คะแนนรวมถึงรอบนั้น', type: 'line', data: rounds.map((r) => ({ x: r.label, y: raw ? r.raw?.running ?? null : r.running })) },
        ]}
      />
    </Box>
  );
}
