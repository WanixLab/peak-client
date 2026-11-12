'use client';


import * as React from 'react';
import { Box } from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';
import { axisTitle } from './axisTitle';

const sharedChart = (fontFamily?: string): ApexOptions['chart'] => ({
  background: 'transparent',
  fontFamily: fontFamily ?? 'inherit',
  toolbar: { show: false },
  zoom: { enabled: false },
  animations: { enabled: true, speed: 500 },
});

/**
 * ชุดสีกราฟของระบบ แยกตามหน้าที่ของสี:
 * - `series`  สีแยกชุดข้อมูล (ลำดับคงที่: ม่วงหลัก → ฟ้าอมเขียว)
 * - `status`  สีสถานะที่สงวนไว้ (เสร็จ / กำลังทำ / รอ-ใกล้ครบ / เลยกำหนด) ห้ามใช้เป็นสีชุดข้อมูลทั่วไป
 * - `neutral` สีของงานที่ยังไม่มีข้อมูลหรือยังไม่เริ่ม
 * ทุกชุดผ่านการตรวจ CVD/ความต่างสี/คอนทราสต์ แยกกันทั้งโหมดสว่างและโหมดมืด
 */
const CHART_COLORS = {
  light: {
    series: ['#6D28D9', '#0891B2'],
    status: { done: '#10B981', active: '#3B82F6', warning: '#F59E0B', critical: '#EF4444' },
    neutral: '#94A3B8',
  },
  dark: {
    series: ['#A78BFA', '#22D3EE'],
    status: { done: '#34D399', active: '#60A5FA', warning: '#FBBF24', critical: '#F87171' },
    neutral: '#64748B',
  },
} as const;

export function useChartPalette() {
  const { mode, systemMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  return React.useMemo(() => {
    const dark = resolvedMode === 'dark';
    return {
      mode: dark ? 'dark' as const : 'light' as const,
      textPrimary: dark ? '#F1F0F7' : '#1E293B',
      textSecondary: dark ? '#A19CB8' : '#64748B',
      paper: dark ? '#171427' : '#FFFFFF',
      grid: dark ? '#2A2640' : '#E2E8F0',
      ...CHART_COLORS[dark ? 'dark' : 'light'],
    };
  }, [resolvedMode]);
}

export interface WeeklyActivityPoint {
  label: string;
  started: number;
  submitted: number;
}

export function WeeklyActivityChart({
  data,
  height = 310,
}: {
  data: WeeklyActivityPoint[];
  height?: number;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...sharedChart(theme.typography.fontFamily), type: 'area' },
    colors: [...chartPalette.series],
    stroke: { curve: 'smooth', width: 2 },
    fill: { type: 'solid', opacity: [0.1, 0.06] },
    markers: {
      size: 0,
      hover: { size: 6 },
      strokeWidth: 3,
      strokeColors: chartPalette.paper,
    },
    dataLabels: { enabled: false },
    grid: {
      borderColor: chartPalette.grid,
      strokeDashArray: 0,
      padding: { left: 4, right: 12, top: 0, bottom: 0 },
    },
    xaxis: {
      title: axisTitle('ช่วงเวลา', chartPalette.textSecondary),
      categories: data.map((point) => point.label),
      labels: { style: { colors: chartPalette.textSecondary, fontSize: '11px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
      tooltip: { enabled: false },
    },
    yaxis: {
      title: axisTitle('จำนวนงาน', chartPalette.textSecondary),
      min: 0,
      forceNiceScale: true,
      tickAmount: 4,
      labels: {
        formatter: (value) => String(Math.round(value)),
        style: { colors: chartPalette.textSecondary, fontSize: '11px' },
      },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'center',
      fontSize: '12px',
      labels: { colors: chartPalette.textSecondary },
      markers: { size: 6, shape: 'circle' },
      itemMargin: { horizontal: 12 },
    },
    tooltip: {
      theme: chartPalette.mode,
      shared: true,
      intersect: false,
      y: { formatter: (value) => `${value} งาน` },
    },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart
        type="area"
        options={options}
        series={[
          { name: 'ส่งแล้ว', data: data.map((point) => point.submitted) },
          { name: 'เริ่มทำ', data: data.map((point) => point.started) },
        ]}
        height={height}
        width="100%"
      />
    </Box>
  );
}

export interface TaskStatusSegment {
  label: string;
  value: number;
  color: string;
}

export function TaskStatusDonut({
  segments,
  centerValue,
  height = 270,
}: {
  segments: TaskStatusSegment[];
  centerValue: string;
  height?: number;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...sharedChart(theme.typography.fontFamily), type: 'donut' },
    labels: segments.map((segment) => segment.label),
    colors: segments.map((segment) => segment.color),
    stroke: { width: 2, colors: [chartPalette.paper] },
    dataLabels: { enabled: false },
    legend: { show: false },
    plotOptions: {
      pie: {
        expandOnClick: false,
        donut: {
          size: '76%',
          labels: {
            show: true,
            name: {
              show: true,
              offsetY: 24,
              color: chartPalette.textSecondary,
              fontSize: '12px',
            },
            value: {
              show: true,
              offsetY: -8,
              color: chartPalette.textPrimary,
              fontSize: '28px',
              fontWeight: 700,
              formatter: () => centerValue,
            },
            total: {
              show: true,
              showAlways: true,
              label: 'เสร็จสิ้น',
              color: chartPalette.textSecondary,
              fontSize: '12px',
              fontWeight: 500,
              formatter: () => centerValue,
            },
          },
        },
      },
    },
    tooltip: { theme: chartPalette.mode, y: { formatter: (value) => `${value} งาน` } },
    states: {
      hover: { filter: { type: 'lighten', value: 0.04 } },
      active: { filter: { type: 'none' } },
    },
    theme: { mode: chartPalette.mode },
  }), [centerValue, chartPalette, segments, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart
        type="donut"
        options={options}
        series={segments.map((segment) => segment.value)}
        height={height}
        width="100%"
      />
    </Box>
  );
}

