'use client';

import * as React from 'react';
import { Box } from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';
import { axisTitle } from './axisTitle';

function useChartPalette() {
  const { mode, systemMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  return React.useMemo(() => {
    const dark = resolvedMode === 'dark';
    return {
      mode: (dark ? 'dark' : 'light') as 'dark' | 'light',
      text: dark ? '#94A3B8' : '#64748B',
      paper: dark ? '#111827' : '#FFFFFF',
      grid: dark ? '#273449' : '#E2E8F0',
      /** single-series mark colour — validated against both surfaces */
      accent: dark ? '#8B5CF6' : '#7C3AED',
      /** value labels wear text ink, never the series colour */
      label: dark ? '#E2E8F0' : '#334155',
    };
  }, [resolvedMode]);
}

const baseChart = (fontFamily?: string): ApexOptions['chart'] => ({
  background: 'transparent',
  fontFamily: fontFamily ?? 'inherit',
  toolbar: { show: false },
  zoom: { enabled: false },
  animations: { enabled: true, speed: 450 },
});

export interface ScoreTrendPoint {
  label: string;
  score: number;
}

export function PersonalScoreTrendChart({ data, height = 240 }: { data: ScoreTrendPoint[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'area' },
    colors: ['#6D28D9'],
    stroke: { curve: 'smooth', width: 3 },
    fill: {
      type: 'gradient',
      gradient: { opacityFrom: 0.34, opacityTo: 0.02, stops: [0, 90, 100] },
    },
    markers: {
      size: 5,
      strokeWidth: 3,
      strokeColors: palette.paper,
      hover: { size: 7 },
    },
    dataLabels: { enabled: false },
    annotations: {
      yaxis: [{
        y: 60,
        borderColor: '#F59E0B',
        strokeDashArray: 5,
        label: {
          text: 'เกณฑ์ผ่าน 60',
          borderColor: 'transparent',
          style: { color: '#B45309', background: 'transparent', fontSize: '10px' },
        },
      }],
    },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { left: 5, right: 10 } },
    xaxis: {
      title: axisTitle('งานประเมิน', palette.text),
      categories: data.map((point) => point.label),
      labels: { trim: true, rotate: 0, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: axisTitle('คะแนน (%)', palette.text),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(value)}`, style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: { theme: palette.mode, y: { formatter: (value) => `${value.toFixed(1)}%` } },
    theme: { mode: palette.mode },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="area" options={options} series={[{ name: 'คะแนน', data: data.map((point) => point.score) }]} height={height} width="100%" />
    </Box>
  );
}

export interface ScoreDistributionDatum {
  label: string;
  count: number;
}

export function ScoreDistributionChart({ data, height = 270 }: { data: ScoreDistributionDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'bar' },
    colors: ['#EF4444', '#F59E0B', '#38BDF8', '#6D28D9', '#10B981'],
    plotOptions: {
      bar: { borderRadius: 7, distributed: true, columnWidth: '58%', dataLabels: { position: 'top' } },
    },
    dataLabels: {
      enabled: true,
      offsetY: -20,
      formatter: (value) => String(value),
      style: { colors: [palette.text], fontSize: '11px', fontWeight: 700 },
    },
    legend: { show: false },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { top: 18, left: 4, right: 4 } },
    xaxis: {
      title: axisTitle('ช่วงคะแนน (%)', palette.text),
      categories: data.map((item) => item.label),
      labels: { style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: axisTitle('จำนวนผลลัพธ์', palette.text),
      min: 0,
      forceNiceScale: true,
      labels: { formatter: (value) => String(Math.round(value)), style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: { theme: palette.mode, y: { formatter: (value) => `${value} ผลลัพธ์` } },
    theme: { mode: palette.mode },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="bar" options={options} series={[{ name: 'ผลลัพธ์', data: data.map((item) => item.count) }]} height={height} width="100%" />
    </Box>
  );
}

export interface CourseAverageDatum {
  label: string;
  average: number;
  results: number;
}

export function CourseAverageChart({ data, height = 270 }: { data: CourseAverageDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'bar' },
    colors: ['#6D28D9'],
    plotOptions: { bar: { horizontal: true, borderRadius: 7, barHeight: '48%' } },
    dataLabels: {
      enabled: true,
      formatter: (value) => `${Number(value).toFixed(1)}%`,
      style: { fontSize: '11px', fontWeight: 800 },
    },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { left: 8, right: 18 } },
    xaxis: {
      title: axisTitle('คะแนนเฉลี่ย (%)', palette.text),
      categories: data.map((item) => item.label),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(Number(value))}`, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { title: axisTitle('รายวิชา', palette.text), labels: { style: { colors: palette.text, fontSize: '11px', fontWeight: 700 } } },
    tooltip: {
      theme: palette.mode,
      custom: ({ dataPointIndex }) => {
        const item = data[dataPointIndex];
        return `<div style="padding:10px 12px"><b>${item.label}</b><br/>เฉลี่ย ${item.average.toFixed(1)}%, ${item.results} ผลลัพธ์</div>`;
      },
    },
    theme: { mode: palette.mode },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="bar" options={options} series={[{ name: 'คะแนนเฉลี่ย', data: data.map((item) => item.average) }]} height={height} width="100%" />
    </Box>
  );
}

/** Line-chart style shared by the score analytics charts: one 2px series, 8px markers, crosshair tooltip. */
function lineOptions(palette: ReturnType<typeof useChartPalette>, fontFamily: string | undefined, categories: string[], xTitle: string): ApexOptions {
  return {
    chart: { ...baseChart(fontFamily), type: 'line' },
    colors: [palette.accent],
    stroke: { curve: 'straight', width: 2 },
    markers: { size: 4, strokeWidth: 2, strokeColors: palette.paper, hover: { size: 6 } },
    dataLabels: { enabled: false },
    legend: { show: false },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { top: 8, left: 8, right: 16 } },
    xaxis: {
      title: axisTitle(xTitle, palette.text),
      categories,
      labels: { trim: true, rotate: 0, hideOverlappingLabels: true, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      crosshairs: { show: true, stroke: { color: palette.grid, width: 1, dashArray: 0 } },
      tooltip: { enabled: false },
    },
    theme: { mode: palette.mode },
  };
}

/** Score distribution as a line — number of results per score band. */
export function ScoreDistributionLineChart({ data, height = 270 }: { data: ScoreDistributionDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    ...lineOptions(palette, theme.typography.fontFamily, data.map((item) => item.label), 'ช่วงคะแนน (%)'),
    yaxis: {
      title: axisTitle('จำนวนผลลัพธ์', palette.text),
      min: 0,
      forceNiceScale: true,
      labels: { formatter: (value) => String(Math.round(value)), style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: { theme: palette.mode, y: { formatter: (value) => `${value} ผลลัพธ์` } },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="line" options={options} series={[{ name: 'จำนวนผลลัพธ์', data: data.map((item) => item.count) }]} height={height} width="100%" />
    </Box>
  );
}

/** Course averages as a line — one point per course, scale fixed to 0–100. */
export function CourseAverageLineChart({ data, height = 270 }: { data: CourseAverageDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    ...lineOptions(palette, theme.typography.fontFamily, data.map((item) => item.label), 'รายวิชา'),
    yaxis: {
      title: axisTitle('คะแนนเฉลี่ย (%)', palette.text),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(value)}`, style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: {
      theme: palette.mode,
      custom: ({ dataPointIndex }) => {
        const item = data[dataPointIndex];
        return `<div style="padding:10px 12px"><b>${item.label}</b><br/>เฉลี่ย ${item.average.toFixed(1)}%, ${item.results} ผลลัพธ์</div>`;
      },
    },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="line" options={options} series={[{ name: 'คะแนนเฉลี่ย', data: data.map((item) => Number(item.average.toFixed(1))) }]} height={height} width="100%" />
    </Box>
  );
}

export interface ScoreTimelinePoint {
  /** Short date shown on the x-axis. */
  label: string;
  title: string;
  course: string;
  score: number;
}

/**
 * Personal score over time — one point per assignment, straight segments
 * (no interpolated values between assignments), 0–100 scale.
 */
export function PersonalScoreTimelineChart({ data, height = 240 }: { data: ScoreTimelinePoint[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    ...lineOptions(palette, theme.typography.fontFamily, data.map((point) => point.label), 'งานประเมิน'),
    yaxis: {
      title: axisTitle('คะแนน (%)', palette.text),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(value)}`, style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: {
      theme: palette.mode,
      custom: ({ dataPointIndex }) => {
        const point = data[dataPointIndex];
        const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
        return `<div style="padding:10px 12px;max-width:260px;white-space:normal"><b>${escape(point.title)}</b><br/>${escape(point.course)} ${escape(point.label)}<br/>คะแนน <b>${point.score.toFixed(1)}%</b></div>`;
      },
    },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="line" options={options} series={[{ name: 'คะแนน', data: data.map((point) => Number(point.score.toFixed(1))) }]} height={height} width="100%" />
    </Box>
  );
}


/** Results per score band — one hue (the bands are already ordered), count on each column. */
export function ScoreBandChart({ data, height = 270 }: { data: ScoreDistributionDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'bar' },
    colors: [palette.accent],
    plotOptions: { bar: { borderRadius: 4, borderRadiusApplication: 'end', columnWidth: '56%', dataLabels: { position: 'top' } } },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    dataLabels: {
      enabled: true,
      offsetY: -20,
      formatter: (value) => (Number(value) > 0 ? String(value) : ''),
      style: { colors: [palette.label], fontSize: '12px', fontWeight: 600 },
    },
    legend: { show: false },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { top: 18, left: 4, right: 4 } },
    xaxis: {
      categories: data.map((item) => item.label),
      title: axisTitle('ช่วงคะแนน (%)', palette.text),
      labels: { style: { colors: palette.text, fontSize: '11px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      title: axisTitle('จำนวนผลลัพธ์', palette.text),
      labels: { formatter: (value) => String(Math.round(value)), style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: { theme: palette.mode, y: { formatter: (value) => `${value} ผลลัพธ์` } },
    theme: { mode: palette.mode },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="bar" options={options} series={[{ name: 'ผลลัพธ์', data: data.map((item) => item.count) }]} height={height} width="100%" />
    </Box>
  );
}

export interface ResultStateDatum {
  label: string;
  count: number;
  /** State colour — the state name is always on the axis, never colour alone. */
  color: string;
}

/** How many results sit in each state (pending → complete) — horizontal bars, count at the bar end. */
export function ResultStateChart({ data, height }: { data: ResultStateDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const chartHeight = height ?? Math.max(180, data.length * 44 + 60);
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'bar' },
    colors: data.map((item) => item.color),
    plotOptions: { bar: { horizontal: true, distributed: true, borderRadius: 4, borderRadiusApplication: 'end', barHeight: '56%', dataLabels: { position: 'top' } } },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    dataLabels: {
      enabled: true,
      offsetX: 24,
      formatter: (value) => String(value),
      style: { colors: [palette.label], fontSize: '12px', fontWeight: 600 },
    },
    legend: { show: false },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { left: 8, right: 32 } },
    xaxis: {
      categories: data.map((item) => item.label),
      title: axisTitle('จำนวนผลลัพธ์', palette.text),
      labels: { formatter: (value) => `${Math.round(Number(value))}`, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { title: axisTitle('สถานะผล', palette.text), labels: { style: { colors: palette.label, fontSize: '12px' } } },
    tooltip: { theme: palette.mode, y: { formatter: (value) => `${value} ผลลัพธ์`, title: { formatter: () => '' } } },
    theme: { mode: palette.mode },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="bar" options={options} series={[{ name: 'ผลลัพธ์', data: data.map((item) => item.count) }]} height={chartHeight} width="100%" />
    </Box>
  );
}

/** Course averages ranked high → low, value at the bar end; height follows the course count. */
export function CourseAverageRankChart({ data, height, barHeight = '56%' }: { data: CourseAverageDatum[]; height?: number; barHeight?: string }) {
  const theme = useTheme();
  const palette = useChartPalette();
  // ~40px per course keeps bars readable whether there are 2 courses or 12
  const chartHeight = height ?? Math.max(200, data.length * 40 + 70);
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'bar' },
    colors: [palette.accent],
    plotOptions: { bar: { horizontal: true, borderRadius: 4, borderRadiusApplication: 'end', barHeight, dataLabels: { position: 'top' } } },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    dataLabels: {
      enabled: true,
      offsetX: 30,
      formatter: (value) => `${Number(value).toFixed(1)}%`,
      style: { colors: [palette.label], fontSize: '12px', fontWeight: 600 },
    },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { left: 8, right: 36 } },
    xaxis: {
      title: axisTitle('คะแนนเฉลี่ย (%)', palette.text),
      categories: data.map((item) => item.label),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(Number(value))}`, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { title: axisTitle('รายวิชา', palette.text), labels: { style: { colors: palette.label, fontSize: '12px', fontWeight: 600 } } },
    tooltip: {
      theme: palette.mode,
      custom: ({ dataPointIndex }) => {
        const item = data[dataPointIndex];
        return `<div style="padding:10px 12px"><b>${item.label}</b><br/>เฉลี่ย ${item.average.toFixed(1)}%, ${item.results} ผลลัพธ์</div>`;
      },
    },
    theme: { mode: palette.mode },
  }), [barHeight, data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="bar" options={options} series={[{ name: 'คะแนนเฉลี่ย', data: data.map((item) => Number(item.average.toFixed(1))) }]} height={chartHeight} width="100%" />
    </Box>
  );
}

export interface ScoreBandCourseDatum extends ScoreDistributionDatum {
  /** Courses whose results fall in this band — shown when the point is tapped. */
  courses: { label: string; count: number }[];
}

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

/**
 * Score distribution as a smooth curve with a soft fill underneath.
 * Hover / tap a band to see which courses its results come from.
 */
export function ScoreDistributionAreaChart({ data, height = 300 }: { data: ScoreBandCourseDatum[]; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...baseChart(theme.typography.fontFamily), type: 'area' },
    colors: [palette.accent],
    stroke: { curve: 'smooth', width: 2 },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.28, opacityTo: 0.02, stops: [0, 95, 100] } },
    markers: { size: 4, strokeWidth: 2, strokeColors: palette.paper, hover: { size: 6 } },
    dataLabels: { enabled: false },
    legend: { show: false },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { top: 8, left: 8, right: 16 } },
    xaxis: {
      categories: data.map((item) => item.label),
      title: { text: 'ช่วงคะแนน (%)', style: { color: palette.text, fontSize: '11px', fontWeight: 500 } },
      labels: { style: { colors: palette.text, fontSize: '11px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      crosshairs: { show: true, stroke: { color: palette.grid, width: 1, dashArray: 0 } },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      title: { text: 'จำนวนผลลัพธ์', style: { color: palette.text, fontSize: '11px', fontWeight: 500 } },
      labels: { formatter: (value) => String(Math.round(value)), style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: {
      theme: palette.mode,
      custom: ({ dataPointIndex }) => {
        const band = data[dataPointIndex];
        const courses = band.courses.length
          ? band.courses.map((course) => `<div style="display:flex;justify-content:space-between;gap:16px"><span>${escapeHtml(course.label)}</span><b>${course.count}</b></div>`).join('')
          : '<div style="opacity:.7">ไม่มีผลในช่วงนี้</div>';
        return `<div style="padding:10px 12px;min-width:180px"><b>${escapeHtml(band.label)} คะแนน, ${band.count} รายการ</b><div style="margin-top:6px;display:grid;gap:2px">${courses}</div></div>`;
      },
    },
    theme: { mode: palette.mode },
  }), [data, palette, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="area" options={options} series={[{ name: 'ผลลัพธ์', data: data.map((item) => item.count) }]} height={height} width="100%" />
    </Box>
  );
}

export interface AssignmentScoreDatum {
  title: string;
  course: string;
  /** Short date shown in the tooltip. */
  date: string;
  score: number;
  /** Pass mark (%) of this assignment; null/absent = no pass mark. */
  threshold?: number | null;
}

/**
 * Score of each assignment — one bar per assignment (newest first) on a fixed
 * 0–100 scale, value at the bar end. Pass marks: one dashed line when every
 * bar shares the same mark, otherwise a tick on each bar at its own mark.
 * `average` (optional) draws the person's own average instead.
 */
export function AssignmentScoreChart({ data, average = null, height }: { data: AssignmentScoreDatum[]; average?: number | null; height?: number }) {
  const theme = useTheme();
  const palette = useChartPalette();
  // tighter rows once there are many assignments so the card stays a sensible height
  const chartHeight = height ?? Math.max(220, data.length * (data.length > 8 ? 34 : 44) + 80);
  const marks = Array.from(new Set(data.flatMap((item) => (item.threshold == null ? [] : [item.threshold]))));
  const sharedMark = marks.length === 1 && data.every((item) => item.threshold === marks[0]) ? marks[0] : null;
  const perBarMarks = sharedMark == null && marks.length > 0;
  const markColor = palette.mode === 'dark' ? '#FBBF24' : '#B45309';

  const options = React.useMemo<ApexOptions>(() => {
    const line = (x: number, text: string, color: string) => ({
      x,
      borderColor: color,
      strokeDashArray: 4,
      label: { text, orientation: 'horizontal', borderColor: 'transparent', style: { color, background: palette.paper, fontSize: '11px', fontWeight: 600 } },
    });
    return {
      chart: { ...baseChart(theme.typography.fontFamily), type: 'bar' },
      colors: [palette.accent],
      plotOptions: { bar: { horizontal: true, borderRadius: 4, borderRadiusApplication: 'end', barHeight: data.length <= 3 ? '40%' : '58%', dataLabels: { position: 'top' } } },
      stroke: { show: true, width: 2, colors: ['transparent'] },
      dataLabels: {
        enabled: true,
        offsetX: 30,
        formatter: (value) => `${Number(value).toFixed(1)}%`,
        style: { colors: [palette.label], fontSize: '12px', fontWeight: 600 },
      },
      annotations: {
        xaxis: [
          ...(sharedMark != null ? [line(sharedMark, `เกณฑ์ผ่าน ${sharedMark}%`, markColor)] : []),
          ...(average != null ? [line(average, `เฉลี่ยของฉัน ${average.toFixed(1)}%`, palette.text)] : []),
        ],
      },
      legend: perBarMarks
        ? { show: true, position: 'top', horizontalAlign: 'center', showForSingleSeries: true, labels: { colors: palette.text }, customLegendItems: ['คะแนน', 'เกณฑ์ผ่านของงาน'], markers: { fillColors: [palette.accent, markColor] } }
        : { show: false },
      grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { top: 12, left: 8, right: 36 } },
      xaxis: {
        title: axisTitle('คะแนน (%)', palette.text),
        categories: data.map((item) => item.title),
        min: 0,
        max: 100,
        tickAmount: 4,
        labels: { formatter: (value) => `${Math.round(Number(value))}`, style: { colors: palette.text, fontSize: '10px' } },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: { title: axisTitle('งานประเมิน', palette.text), labels: { maxWidth: 180, style: { colors: palette.label, fontSize: '12px' } } },
      tooltip: {
        theme: palette.mode,
        custom: ({ dataPointIndex }) => {
          const item = data[dataPointIndex];
          const mark = item.threshold == null ? '' : `<br/>เกณฑ์ผ่าน ${item.threshold}%, <b>${item.score >= item.threshold ? 'ผ่าน' : 'ยังไม่ถึงเกณฑ์'}</b>`;
          return `<div style="padding:10px 12px;max-width:280px;white-space:normal"><b>${escapeHtml(item.title)}</b><br/>${escapeHtml(item.course)} ${escapeHtml(item.date)}<br/>คะแนน <b>${item.score.toFixed(1)}%</b>${mark}</div>`;
        },
      },
      theme: { mode: palette.mode },
    };
  }, [average, data, markColor, palette, perBarMarks, sharedMark, theme.typography.fontFamily]);

  // per-bar pass marks ride on the bars as goal ticks
  const series = [{
    name: 'คะแนน',
    data: data.map((item) => ({
      x: item.title,
      y: Number(item.score.toFixed(1)),
      ...(perBarMarks && item.threshold != null ? { goals: [{ name: 'เกณฑ์ผ่าน', value: item.threshold, strokeWidth: 3, strokeHeight: 16, strokeColor: markColor }] } : {}),
    })),
  }];

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart type="bar" options={options} series={series} height={chartHeight} width="100%" />
    </Box>
  );
}
