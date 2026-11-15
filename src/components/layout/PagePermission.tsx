'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { useMenuPermission } from './MenuPermission';
import { resolvePagePermission, type PagePermissionAccess } from './menuPermissionAccess';

/**
 * ทางเดียวที่หน้าจอใช้ตรวจสิทธิ์ — ทุกหน้าใช้ hook นี้ ไม่อ่าน permission เอง
 *
 * - `canView` / `canCreate` / `canEdit` / `canDelete` ซ่อนหรือปิดปุ่มตาม action ของเมนู
 *   (MANAGE ครอบคลุมทุก action)
 * - ปุ่มรายแถวใช้ `canEditRecord(row.created_by)` / `canDeleteRecord(row.created_by)`
 *   CREATE แก้/ลบได้เฉพาะของตัวเอง, EDIT แก้ทุกแถว (ลบได้เฉพาะของตัวเอง), DELETE ลบทุกแถว
 * - `can('CODE')` สำหรับ action ใหม่ที่ยังไม่มี flag
 * - `canManage` = มีสิทธิ์เขียนอย่างใดอย่างหนึ่ง, `isViewOnly` = ดูได้อย่างเดียว
 * - `scope` = คณะ/สาขาที่เห็นได้ เช่น `scope.filterByDepartment(rows, (r) => r.department.id)`
 * - `isSystemManager` = SYSTEM_MANAGER (ได้ทุก action และ `scope.all` เสมอ)
 * - สิทธิ์รายแถว (เช่นแก้ผู้ใช้ที่อำนาจสูงกว่าไม่ได้) มาจาก `can_manage` ของแต่ละแถวใน API
 *
 * @param menuPath path ของเมนู — ไม่ระบุ = หน้าปัจจุบัน
 */
export function usePagePermission(menuPath?: string): PagePermissionAccess {
  const pathname = usePathname();
  const { permission } = useMenuPermission();
  const path = menuPath ?? pathname;
  // memo ไว้ให้ `can` / `canAssignUserType` คงที่ ใส่ใน deps ของ effect ได้
  return React.useMemo(() => resolvePagePermission(permission, path), [permission, path]);
}

export { MENU_ACTION } from './menuPermissionAccess';
export type { DataScopeAccess, MenuActionCode, PagePermissionAccess } from './menuPermissionAccess';