export interface CourseProgressDatum {
  label: string;
  value: number;
  color: string;
}

export function CourseProgressChart({
  data,
  height = 320,
}: {
  data: CourseProgressDatum[];
  height?: number;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...sharedChart(theme.typography.fontFamily), type: 'bar' },
    colors: data.map((item) => item.color),
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 4,
        borderRadiusApplication: 'end',
        barHeight: '44%',
        dataLabels: { position: 'top' },
      },
    },
    dataLabels: {
      enabled: true,
      textAnchor: 'start',
      offsetX: 8,
      formatter: (value) => `${Math.round(Number(value))}%`,
      style: { colors: [chartPalette.textPrimary], fontSize: '11px', fontWeight: 600 },
      background: { enabled: false },
    },
    grid: { show: false, padding: { left: 8, right: 28, top: -12, bottom: -12 } },
    xaxis: {
      title: axisTitle('ความคืบหน้า (%)', chartPalette.textSecondary),
      categories: data.map((item) => item.label),
      min: 0,
      max: 100,
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: axisTitle('รายวิชา', chartPalette.textSecondary),
      labels: {
        maxWidth: 90,
        style: { colors: chartPalette.textPrimary, fontSize: '12px', fontWeight: 600 },
      },
    },
    tooltip: { theme: chartPalette.mode, y: { formatter: (value) => `${value}% เสร็จสิ้น` } },
    legend: { show: false },
    states: { active: { filter: { type: 'none' } } },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart
        type="bar"
        options={options}
        series={[{ name: 'ความคืบหน้า', data: data.map((item) => item.value) }]}
        height={height}
        width="100%"
      />
    </Box>
  );
}

export interface EvaluatorWorkloadDatum {
  label: string;
  waiting: number;
  inProgress: number;
}

export function EvaluatorWorkloadChart({
  data,
  height = 320,
}: {
  data: EvaluatorWorkloadDatum[];
  height?: number;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...sharedChart(theme.typography.fontFamily), type: 'bar', stacked: true },
    colors: [chartPalette.status.warning, chartPalette.status.active],
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 4,
        borderRadiusApplication: 'end',
        borderRadiusWhenStacked: 'last',
        barHeight: '52%',
      },
    },
    dataLabels: {
      enabled: true,
      formatter: (value) => Number(value) > 0 ? String(value) : '',
      style: { colors: ['#fff'], fontSize: '11px', fontWeight: 700 },
      dropShadow: { enabled: false },
    },
    stroke: { width: 2, colors: [chartPalette.paper] },
    grid: { show: false, padding: { left: 8, right: 8, top: -10, bottom: -10 } },
    xaxis: {
      title: axisTitle('จำนวนงาน', chartPalette.textSecondary),
      categories: data.map((item) => item.label),
      min: 0,
      labels: { show: false },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: axisTitle('ผู้ประเมิน', chartPalette.textSecondary),
      labels: {
        maxWidth: 150,
        style: { colors: chartPalette.textPrimary, fontSize: '11px', fontWeight: 600 },
      },
    },
    legend: {
      show: true,
      position: 'top',
      horizontalAlign: 'center',
      fontSize: '12px',
      labels: { colors: chartPalette.textSecondary },
      markers: { size: 6, shape: 'circle' },
      itemMargin: { horizontal: 10 },
    },
    tooltip: { theme: chartPalette.mode, y: { formatter: (value) => `${value} งาน` } },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart
        type="bar"
        options={options}
        series={[
          { name: 'ยังไม่เริ่ม', data: data.map((item) => item.waiting) },
          { name: 'กำลังทำ', data: data.map((item) => item.inProgress) },
        ]}
        height={height}
        width="100%"
      />
    </Box>
  );
}

export interface AssignmentTimelineDatum {
  label: string;
  start: number;
  end: number;
  color: string;
}

export function AssignmentTimelineChart({
  data,
  height = 330,
}: {
  data: AssignmentTimelineDatum[];
  height?: number;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...sharedChart(theme.typography.fontFamily), type: 'rangeBar' },
    plotOptions: {
      bar: {
        horizontal: true,
        distributed: true,
        borderRadius: 4,
        borderRadiusApplication: 'around',
        barHeight: '46%',
        rangeBarGroupRows: true,
      },
    },
    colors: data.map((item) => item.color),
    dataLabels: { enabled: false },
    grid: {
      borderColor: chartPalette.grid,
      strokeDashArray: 5,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { left: 4, right: 12, top: -8, bottom: -4 },
    },
    xaxis: {
      title: axisTitle('วันที่', chartPalette.textSecondary),
      type: 'datetime',
      labels: {
        datetimeUTC: false,
        format: 'dd MMM',
        style: { colors: chartPalette.textSecondary, fontSize: '11px' },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: axisTitle('งานประเมิน', chartPalette.textSecondary),
      labels: {
        maxWidth: 210,
        style: { colors: chartPalette.textPrimary, fontSize: '11px', fontWeight: 600 },
      },
    },
    legend: { show: false },
    tooltip: {
      theme: chartPalette.mode,
      x: { format: 'dd MMM yyyy' },
    },
    states: { active: { filter: { type: 'none' } } },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%' }}>
      <ApexChart
        type="rangeBar"
        options={options}
        series={[{
          name: 'ช่วงประเมิน',
          data: data.map((item) => ({
            x: item.label,
            y: [item.start, item.end],
            fillColor: item.color,
          })),
        }]}
        height={height}
        width="100%"
      />
    </Box>
  );
}
