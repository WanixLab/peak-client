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

export const SYSTEM_MANAGER_USER_TYPE = 'SYSTEM_MANAGER';

/** SYSTEM_MANAGER ทำได้ทุกอย่าง ไม่ขึ้นกับกลุ่มสิทธิ์ */
export function isSystemManager(
  permission: Pick<UserPermissionDto, 'is_system_manager' | 'user_type'> | null | undefined,
): boolean {
  return Boolean(
    permission?.is_system_manager ||
      permission?.user_type?.toUpperCase() === SYSTEM_MANAGER_USER_TYPE,
  );
}

/**
 * ขอบเขตข้อมูลวิชาการ (คณะ/สาขา) ตาม group permission
 * `all` = เห็นทุกคณะ/สาขา (SYSTEM_MANAGER หรือกลุ่ม full access)
 */
export interface DataScopeAccess {
  all: boolean;
  departmentIds: string[];
  facultyIds: string[];
  /** สาขานี้อยู่ในขอบเขตหรือไม่ */
  hasDepartment: (departmentId: string | null | undefined) => boolean;
  /** คณะนี้มีสาขาในขอบเขตหรือไม่ */
  hasFaculty: (facultyId: string | null | undefined) => boolean;
  /** กรองรายการตามสาขา — `departmentOf` คืน id สาขาของแต่ละแถว */
  filterByDepartment: <T>(items: T[], departmentOf: (item: T) => string | null | undefined) => T[];
}

export function resolveDataScope(permission: UserPermissionDto | null | undefined): DataScopeAccess {
  const all = isSystemManager(permission) || Boolean(permission?.data_scope?.all);
  const departmentIds = permission?.data_scope?.department_ids ?? [];
  const facultyIds = permission?.data_scope?.faculty_ids ?? [];
  const departments = new Set(departmentIds);
  const faculties = new Set(facultyIds);
  const hasDepartment = (id: string | null | undefined) => all || (!!id && departments.has(id));
  return {
    all,
    departmentIds,
    facultyIds,
    hasDepartment,
    hasFaculty: (id) => all || (!!id && faculties.has(id)),
    filterByDepartment: (items, departmentOf) =>
      all ? items : items.filter((item) => hasDepartment(departmentOf(item))),
  };
}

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
  /** SYSTEM_MANAGER — ข้ามกลุ่มสิทธิ์ทั้งหมด */
  isSystemManager: boolean;
  /** ขอบเขตข้อมูลวิชาการที่ผู้ใช้เห็นได้ */
  scope: DataScopeAccess;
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
  const scope = resolveDataScope(permission);

  // SYSTEM_MANAGER เห็นได้ทุกอย่าง ทำได้ทุกอย่าง ไม่พึ่ง group permission
  if (isSystemManager(permission)) {
    const match = requestedPath ? findPermissionEntry(permission, requestedPath) : null;
    return {
      menuId: match?.entry.menu_id ?? null,
      name: match?.entry.name ?? null,
      menuPath: match?.menuPath ?? requestedPath,
      actions: [VIEW_ACTION, MANAGE_ACTION],
      canView: true,
      canManage: true,
      isViewOnly: false,
      canAccess: true,
      isSystemManager: true,
      scope,
    };
  }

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
      isSystemManager: false,
      scope,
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
    isSystemManager: false,
    scope,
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
