import type {
  UserMenuNodeDto,
  UserPermissionDto,
  UserPermissionEntryDto,
} from '@/models';

const VIEW_ACTION = 'VIEW';
const MANAGE_ACTION = 'MANAGE';
const OPERATION_ROUTES = new Set(['add', 'edit', 'import']);
/**
 * Read-only sub-routes of a menu page (`.../view/{id}`). The keyword — not the
 * id — marks the route, because record ids are not always UUIDs.
 */
const DETAIL_ROUTES = new Set(['view']);
const UUID_ROUTE_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RENAMED_ROUTE_PREFIXES = new Map([
  ['/user-management', '/permission-management'],
  ['/activity-logs/notification-settings', '/settings/notification-settings'],
  ['/system/notification-settings', '/settings/notification-settings'],
  ['/system', '/activity-logs'],
  // The builder has no menu of its own: add / edit are operations of the forms menu.
  ['/form-management/builder', '/form-management/forms'],
]);

export interface PagePermissionAccess {
  menuId: string | null;
  name: string | null;
  menuPath: string | null;
  actions: string[];
  canView: boolean;
  canManage: boolean;
  isViewOnly: boolean;
  /** Whether the requested URL itself is allowed, including add/edit routes. */
  canAccess: boolean;
}

export function normalizeMenuPath(path: string | null | undefined): string | null {
  const pathname = path?.trim().split(/[?#]/, 1)[0];
  if (!pathname?.startsWith('/')) return null;
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  for (const [previousPrefix, currentPrefix] of RENAMED_ROUTE_PREFIXES) {
    if (normalized === previousPrefix || normalized.startsWith(`${previousPrefix}/`)) {
      return `${currentPrefix}${normalized.slice(previousPrefix.length)}`;
    }
  }

  return normalized;
}

function normalizedActions(entry: UserPermissionEntryDto): string[] {
  return [...new Set(entry.actions.map((action) => action.trim().toUpperCase()).filter(Boolean))];
}

function findPermissionEntry(
  permission: UserPermissionDto,
  requestedPath: string,
): { entry: UserPermissionEntryDto; menuPath: string; isOperationRoute: boolean } | null {
  const matches = permission.permissions.flatMap((entry) => {
    const menuPath = normalizeMenuPath(entry.path);
    if (!menuPath) return [];
    if (requestedPath === menuPath) return [{ entry, menuPath, isOperationRoute: false }];
    if (menuPath === '/' || !requestedPath.startsWith(`${menuPath}/`)) return [];

    const nestedSegments = requestedPath.slice(menuPath.length + 1).split('/');
    const firstSegment = nestedSegments[0];
    if (OPERATION_ROUTES.has(firstSegment)) {
      return [{ entry, menuPath, isOperationRoute: true }];
    }
    if (DETAIL_ROUTES.has(firstSegment)) {
      return [{ entry, menuPath, isOperationRoute: false }];
    }
    return nestedSegments.length === 1 && UUID_ROUTE_SEGMENT.test(firstSegment)
      ? [{ entry, menuPath, isOperationRoute: false }]
      : [];
  });

  return matches.sort((left, right) => right.menuPath.length - left.menuPath.length)[0] ?? null;
}

export function resolvePagePermission(
  permission: UserPermissionDto,
  path: string | null | undefined,
): PagePermissionAccess {
  const requestedPath = normalizeMenuPath(path);
  const match = requestedPath ? findPermissionEntry(permission, requestedPath) : null;

  if (!match) {
    return {
      menuId: null,
      name: null,
      menuPath: null,
      actions: [],
      canView: false,
      canManage: false,
      isViewOnly: false,
      canAccess: false,
    };
  }

  const actions = normalizedActions(match.entry);
  const canManage = actions.includes(MANAGE_ACTION);
  const canView = canManage || actions.includes(VIEW_ACTION);

  return {
    menuId: match.entry.menu_id,
    name: match.entry.name,
    menuPath: match.menuPath,
    actions,
    canView,
    canManage,
    isViewOnly: canView && !canManage,
    canAccess: canView && (!match.isOperationRoute || canManage),
  };
}

function flattenMenuNodes(nodes: UserMenuNodeDto[]): UserMenuNodeDto[] {
  return nodes.flatMap((node) => [node, ...flattenMenuNodes(node.children)]);
}

/** Picks a real viewable leaf page, avoiding category redirect loops. */
export function findPermissionFallbackPath(permission: UserPermissionDto): string | null {
  const leafPaths = flattenMenuNodes(permission.menus)
    .filter((node) => node.children.length === 0)
    .map((node) => normalizeMenuPath(node.path))
    .filter((path): path is string => Boolean(path));
  const viewablePaths = leafPaths.filter(
    (path) => path !== '/' && resolvePagePermission(permission, path).canAccess,
  );

  return (
    viewablePaths.find((path) => path === '/home') ??
    viewablePaths.find((path) => path === '/dashboard') ??
    viewablePaths[0] ??
    null
  );
}
