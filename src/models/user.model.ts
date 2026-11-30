/** User contracts for the `/user` CRUD module. */

import type { RefDto } from './api.model';

/** user_types.kind — USER = ประเภทผู้ใช้หลัก, GROUP_ROLE = บทบาทในกลุ่ม, SYSTEM = บัญชีจัดการระบบ */
export type UserTypeKind = 'USER' | 'GROUP_ROLE' | 'SYSTEM';

export interface UserTypeRefDto extends RefDto {
  kind: UserTypeKind;
}

export interface SystemUserDto {
  id: string;
  username: string;
  name: string;
  email: string;
  profile_url: string | null;
  /** Account status (`ACTIVE` / `INACTIVE`). */
  status: RefDto;
  /** นักศึกษา / อาจารย์ / เจ้าหน้าที่ … — the "add by type" tab groups on this. */
  user_type: UserTypeRefDto;
  /** ผู้เรียกจัดการบัญชีนี้ได้ไหมตามลำดับอำนาจ SYSTEM_MANAGER > ADMIN > อื่นๆ (ไม่นับสิทธิ์เมนู) */
  can_manage?: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
  last_login_at: string | null;
  password_changed_at: string | null;
  must_change_password: boolean;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

export interface CreateSystemUserInput {
  username: string;
  name: string;
  email: string;
  password: string;
  status_code: string;
  user_type_id: string;
  profile_url?: string;
  must_change_password?: boolean;
}

export interface UpdateSystemUserInput {
  username?: string;
  name?: string;
  email?: string;
  profile_url?: string;
  status_code?: string;
  user_type_id?: string;
  must_change_password?: boolean;
}

export interface AccountLockResult {
  userId: string;
  lockedUntil: string | null;
}

export interface ResetPasswordResult {
  temporary_password: string;
}
