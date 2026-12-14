import type { PagedResult } from './api.model';

export interface AuditLogDetailDto {
  id: string;
  field_name: string;
  /** ชื่อช่องภาษาไทย */
  field_label?: string;
  old_value: string | null;
  new_value: string | null;
}

/** ผลลัพธ์ของเหตุการณ์: สำเร็จ / เตือน (ถูกปฏิเสธจากข้อมูลหรือสิทธิ์ของผู้ใช้) / ล้มเหลว (ระบบผิดพลาด) */
export type AuditResult = 'SUCCESS' | 'WARNING' | 'FAILED';

export interface AuditActorUserDto {
  profile_url: string | null;
  email: string | null;
  user_type_code: string | null;
  user_type_name: string | null;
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
  /** สรุปเหตุการณ์เป็นประโยคเดียว */
  summary?: string;
  /** ชื่อของข้อมูลที่ถูกกระทำ ณ ตอนนั้น */
  entity_label?: string | null;
  actor_type: string;
  actor_id: string | null;
  actor_name: string | null;
  source_type: string;
  status: boolean;
  /** server เก่าไม่มี → อนุมานจาก status */
  result?: AuditResult;
  actor_user?: AuditActorUserDto | null;
  created_at: string;
  details?: AuditLogDetailDto[];
}

export interface AuditLogSummary {
  total: number;
  success: number;
  warning?: number;
  failed: number;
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
  sort_field?: string;
  sort_dir?: "asc" | "desc";
  search?: string;
  module_code?: string;
  event_code?: string;
  action_type?: string;
  status?: boolean;
  result?: AuditResult;
  from?: string;
  to?: string;
}
