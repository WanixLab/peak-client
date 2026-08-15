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
