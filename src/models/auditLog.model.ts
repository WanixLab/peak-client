import type { PagedResult } from './api.model';

export interface AuditLogDetailDto {
  id: string;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
}

export interface AuditLogDto {
  id: string;
  event_code: string;
  event_name: string;
  module_code: string;
  module_name: string | null;
  entity_type: string | null;
  entity_id: string | null;
  action_type: string;
  description: string | null;
  actor_type: string;
  actor_id: string | null;
  actor_name: string | null;
  source_type: string;
  status: boolean;
  created_at: string;
  details?: AuditLogDetailDto[];
}

export interface AuditLogSummary {
  total: number;
  success: number;
  failed: number;
  module_count: number;
}

export interface AuditLogListResult extends PagedResult<AuditLogDto> {
  summary: AuditLogSummary;
}

export interface AuditEventDto {
  eventCode: string;
  eventName: string;
  moduleCode: string;
  moduleName: string;
  actionType: string;
  entityType: string;
}

export interface AuditCatalogDto {
  modules: Record<string, string>;
  events: AuditEventDto[];
}

export interface AuditLogQuery {
  page?: number;
  page_size?: number;
  search?: string;
  module_code?: string;
  event_code?: string;
  action_type?: string;
  status?: boolean;
  from?: string;
  to?: string;
}
