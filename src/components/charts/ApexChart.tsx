'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import type { Props } from 'react-apexcharts';
import { useFontScale } from '@/hooks/useFontScale';

/**
 * `react-apexcharts` touches `window` at module load, so it can't be
 * server-rendered. Loading it through `next/dynamic` with `ssr: false` keeps the
 * import client-only; every chart component in this folder renders through this
 * shared wrapper. A fixed-height placeholder avoids layout shift before mount.
 */
const BaseChart = dynamic(() => import('react-apexcharts'), {
  ssr: false,
}) as React.ComponentType<Props>;

/** Copy of the options with every px `fontSize` multiplied. */
function scaleOptions<T>(value: T, scale: number): T {
  if (Array.isArray(value)) return value.map((item) => scaleOptions(item, scale)) as T;
  if (!value || Object.getPrototypeOf(value) !== Object.prototype) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      key === 'fontSize' && typeof item === 'string' && item.endsWith('px')
        ? `${parseFloat(item) * scale}px`
        : scaleOptions(item, scale),
    ]),
  ) as T;
}

/** ApexCharts measures text in JS, so the app font scale goes in through its options, not CSS. */
export default function ApexChart({ options, ...props }: Props) {
  const scale = useFontScale();
  const scaled = React.useMemo(
    () => (scale === 1 ? options : scaleOptions(options, scale)),
    [options, scale],
  );
  return <BaseChart {...props} options={scaled} />;
}

export type { Props as ApexChartProps };
