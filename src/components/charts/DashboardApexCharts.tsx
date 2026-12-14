'use client';


import * as React from 'react';
import { Box } from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import type { ApexOptions } from 'apexcharts';
import ApexChart from './ApexChart';
import { axisTitle } from './axisTitle';
import { statusTones } from '@/config';
import ChartLegend from './ChartLegend';

const sharedChart = (fontFamily?: string): ApexOptions['chart'] => ({
  background: 'transparent',
  fontFamily: fontFamily ?? 'inherit',
  toolbar: { show: false },
  zoom: { enabled: false },
  animations: { enabled: true, speed: 500 },
});

/**
 * ชุดสีกราฟ: สีสถานะดึงจาก `STATUS_TONES` (src/config/theme/statuses.ts) ที่เดียวกับ chip
 * - `series` สีแยกชุดข้อมูลที่ไม่ใช่สถานะ (ม่วงหลัก, ฟ้าอมเขียว)
 * - `status` done / active / scheduled / warning / critical / closed
 * - `neutral` ยังไม่เริ่ม / ยังไม่มีข้อมูล
 */
const SERIES_COLORS = {
  light: ['#6D28D9', '#0891B2'],
  dark: ['#A78BFA', '#22D3EE'],
} as const;

export function useChartPalette() {
  const { mode, systemMode } = useColorScheme();
  const resolvedMode = mode === 'system' ? systemMode : mode;
  return React.useMemo(() => {
    const dark = resolvedMode === 'dark';
    const tones = statusTones(dark ? 'dark' : 'light');
    return {
      mode: dark ? 'dark' as const : 'light' as const,
      textPrimary: dark ? '#F1F0F7' : '#1E293B',
      textSecondary: dark ? '#A19CB8' : '#64748B',
      paper: dark ? '#171427' : '#FFFFFF',
      grid: dark ? '#3D3858' : '#D5DCE6',
      series: SERIES_COLORS[dark ? 'dark' : 'light'],
      status: { done: tones.success, active: tones.active, scheduled: tones.scheduled, warning: tones.warning, critical: tones.danger, closed: tones.closed },
      neutral: tones.pending,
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
    // ส่งแล้ว = เขียว (เสร็จ), เริ่มทำ = ฟ้า (กำลังทำ) ให้สองเส้นต่างกันชัด
    colors: [chartPalette.status.done, chartPalette.status.active],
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
    legend: { show: false },
    tooltip: {
      theme: chartPalette.mode,
      shared: true,
      intersect: false,
      y: { formatter: (value) => `${value} งาน` },
    },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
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
      <ChartLegend items={[
        { label: 'ส่งแล้ว', color: chartPalette.status.done },
        { label: 'เริ่มทำ', color: chartPalette.status.active },
      ]} />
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
    <Box sx={{ width: '100%', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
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
  /** ชื่อวิชาเต็ม แสดงใน tooltip */
  name: string;
  completed: number;
  total: number;
  value: number;
  color: string;
}

/** `data` = เฉพาะหน้าปัจจุบันจาก API, `footer` = แถบเปลี่ยนหน้า */
export function CourseProgressChart({
  data,
  height,
  footer,
}: {
  data: CourseProgressDatum[];
  height?: number;
  footer?: React.ReactNode;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();
  const chartHeight = height ?? Math.max(data.length, 3) * 44 + 100;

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
    grid: {
      borderColor: chartPalette.grid,
      strokeDashArray: 5,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { left: 8, right: 28, top: -8, bottom: 0 },
    },
    xaxis: {
      title: axisTitle('ความคืบหน้า (%)', chartPalette.textSecondary),
      categories: data.map((item) => item.label),
      min: 0,
      max: 100,
      tickAmount: 4,
      labels: {
        formatter: (value) => `${Math.round(Number(value))}%`,
        style: { colors: chartPalette.textSecondary, fontSize: '11px' },
      },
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
    tooltip: {
      theme: chartPalette.mode,
      custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
        const item = data[dataPointIndex];
        if (!item) return '';
        return `<div style="padding:8px 10px;font-size:calc(12px * var(--app-font-scale, 1));max-width:280px">`
          + `<div style="font-weight:600;margin-bottom:4px;white-space:normal">${escapeHtml(`${item.label} ${item.name}`)}</div>`
          + `<div>เสร็จสิ้น ${item.value}% (${item.completed}/${item.total} งาน)</div></div>`;
      },
    },
    legend: { show: false },
    states: { active: { filter: { type: 'none' } } },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily]);

  return (
    <Box sx={{ width: '100%', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
      <ApexChart
        type="bar"
        options={options}
        series={[{ name: 'ความคืบหน้า', data: data.map((item) => item.value) }]}
        height={chartHeight}
        width="100%"
      />
      <ChartLegend items={[
        { label: 'ตั้งแต่ 50% ขึ้นไป', color: chartPalette.status.done },
        { label: 'ต่ำกว่า 50%', color: chartPalette.status.warning },
        { label: 'ยังไม่มีงานเสร็จ', color: chartPalette.neutral },
      ]} />
      {footer}
    </Box>
  );
}

export interface EvaluatorWorkloadDatum {
  label: string;
  waiting: number;
  inProgress: number;
  completed: number;
}

/** `max` = จำนวนงานรวมสูงสุดต่อคนของทุกหน้า (จาก API) ให้สเกลแกน X เท่ากันทุกหน้า */
export function EvaluatorWorkloadChart({
  data,
  max,
  height,
  footer,
}: {
  data: EvaluatorWorkloadDatum[];
  max: number;
  height?: number;
  footer?: React.ReactNode;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();
  const chartHeight = height ?? Math.max(data.length, 3) * 48 + 100;
  // แกน X ใช้ค่าสูงสุดของทุกหน้า เพื่อเทียบความยาวแท่งข้ามหน้าได้
  const xMax = Math.max(4, Math.ceil(max / 4 + 0.25) * 4);

  const options = React.useMemo<ApexOptions>(() => ({
    chart: { ...sharedChart(theme.typography.fontFamily), type: 'bar', stacked: true },
    // งานค้างอยู่ชิดแกนซ้ายเพื่อให้เทียบกันได้ งานที่เสร็จต่อท้าย
    colors: [chartPalette.neutral, chartPalette.status.active, chartPalette.status.done],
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
    grid: {
      borderColor: chartPalette.grid,
      strokeDashArray: 5,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { left: 8, right: 16, top: -8, bottom: 0 },
    },
    xaxis: {
      title: axisTitle('จำนวนงาน', chartPalette.textSecondary),
      // บรรทัดสองใต้ชื่อ: งานที่เสร็จจากทั้งหมด
      categories: data.map((item) => [item.label, `เสร็จ ${item.completed}/${item.waiting + item.inProgress + item.completed}`]),
      min: 0,
      max: xMax,
      tickAmount: 4,
      labels: {
        formatter: (value) => String(Math.round(Number(value))),
        style: { colors: chartPalette.textSecondary, fontSize: '11px' },
      },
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
    legend: { show: false },
    tooltip: {
      theme: chartPalette.mode,
      custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
        const item = data[dataPointIndex];
        if (!item) return '';
        return `<div style="padding:8px 10px;font-size:calc(12px * var(--app-font-scale, 1));max-width:280px">`
          + `<div style="font-weight:600;margin-bottom:4px;white-space:normal">${escapeHtml(item.label)}</div>`
          + `<div>ยังไม่เริ่ม ${item.waiting} งาน</div>`
          + `<div>กำลังประเมิน ${item.inProgress} งาน</div>`
          + `<div>เสร็จแล้ว ${item.completed} งาน</div></div>`;
      },
    },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, data, theme.typography.fontFamily, xMax]);

  return (
    <Box sx={{ width: '100%', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
      <ApexChart
        type="bar"
        options={options}
        series={[
          { name: 'ยังไม่เริ่ม', data: data.map((item) => item.waiting) },
          { name: 'กำลังประเมิน', data: data.map((item) => item.inProgress) },
          { name: 'เสร็จแล้ว', data: data.map((item) => item.completed) },
        ]}
        height={chartHeight}
        width="100%"
      />
      <ChartLegend items={[
        { label: 'ยังไม่เริ่ม', color: chartPalette.neutral },
        { label: 'กำลังประเมิน', color: chartPalette.status.active },
        { label: 'เสร็จแล้ว', color: chartPalette.status.done },
      ]} />
      {footer}
    </Box>
  );
}

export interface AssignmentTimelineDatum {
  label: string;
  start: number;
  end: number;
  color: string;
}

const thaiDayMonth = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short' });
const thaiMonthYear = new Intl.DateTimeFormat('th-TH', { month: 'short', year: '2-digit' });
const thaiFullDate = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
/** Text for the custom tooltips, which ApexCharts inserts as raw HTML. */
export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const TIMELINE_ROW = 34;

/** `data` = งานในหน้าปัจจุบัน; `rangeStart`/`rangeEnd` = ช่วงวันที่ของทุกหน้า (จาก API) ให้แกน X เดียวกันทุกหน้า */
export function AssignmentTimelineChart({
  data: visible,
  now,
  rangeStart,
  rangeEnd,
  legend,
  footer,
}: {
  data: AssignmentTimelineDatum[];
  now?: number;
  rangeStart?: number;
  rangeEnd?: number;
  /** วางใต้กราฟ เหนือตัวเปลี่ยนหน้า */
  legend?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const theme = useTheme();
  const chartPalette = useChartPalette();
  const height = Math.max(visible.length, 3) * TIMELINE_ROW + 90;

  const range = React.useMemo(() => {
    const starts = [...visible.map((item) => item.start), ...(rangeStart ? [rangeStart] : [])];
    const ends = [...visible.map((item) => item.end), ...(rangeEnd ? [rangeEnd] : [])];
    if (now) { starts.push(now); ends.push(now); }
    const min = Math.min(...starts);
    const max = Math.max(...ends);
    const pad = Math.max((max - min) * 0.03, 86_400_000);
    return { min: min - pad, max: max + pad, long: max - min > 120 * 86_400_000 };
  }, [visible, now, rangeStart, rangeEnd]);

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
    colors: visible.map((item) => item.color),
    dataLabels: { enabled: false },
    grid: {
      borderColor: chartPalette.grid,
      strokeDashArray: 5,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
      padding: { left: 4, right: 16, top: -8, bottom: -4 },
    },
    annotations: now ? {
      xaxis: [{
        x: now,
        borderColor: chartPalette.status.critical,
        strokeDashArray: 4,
        label: {
          text: 'วันนี้',
          orientation: 'horizontal',
          borderColor: chartPalette.status.critical,
          style: { background: chartPalette.status.critical, color: '#fff', fontSize: '10px', fontWeight: 600 },
        },
      }],
    } : undefined,
    xaxis: {
      title: axisTitle('วันที่', chartPalette.textSecondary),
      type: 'datetime',
      min: range.min,
      max: range.max,
      tickAmount: 6,
      labels: {
        datetimeUTC: false,
        formatter: (value) => (range.long ? thaiMonthYear : thaiDayMonth).format(new Date(Number(value))),
        style: { colors: chartPalette.textSecondary, fontSize: '11px' },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      title: axisTitle('งานประเมิน', chartPalette.textSecondary),
      labels: {
        maxWidth: 220,
        style: { colors: chartPalette.textPrimary, fontSize: '12px', fontWeight: 600 },
      },
    },
    legend: { show: false },
    tooltip: {
      theme: chartPalette.mode,
      custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
        const item = visible[dataPointIndex];
        if (!item) return '';
        return `<div style="padding:8px 10px;font-size:calc(12px * var(--app-font-scale, 1));max-width:280px">`
          + `<div style="font-weight:600;margin-bottom:4px;white-space:normal">${escapeHtml(item.label)}</div>`
          + `<div>${thaiFullDate.format(new Date(item.start))} ถึง ${thaiFullDate.format(new Date(item.end))}</div></div>`;
      },
    },
    states: { active: { filter: { type: 'none' } } },
    theme: { mode: chartPalette.mode },
  }), [chartPalette, now, range, theme.typography.fontFamily, visible]);

  return (
    <Box sx={{ width: '100%', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
      <ApexChart
        key={visible.map((item) => item.label).join('|')}
        type="rangeBar"
        options={options}
        series={[{
          name: 'ช่วงประเมิน',
          data: visible.map((item) => ({
            x: item.label,
            y: [item.start, item.end],
            fillColor: item.color,
          })),
        }]}
        height={height}
        width="100%"
      />
      {legend}
      {footer}
    </Box>
  );
}
