import { apiClient } from './apiClient';
import type { ApiEnvelope, ScoreReportDto } from '@/models';

/** Score-report service — `/view-score/*` and `/dashboard/report`. */

export type ScoreReportScope = 'mine' | 'all' | 'dashboard';

const PATHS: Record<ScoreReportScope, string> = {
  mine: '/view-score/my',
  all: '/view-score/all',
  dashboard: '/dashboard/report',
};

const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/**
 * The server stores Thai wall-clock time and serialises it with a trailing `Z`.
 * Strip it everywhere so pages can use `new Date(value)` directly (same rule as
 * `serverDate` in the assignment pages).
 */
export function toLocalTimestamps<T>(value: T): T {
  if (typeof value === 'string') return (ISO_UTC.test(value) ? value.slice(0, -1) : value) as T;
  if (Array.isArray(value)) return value.map(toLocalTimestamps) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toLocalTimestamps(item)])) as T;
  }
  return value;
}

/**
 * GET the score report for a page:
 * - `mine` — the signed-in user and their groups (score/my-scores)
 * - `all` — every target in the user's scope (score/view-scores, score/export)
 * - `dashboard` — same data as `all`, checked against the dashboard menu
 */
export async function getReport(scope: ScoreReportScope): Promise<ScoreReportDto> {
  const res = await apiClient.get<ApiEnvelope<ScoreReportDto>>(PATHS[scope]);
  return toLocalTimestamps(res.data);
}
