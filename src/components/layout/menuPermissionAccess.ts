import type {
  UserMenuNodeDto,
  UserPermissionDto,
  UserPermissionEntryDto,
} from '@/models';

/** action ของเมนู — ต้องตรงกับ MENU_ACTION ฝั่ง server (src/constants/permission.constant.ts) */
export const MENU_ACTION = {
  VIEW: 'VIEW',
  /** จัดการทั้งหมด (เพิ่ม แก้ไข ลบ ฯลฯ) — ครอบคลุม VIEW */
  MANAGE: 'MANAGE',
} as const;

/** route ย่อยที่ต้องมี MANAGE */
const MANAGE_ROUTES = new Set(['add', 'import', 'edit']);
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
  /** จัดการได้ทั้งหมด (เพิ่ม แก้ไข ลบ) */
  canManage: boolean;
  /** ดูได้อย่างเดียว */
  isViewOnly: boolean;
  /** Whether the requested URL itself is allowed, including add/edit routes. */
  canAccess: boolean;
  /** SYSTEM_MANAGER — ข้ามกลุ่มสิทธิ์ทั้งหมด */
  isSystemManager: boolean;
  /** รหัสชนิดผู้ใช้ของคนที่เข้าสู่ระบบ (ตัวพิมพ์ใหญ่) */
  userType: string;
  /** ตั้งชนิดผู้ใช้นี้ได้ไหม — SYSTEM_MANAGER ตั้งได้เฉพาะ SYSTEM_MANAGER */
  canAssignUserType: (code: string | null | undefined) => boolean;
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
): { entry: UserPermissionEntryDto; menuPath: string; needsManage: boolean } | null {
  const matches = permission.permissions.flatMap((entry) => {
    const menuPath = normalizeMenuPath(entry.path);
    if (!menuPath) return [];
    if (requestedPath === menuPath) return [{ entry, menuPath, needsManage: false }];
    if (menuPath === '/' || !requestedPath.startsWith(`${menuPath}/`)) return [];

    const nestedSegments = requestedPath.slice(menuPath.length + 1).split('/');
    const firstSegment = nestedSegments[0];
    if (MANAGE_ROUTES.has(firstSegment)) {
      return [{ entry, menuPath, needsManage: true }];
    }
    if (DETAIL_ROUTES.has(firstSegment)) {
      return [{ entry, menuPath, needsManage: false }];
    }
    return nestedSegments.length === 1 && UUID_ROUTE_SEGMENT.test(firstSegment)
      ? [{ entry, menuPath, needsManage: false }]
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
  const userType = permission.user_type?.toUpperCase() ?? '';
  const systemManager = isSystemManager(permission);
  const who = {
    userType,
    canAssignUserType: (code: string | null | undefined) =>
      systemManager || code?.toUpperCase() !== SYSTEM_MANAGER_USER_TYPE,
  };

  const match = requestedPath ? findPermissionEntry(permission, requestedPath) : null;

  // SYSTEM_MANAGER เห็นได้ทุกอย่าง ทำได้ทุกอย่าง ไม่พึ่ง group permission
  if (isSystemManager(permission)) {
    return {
      ...accessFrom([MENU_ACTION.MANAGE]),
      menuId: match?.entry.menu_id ?? null,
      name: match?.entry.name ?? null,
      menuPath: match?.menuPath ?? requestedPath,
      canAccess: true,
      isSystemManager: true,
      scope,
      ...who,
    };
  }

  if (!match) {
    return {
      ...accessFrom([]),
      menuId: null,
      name: null,
      menuPath: null,
      canAccess: false,
      isSystemManager: false,
      scope,
      ...who,
    };
  }

  const access = accessFrom(normalizedActions(match.entry));
  return {
    ...access,
    menuId: match.entry.menu_id,
    name: match.entry.name,
    menuPath: match.menuPath,
    canAccess: match.needsManage ? access.canManage : access.canView,
    isSystemManager: false,
    scope,
    ...who,
  };
}

/** flag ทั้งหมดที่ได้จากรายการ action ของเมนูหนึ่ง */
function accessFrom(
  actions: string[],
): Omit<
  PagePermissionAccess,
  'menuId' | 'name' | 'menuPath' | 'canAccess' | 'isSystemManager' | 'scope' | 'userType' | 'canAssignUserType'
> {
  const canManage = actions.includes(MENU_ACTION.MANAGE);
  const canView = canManage || actions.length > 0;
  return { actions, canView, canManage, isViewOnly: canView && !canManage };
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
