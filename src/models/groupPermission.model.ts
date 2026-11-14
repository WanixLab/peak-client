/**
 * Group-permission contracts — the request/response shapes of
 * `/group-permission/*`. Consumed by `services/groupPermissionService` and
 * `redux/slices/groupPermissionSlice`.
 *
 * A group bundles three things, each of which the API accepts inline on
 * create/update:
 *  - `user_ids`  — who belongs to the group,
 *  - `menus`     — which menus it reaches, and which actions on each,
 *  - `scopes`    — the faculty+department pairs its members may see.
 */

import type { RefDto } from './api.model';

/** One menu function (`menu_actions`) — e.g. view / create / edit / delete. */
export interface MenuActionDto {
  id: string;
  action_code: string;
  description: string | null;
}

/**
 * A menu in the permission tree. Used by both `GET /group-permission/:id`
 * (actions the group holds) and `GET /group-permission/available-menus`
 * (the full catalog — every action, `granted` always true).
 */
export interface GroupMenuNodeDto {
  id: string;
  parent_id: string | null;
  name: string;
  path: string | null;
  icon: string | null;
  sort_order: number | null;
  /**
   * Granted directly? `false` marks an ancestor pulled in only to keep the
   * tree connected — it is not a permission of its own.
   */
  granted: boolean;
  actions: MenuActionDto[];
  children: GroupMenuNodeDto[];
}

/** One member of a group. */
export interface GroupMemberDto {
  id: string;
  username: string;
  name: string;
  email: string;
  profile_url: string | null;
  joined_at: string | null;
}

/** One data scope — a faculty + department pair the group may reach. */
export interface GroupScopeDto {
  id: string;
  faculty: RefDto;
  department: RefDto;
}

/** Counters shown on the list row / card header. */
export interface GroupPermissionSummaryDto {
  total_users: number;
  total_menus: number;
  total_actions: number;
  total_scopes: number;
}

/** A group permission in full — the payload of list, get, create and update. */
export interface GroupPermissionDto {
  id: string;
  name: string;
  description: string | null;
  /** กลุ่มระบบ แก้ได้เฉพาะ SYSTEM_MANAGER และลบไม่ได้ */
  is_system: boolean;
  /** เห็นข้อมูลทุกภาควิชา (ตั้งได้เฉพาะ SYSTEM_MANAGER) */
  is_full_access?: boolean;
  /**
   * ผู้เรียกแก้กลุ่มนี้ได้ไหม (ไม่นับสิทธิ์เมนู) false เมื่อเป็นกลุ่มระบบ
   * หรือกลุ่มที่ตัวเองอยู่ (กันยกระดับสิทธิ์ตัวเอง)
   */
  can_manage?: boolean;
  is_active: boolean;
  status: RefDto;
  summary: GroupPermissionSummaryDto;
  users: GroupMemberDto[];
  menus: GroupMenuNodeDto[];
  scopes: GroupScopeDto[];
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** One row of GET /group-permission — display fields plus server-counted totals only. */
export type GroupPermissionListItemDto = Omit<GroupPermissionDto, 'users' | 'menus' | 'scopes'>;

/** Narrow a full group (e.g. a create/update response) to its list-row shape. */
export function toGroupPermissionListItem(group: GroupPermissionDto): GroupPermissionListItemDto {
  const { id, name, description, is_system, is_full_access, can_manage, is_active, status, summary } = group;
  const { created_by, created_at, updated_by, updated_at } = group;
  return { id, name, description, is_system, is_full_access, can_manage, is_active, status, summary, created_by, created_at, updated_by, updated_at };
}

/** A group contributing to the current user's effective menu permission. */
export interface UserPermissionGroupDto {
  id: string;
  name: string;
  status: RefDto;
}

/** One node in the current user's effective menu tree. */
export interface UserMenuNodeDto {
  id: string;
  parent_id: string | null;
  name: string;
  path: string | null;
  icon: string | null;
  sort_order: number | null;
  actions: string[];
  children: UserMenuNodeDto[];
}

/** Flat ACL entry returned for future action-level checks (not enforced yet). */
export interface UserPermissionEntryDto {
  menu_id: string;
  name: string;
  path: string | null;
  actions: string[];
}

/** Effective permissions returned by `GET /group-permission/me`. */
export interface UserPermissionDto {
  user_id: string;
  username: string;
  groups: UserPermissionGroupDto[];
  menus: UserMenuNodeDto[];
  permissions: UserPermissionEntryDto[];
  /** รหัสชนิดผู้ใช้ (เช่น SYSTEM_MANAGER) — server เก่าอาจไม่ส่งมา */
  user_type?: string;
  /** SYSTEM_MANAGER — เห็น/ทำได้ทุกอย่าง ไม่ขึ้นกับกลุ่มสิทธิ์ */
  is_system_manager?: boolean;
  /** ขอบเขตข้อมูลวิชาการจาก group_permission_scopes */
  data_scope?: UserDataScopeDto;
}

/** ขอบเขตข้อมูลวิชาการของผู้ใช้ — `all` = ทุกคณะ/สาขา */
export interface UserDataScopeDto {
  all: boolean;
  department_ids: string[];
  faculty_ids: string[];
}

/** One menu + the actions granted on it. */
export interface GroupPermissionMenuItemInput {
  menu_id: string;
  menu_action_ids: string[];
}

/** One scope pair; the department must really belong to the faculty. */
export interface GroupPermissionScopeItemInput {
  faculty_id: string;
  department_id: string;
}

/**
 * `POST /group-permission`. Members, menus and scopes are optional but are
 * inserted in the same transaction as the group when present.
 */
export interface CreateGroupPermissionInput {
  name: string;
  description?: string;
  /** Stable status code resolved to a database ID by the backend. */
  status_code: string;
  is_system?: boolean;
  /** ส่งได้เฉพาะ SYSTEM_MANAGER */
  is_full_access?: boolean;
  is_active?: boolean;
  user_ids?: string[];
  menus?: GroupPermissionMenuItemInput[];
  scopes?: GroupPermissionScopeItemInput[];
}

/**
 * `PUT /group-permission/:id`. Every field is optional: an omitted field is
 * left untouched, while `user_ids` / `menus` / `scopes` that *are* sent
 * replace the group's current set (sync semantics, not append).
 */
export type UpdateGroupPermissionInput = Partial<CreateGroupPermissionInput>;
