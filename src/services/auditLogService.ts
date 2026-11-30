import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  AuditCatalogDto,
  AuditLogDto,
  AuditLogListResult,
  AuditLogQuery,
} from '@/models';

export async function list(query: AuditLogQuery = {}): Promise<AuditLogListResult> {
  const response = await apiClient.get<ApiEnvelope<AuditLogListResult>>('/audit-log', {
    query: { ...query },
  });
  return response.data;
}

export async function get(id: string): Promise<AuditLogDto> {
  const response = await apiClient.get<ApiEnvelope<AuditLogDto>>(`/audit-log/${id}`);
  return response.data;
}

export async function catalog(): Promise<AuditCatalogDto> {
  const response = await apiClient.get<ApiEnvelope<AuditCatalogDto>>('/audit-log/events');
  return response.data;
}

export type LogPurgeTarget = 'audit' | 'auth' | 'all';

export interface LogPurgeRange {
  from?: string;
  to?: string;
  target?: LogPurgeTarget;
}

export interface LogPurgeSummary {
  audit: number;
  auth: number;
  oldest_audit_at: string | null;
}

/** จำนวน log ในช่วงเวลา (ADMIN เท่านั้น) */
export async function purgeSummary(range: LogPurgeRange): Promise<LogPurgeSummary> {
  const response = await apiClient.get<ApiEnvelope<LogPurgeSummary>>('/audit-log/purge/summary', {
    query: { from: range.from, to: range.to },
  });
  return response.data;
}

/** ลบ log ในช่วงเวลา (ADMIN เท่านั้น) */
export async function purge(range: LogPurgeRange): Promise<{ audit: number; auth: number }> {
  const response = await apiClient.delete<ApiEnvelope<{ audit: number; auth: number }>>('/audit-log/purge', {
    query: { from: range.from, to: range.to, target: range.target },
  });
  return response.data;
}
