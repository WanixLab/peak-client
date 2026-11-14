import type {
  UserMenuNodeDto,
  UserPermissionDto,
  UserPermissionEntryDto,
} from '@/models';

/**
 * action ของเมนู — ต้องตรงกับ MENU_ACTION ฝั่ง server (src/constants/permission.constant.ts)
 * เพิ่ม action ใหม่: เพิ่มที่นี่ แล้วใช้ `can('CODE')` จาก usePagePermission ได้ทันที
 */
export const MENU_ACTION = {
  VIEW: 'VIEW',
  CREATE: 'CREATE',
  EDIT: 'EDIT',
  DELETE: 'DELETE',
  MANAGE: 'MANAGE',
} as const;
export type MenuActionCode = (typeof MENU_ACTION)[keyof typeof MENU_ACTION] | (string & {});

/**
 * มี action ที่ต้องการไหม — กติกาเดียวกับ actionsGranting() ฝั่ง server
 *  - VIEW: มี action ใดก็ได้
 *  - อื่นๆ: มี action นั้น หรือ MANAGE
 */
export function hasAction(actions: readonly string[], required: MenuActionCode): boolean {
  const code = required.toUpperCase();
  if (code === MENU_ACTION.VIEW) return actions.length > 0;
  return actions.includes(code) || actions.includes(MENU_ACTION.MANAGE);
}

/**
 * route ย่อยที่ต้องใช้ action เฉพาะ — `edit` เข้าได้ด้วย CREATE เพราะแก้ของที่ตัวเองสร้างได้
 * (server ตรวจเจ้าของข้อมูลอีกชั้น)
 */
const OPERATION_ROUTES = new Map<string, MenuActionCode[]>([
  ['add', [MENU_ACTION.CREATE]],
  ['import', [MENU_ACTION.CREATE]],
  ['edit', [MENU_ACTION.EDIT, MENU_ACTION.CREATE]],
]);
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

/**
 * ลำดับอำนาจของชนิดผู้ใช้ SYSTEM_MANAGER > ADMIN > ชนิดอื่น
 * ต้องตรงกับ USER_TYPE_RANK ฝั่ง server — จัดการบัญชี/ตั้งชนิดได้เฉพาะที่ต่ำกว่าตัวเอง
 */
export const USER_TYPE_RANK: Record<string, number> = {
  SYSTEM_MANAGER: 3,
  ADMIN: 2,
};

