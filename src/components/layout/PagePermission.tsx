'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useMenuPermission } from './MenuPermission';
import {
  resolveDataScope,
  resolvePagePermission,
  type DataScopeAccess,
  type PagePermissionAccess,
} from './menuPermissionAccess';

export interface PagePermissionProps {
  /** Menu path from the permission API. Defaults to the current pathname. */
  menuPath?: string;
  children: (permission: PagePermissionAccess) => ReactNode;
}

/**
 * Render-prop component for page-level action permissions.
 *
 * @example
 * <PagePermission menuPath="/permission-management/user">
 *   {({ canManage, isViewOnly }) => canManage ? <AddButton /> : null}
 * </PagePermission>
 */
export default function PagePermission({ menuPath, children }: PagePermissionProps) {
  const pathname = usePathname();
  const { permission } = useMenuPermission();
  return <>{children(resolvePagePermission(permission, menuPath ?? pathname))}</>;
}

/**
 * Hook alternative for pages that need the booleans in several places.
 *
 * `scope` = คณะ/สาขาที่กลุ่มสิทธิ์ให้เห็น ใช้กรองข้อมูลวิชาการ เช่น
 * `scope.filterByDepartment(rows, (row) => row.department.id)`
 * SYSTEM_MANAGER ได้ `canManage` และ `scope.all` เสมอ
 */
export function usePagePermission(menuPath?: string): PagePermissionAccess {
  const pathname = usePathname();
  const { permission } = useMenuPermission();
  return resolvePagePermission(permission, menuPath ?? pathname);
}

/** ขอบเขตข้อมูลวิชาการอย่างเดียว — ใช้ในคอมโพเนนต์ที่ไม่ได้ผูกกับเมนูใด */
export function useDataScope(): DataScopeAccess {
  const { permission } = useMenuPermission();
  return resolveDataScope(permission);
}

export type { DataScopeAccess, PagePermissionAccess } from './menuPermissionAccess';
