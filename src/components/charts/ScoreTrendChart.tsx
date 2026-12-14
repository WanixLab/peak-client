'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Box } from '@mui/material';

import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';
import { axisTitle } from './axisTitle';
import { escapeHtml, useChartPalette } from './DashboardApexCharts';
import { usePassMarks } from './passMarks';
import ScoreResultLegend, { resultBarColor } from './ScoreResultLegend';

export interface ScoreTrendPoint {
  /** Short x label (a date). */
  label: string;
  /** Assignment title, shown in the tooltip. */
  title: string;
  /** Page of this result — clicking the bar opens it. */
  href?: string;
  /** Second tooltip line, e.g. "ทีม T5, คณะกรรมการ". */
  detail: string;
  /** Score in percent — what the bar shows. */
  score: number;
  /** Raw points got and full marks, shown in the tooltip. */
  got: number;
  max: number;
  threshold: number | null;
  /** Result against the pass mark — sets the bar colour; null when not judged. */
  passed: boolean | null;
}

/**
 * Scores in time order, one bar per assignment, green when passed, red when not.
 * Unlike a line it never implies that unrelated assignments (a series round and
 * a one-off evaluation) are one continuous trend.
 */
export default function ScoreTrendChart({ points, height = 280 }: { points: ScoreTrendPoint[]; height?: number }) {
  const fmt = (v: number) => v.toLocaleString('th-TH', { maximumFractionDigits: 2 });
  const chart = useChartPalette();
  const router = useRouter();
  const open = (index: number) => { const href = points[index]?.href; if (href) router.push(href); };
  const pass = usePassMarks();

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { type: 'bar', background: 'transparent', toolbar: { show: false }, zoom: { enabled: false }, fontFamily: 'inherit', events: { dataPointSelection: (_e, _c, opts) => open(opts?.dataPointIndex ?? -1), mounted: (ctx: never) => pass.measure(ctx), animationEnd: (ctx: never) => pass.measure(ctx), updated: (ctx: never) => pass.measure(ctx) } },
    colors: [({ dataPointIndex }: { dataPointIndex: number }) => resultBarColor(chart.score, points[dataPointIndex]?.passed ?? null)],
    fill: { opacity: 1 },
    states: { hover: { filter: { type: 'darken' } } },
    plotOptions: { bar: { columnWidth: points.length < 4 ? '32%' : '55%', borderRadius: 6, borderRadiusApplication: 'end', dataLabels: { position: 'top' } } },
    dataLabels: {
      enabled: true,
      enabledOnSeries: [0],
      formatter: (v: number) => `${v.toFixed(1)}%`,
      offsetY: -20,
      style: { fontSize: '12px', fontWeight: 600, colors: [chart.textPrimary] },
      // mixed (bar + line) charts box the labels by default — keep them plain like before
      background: { enabled: false },
    },
    grid: { borderColor: chart.grid, strokeDashArray: 4 },
    xaxis: {
      title: axisTitle('งานประเมิน (เรียงตามเวลา)', chart.textSecondary),
      type: 'category',
      labels: { formatter: (v: string) => points[Number(v)]?.label ?? v, style: { colors: chart.textSecondary, fontSize: '11px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
    },
    yaxis: { title: axisTitle('คะแนน (%)', chart.textSecondary), min: 0, max: 100, tickAmount: 4, labels: { formatter: (v) => `${Math.round(v)}%`, style: { colors: chart.textSecondary } } },
    legend: { show: false },
    tooltip: {
      theme: chart.mode,
      // one fact per line and wrapped text — the default single line ran past the card and was cut off
      custom: ({ dataPointIndex }) => {
        const p = points[dataPointIndex];
        if (!p) return '';
        return '<div style="box-sizing:border-box;width:max-content;max-width:min(240px, 46vw);padding:10px 12px;white-space:normal;overflow-wrap:anywhere;line-height:1.6;font-size:calc(12px * var(--app-font-scale, 1))">'
          + `<div style="font-weight:600;margin-bottom:4px">${escapeHtml(p.title)}</div>`
          + `<div><b>${p.score.toFixed(1)}%</b> (${fmt(p.got)} / ${fmt(p.max)} คะแนน)</div>`
          + (p.threshold != null ? `<div>เกณฑ์ผ่าน ${p.threshold}%</div>` : '')
          + `<div style="color:${chart.textSecondary}">${escapeHtml(p.detail)}</div></div>`;
      },
    },
    theme: { mode: chart.mode },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open() reads points and the router
  }), [points, chart, pass]);

  return (
    <Box sx={{ mx: -1, '& .apexcharts-bar-area': { cursor: 'pointer' }, ...pass.haloSx }}>
      <ApexChart type="bar" height={height} options={options} series={[{ name: 'คะแนน', data: points.map((p, i) => ({ x: String(i), y: p.score, goals: pass.goals(p.threshold) })) }]} />
      <ScoreResultLegend bars={points} />
    </Box>
  );
}
