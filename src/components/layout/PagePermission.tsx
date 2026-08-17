'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useMenuPermission } from './MenuPermission';
import {
  resolvePagePermission,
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

/** Hook alternative for pages that need the booleans in several places. */
export function usePagePermission(menuPath?: string): PagePermissionAccess {
  const pathname = usePathname();
  const { permission } = useMenuPermission();
  return resolvePagePermission(permission, menuPath ?? pathname);
}

export type { PagePermissionAccess } from './menuPermissionAccess';
