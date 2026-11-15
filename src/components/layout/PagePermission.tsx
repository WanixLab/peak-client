'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { useMenuPermission } from './MenuPermission';
import { resolvePagePermission, type PagePermissionAccess } from './menuPermissionAccess';

/**
 * ทางเดียวที่หน้าจอใช้ตรวจสิทธิ์ — ทุกหน้าใช้ hook นี้ ไม่อ่าน permission เอง
 *
 * - `canView` = ดูได้, `canManage` = จัดการได้ทั้งหมด (เพิ่ม แก้ไข ลบ), `isViewOnly` = ดูได้อย่างเดียว
 * - `scope` = คณะ/สาขาที่เห็นได้ เช่น `scope.filterByDepartment(rows, (r) => r.department.id)`
 * - `isSystemManager` = SYSTEM_MANAGER (ได้ทุก action และ `scope.all` เสมอ)
 * - สิทธิ์รายแถว (เช่นแก้บัญชี SYSTEM_MANAGER ไม่ได้) มาจาก `can_manage` ของแต่ละแถวใน API
 *
 * @param menuPath path ของเมนู — ไม่ระบุ = หน้าปัจจุบัน
 */
export function usePagePermission(menuPath?: string): PagePermissionAccess {
  const pathname = usePathname();
  const { permission } = useMenuPermission();
  const path = menuPath ?? pathname;
  // memo ไว้ให้ `canAssignUserType` คงที่ ใส่ใน deps ของ effect ได้
  return React.useMemo(() => resolvePagePermission(permission, path), [permission, path]);
}

export { MENU_ACTION } from './menuPermissionAccess';
export type { DataScopeAccess, PagePermissionAccess } from './menuPermissionAccess';