export function userTypeRank(code: string | null | undefined): number {
  return USER_TYPE_RANK[code?.toUpperCase() ?? ''] ?? 1;
}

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
  /** มี action นี้ในเมนูนี้ไหม — ใช้กับ action ใหม่ที่ยังไม่มี flag ด้านล่าง */
  can: (action: MenuActionCode) => boolean;
  canView: boolean;
  /** เพิ่มได้ (และแก้/ลบของที่ตัวเองสร้างได้) */
  canCreate: boolean;
  /** แก้ของทุกคนที่เห็นได้ */
  canEdit: boolean;
  /** ลบของทุกคนที่เห็นได้ */
  canDelete: boolean;
  /**
   * แก้แถวนี้ได้ไหม — EDIT = ทุกแถว, มีแค่ CREATE = เฉพาะแถวที่ตัวเองสร้าง
   * @param createdBy `created_by` ของแถว
   */
  canEditRecord: (createdBy: string | null | undefined) => boolean;
  /** ลบแถวนี้ได้ไหม — DELETE = ทุกแถว, มี CREATE หรือ EDIT = เฉพาะแถวที่ตัวเองสร้าง */
  canDeleteRecord: (createdBy: string | null | undefined) => boolean;
  /** มีสิทธิ์เขียนอย่างใดอย่างหนึ่ง (เพิ่ม แก้ หรือลบ) */
  canManage: boolean;
  /** ดูได้อย่างเดียว ไม่มีสิทธิ์เขียนใดเลย */
  isViewOnly: boolean;
  /** Whether the requested URL itself is allowed, including add/edit routes. */
  canAccess: boolean;
  /** SYSTEM_MANAGER — ข้ามกลุ่มสิทธิ์ทั้งหมด */
  isSystemManager: boolean;
  /** รหัสชนิดผู้ใช้ของคนที่เข้าสู่ระบบ (ตัวพิมพ์ใหญ่) */
  userType: string;
  /** ตั้งชนิดผู้ใช้นี้ให้คนอื่นได้ไหม (ต่ำกว่าตัวเอง หรือเป็น SYSTEM_MANAGER) */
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
): { entry: UserPermissionEntryDto; menuPath: string; requiredActions: MenuActionCode[] } | null {
  const matches = permission.permissions.flatMap((entry) => {
    const menuPath = normalizeMenuPath(entry.path);
    if (!menuPath) return [];
    if (requestedPath === menuPath) return [{ entry, menuPath, requiredActions: [MENU_ACTION.VIEW] }];
    if (menuPath === '/' || !requestedPath.startsWith(`${menuPath}/`)) return [];

    const nestedSegments = requestedPath.slice(menuPath.length + 1).split('/');
    const firstSegment = nestedSegments[0];
    const operation = OPERATION_ROUTES.get(firstSegment);
    if (operation) {
      return [{ entry, menuPath, requiredActions: operation }];
    }
    if (DETAIL_ROUTES.has(firstSegment)) {
      return [{ entry, menuPath, requiredActions: [MENU_ACTION.VIEW] }];
    }
    return nestedSegments.length === 1 && UUID_ROUTE_SEGMENT.test(firstSegment)
      ? [{ entry, menuPath, requiredActions: [MENU_ACTION.VIEW] }]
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
      systemManager || userTypeRank(code) < userTypeRank(userType),
  };

  const match = requestedPath ? findPermissionEntry(permission, requestedPath) : null;

  // SYSTEM_MANAGER เห็นได้ทุกอย่าง ทำได้ทุกอย่าง ไม่พึ่ง group permission
  if (isSystemManager(permission)) {
    return {
      ...accessFrom([MENU_ACTION.MANAGE], permission.username),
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
      ...accessFrom([], permission.username),
      menuId: null,
      name: null,
      menuPath: null,
      canAccess: false,
      isSystemManager: false,
      scope,
      ...who,
    };
  }

  const access = accessFrom(normalizedActions(match.entry), permission.username);
  return {
    ...access,
    menuId: match.entry.menu_id,
    name: match.entry.name,
    menuPath: match.menuPath,
    canAccess: access.canView && match.requiredActions.some(access.can),
    isSystemManager: false,
    scope,
    ...who,
  };
}

/** flag ทั้งหมดที่ได้จากรายการ action ของเมนูหนึ่ง */
function accessFrom(
  actions: string[],
  username: string,
): Omit<
  PagePermissionAccess,
  'menuId' | 'name' | 'menuPath' | 'canAccess' | 'isSystemManager' | 'scope' | 'userType' | 'canAssignUserType'
> {
  const can = (action: MenuActionCode) => hasAction(actions, action);
  const canCreate = can(MENU_ACTION.CREATE);
  const canEdit = can(MENU_ACTION.EDIT);
  const canDelete = can(MENU_ACTION.DELETE);
  const canView = can(MENU_ACTION.VIEW);
  const canManage = canCreate || canEdit || canDelete;
  const isMine = (createdBy: string | null | undefined) => Boolean(createdBy) && createdBy === username;
  return {
    actions,
    can,
    canView,
    canCreate,
    canEdit,
    canDelete,
    canEditRecord: (createdBy) => canEdit || (canCreate && isMine(createdBy)),
    canDeleteRecord: (createdBy) => canDelete || ((canCreate || canEdit) && isMine(createdBy)),
    canManage,
    isViewOnly: canView && !canManage,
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
