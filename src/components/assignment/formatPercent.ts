/** A percentage always includes its unit; missing values remain a dash. */
export function formatPercent(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '-' : `${value.toLocaleString('th-TH', { maximumFractionDigits: 2 })}%`;
}
