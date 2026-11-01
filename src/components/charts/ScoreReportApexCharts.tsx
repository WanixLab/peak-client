'use client';

import * as React from 'react';
import { Box } from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';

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
      categories: data.map((point) => point.label),
      labels: { trim: true, rotate: 0, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(value)}`, style: { colors: palette.text, fontSize: '10px' } },
    },
    tooltip: { theme: palette.mode, y: { formatter: (value) => `${value.toFixed(1)} คะแนน` } },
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
      categories: data.map((item) => item.label),
      labels: { style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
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
      formatter: (value) => `${Number(value).toFixed(1)}`,
      style: { fontSize: '11px', fontWeight: 800 },
    },
    grid: { borderColor: palette.grid, strokeDashArray: 5, padding: { left: 8, right: 18 } },
    xaxis: {
      categories: data.map((item) => item.label),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: { formatter: (value) => `${Math.round(Number(value))}`, style: { colors: palette.text, fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: palette.text, fontSize: '11px', fontWeight: 700 } } },
    tooltip: {
      theme: palette.mode,
      custom: ({ dataPointIndex }) => {
        const item = data[dataPointIndex];
        return `<div style="padding:10px 12px"><b>${item.label}</b><br/>เฉลี่ย ${item.average.toFixed(1)} · ${item.results} ผลลัพธ์</div>`;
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
