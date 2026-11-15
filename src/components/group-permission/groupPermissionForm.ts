import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import type {
  CreateGroupPermissionInput,
  FacultyWithDepartments,
  GroupMenuNodeDto,
  GroupPermissionDto,
  GroupPermissionScopeItemInput,
  MenuActionDto,
  SystemUserDto,
} from '@/models';

/**
 * The group-permission form: its schema, its handlers, and the translation
 * between what the form holds and what the API accepts.
 *
 * The form deliberately keeps a *flatter* shape than the API:
 *
 * | form                          | API                                     |
 * | ----------------------------- | --------------------------------------- |
 * | `permissions[menuId] = level` | `menus[] = { menu_id, menu_action_ids }`|
 * | `allScope` / `facultyIds` / `departmentIds` | `scopes[] = { faculty_id, department_id }` |
 * | `userIds`                     | `user_ids`                              |
 * | `types`                       | — (UI shortcut only, never sent)        |
 *
 * `toGroupPermissionInput` / `toFormValues` are the two sides of that mapping;
 * everything else in the feature works in form shape.
 */

// --- Access levels ----------------------------------------------------------

/** Per-menu access as the UI models it — two checkboxes, three states. */
export type PermLevel = 'none' | 'view' | 'manage';

export const PERM_META: Record<Exclude<PermLevel, 'none'>, { label: string }> = {
  view: { label: 'ดูได้อย่างเดียว' },
  manage: { label: 'จัดการได้' },
};

/**
 * The action every "can open this page" grant maps to. Compared
 * case-insensitively: the catalog stores `VIEW` / `MANAGE` in upper case, but
 * the column is free text, so don't bet the permission model on its casing.
 */
const VIEW_ACTION_CODE = 'view';

const isViewAction = (action: MenuActionDto) =>
  action.action_code.toLowerCase() === VIEW_ACTION_CODE;

// --- Schema -----------------------------------------------------------------

/** Array-valued fields of the form that use simple toggle semantics. */
export type ArrayKey = 'userIds' | 'types' | 'facultyIds' | 'departmentIds';

const permLevelSchema = z.enum(['none', 'view', 'manage']);

/**
 * Validation schema for the group-permission form. Only `name` is required;
 * everything else always has a valid default, so the rest just pins the shape.
 */
export const groupFormSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อกลุ่ม'),
  description: z.string(),
  /** Member user ids (uuid). */
  userIds: z.array(z.string()),
  /**
   * User-type ids ticked in the "ตามประเภท" tab. A UI shortcut for selecting
   * every user of that type — the API stores members individually, so this is
   * never sent.
   */
  types: z.array(z.string()),
  /** menu id → access level (a missing key means 'none'). */
  permissions: z.record(z.string(), permLevelSchema),
  /** เห็นข้อมูลทุกภาควิชา — ตั้งได้เฉพาะ SYSTEM_MANAGER */
  isFullAccess: z.boolean(),
  allScope: z.boolean(),
  facultyIds: z.array(z.string()),
  departmentIds: z.array(z.string()),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;

/** A blank form for the "add" flow. */
export const emptyGroupFormValues = (): GroupFormValues => ({
  name: '',
  description: '',
  userIds: [],
  types: [],
  permissions: {},
  isFullAccess: false,
  allScope: false,
  facultyIds: [],
  departmentIds: [],
});

// --- Menu tree helpers ------------------------------------------------------

/**
 * The pages a node governs: itself when it's a leaf, otherwise every leaf
 * beneath it. Permissions are granted on leaves — the backend re-attaches the
 * ancestors when it builds a user's menu tree.
 */
export function leafNodesOf(node: GroupMenuNodeDto): GroupMenuNodeDto[] {
  if (node.children.length === 0) return [node];
  return node.children.flatMap(leafNodesOf);
}

/** Every leaf across the whole catalog. */
export const allLeafNodes = (catalog: GroupMenuNodeDto[]): GroupMenuNodeDto[] =>
  catalog.flatMap(leafNodesOf);

/** Flatten the tree (roots included) so a node can be looked up by id. */
export function flattenMenus(catalog: GroupMenuNodeDto[]): GroupMenuNodeDto[] {
  return catalog.flatMap((node) => [node, ...flattenMenus(node.children)]);
}

/** The action ids a level grants on one menu. */
function actionIdsFor(node: GroupMenuNodeDto, level: PermLevel): string[] {
  if (level === 'none') return [];
  if (level === 'manage') return node.actions.map((a) => a.id);
  // No `view` action on this menu means there's nothing weaker than manage to
  // grant, so grant nothing rather than silently handing out a stronger action.
  const view = node.actions.find(isViewAction);
  return view ? [view.id] : [];
}

/**
 * Read a level back off a granted node: anything beyond `view` counts as
 * "จัดการได้". A granted node with no actions at all is menu access only,
 * which is the same thing the UI calls 'view'.
 */
function levelOfNode(node: GroupMenuNodeDto): PermLevel {
  if (!node.granted) return 'none';
  return node.actions.some((a) => !isViewAction(a)) ? 'manage' : 'view';
}

// --- Scope helpers ----------------------------------------------------------

/**
 * The API stores a scope as a faculty+department *pair*, so a whole-faculty
 * selection is expanded into one pair per department. A faculty with no
 * departments therefore can't be granted at all — there's no pair to store.
 */
function toScopeInput(
  values: GroupFormValues,
  faculties: FacultyWithDepartments[],
): GroupPermissionScopeItemInput[] {
  const pairs = new Map<string, GroupPermissionScopeItemInput>();
  const add = (faculty_id: string, department_id: string) =>
    pairs.set(`${faculty_id}:${department_id}`, { faculty_id, department_id });

  for (const faculty of faculties) {
    const wholeFaculty = values.allScope || values.facultyIds.includes(faculty.id);
    for (const department of faculty.departments) {
      if (wholeFaculty || values.departmentIds.includes(department.id)) {
        add(faculty.id, department.id);
      }
    }
  }
  return [...pairs.values()];
}

/**
 * The reverse: a faculty whose every department is present collapses back to a
 * faculty tick, the rest stay individual departments, and a group holding all
 * of them turns the "ทุกคณะ" switch on.
 */
function scopesToFormValues(
  group: GroupPermissionDto,
  faculties: FacultyWithDepartments[],
): Pick<GroupFormValues, 'allScope' | 'facultyIds' | 'departmentIds'> {
  const selectedByFaculty = new Map<string, Set<string>>();
  for (const scope of group.scopes) {
    const set = selectedByFaculty.get(scope.faculty.id) ?? new Set<string>();
    set.add(scope.department.id);
    selectedByFaculty.set(scope.faculty.id, set);
  }

  const facultyIds: string[] = [];
  const departmentIds: string[] = [];
  for (const faculty of faculties) {
    const selected = selectedByFaculty.get(faculty.id);
    if (!selected?.size) continue;
    const complete =
      faculty.departments.length > 0 && faculty.departments.every((d) => selected.has(d.id));
    if (complete) facultyIds.push(faculty.id);
    else departmentIds.push(...faculty.departments.filter((d) => selected.has(d.id)).map((d) => d.id));
  }

  // "ทุกคณะ" only when every faculty that *can* be granted is fully granted.
  const grantable = faculties.filter((f) => f.departments.length > 0);
  const allScope =
    grantable.length > 0 && grantable.every((f) => facultyIds.includes(f.id));

  return { allScope, facultyIds, departmentIds };
}

// --- Form ⇄ API -------------------------------------------------------------

/** Reference data both conversions need. */
export interface GroupFormContext {
  /** `GET /group-permission/available-menus`. */
  menuCatalog: GroupMenuNodeDto[];
  /** Faculties with their departments nested (`groupDepartmentsByFaculty`). */
  faculties: FacultyWithDepartments[];
}

/** Build the create/update payload from the form's values. */
export function toGroupPermissionInput(
  values: GroupFormValues,
  ctx: GroupFormContext & {
    statusCode: string;
    /** ส่ง is_full_access เฉพาะเมื่อผู้ใช้ตั้งได้ (SYSTEM_MANAGER) — server ปฏิเสธคนอื่น */
    canSetFullAccess?: boolean;
  },
): CreateGroupPermissionInput {
  const byId = new Map(flattenMenus(ctx.menuCatalog).map((n) => [n.id, n]));

  const menus = Object.entries(values.permissions)
    .filter(([, level]) => level !== 'none')
    .flatMap(([menuId, level]) => {
      const node = byId.get(menuId);
      // A permission for a menu the catalog no longer has is dropped rather
      // than sent — the backend would reject the whole request over it.
      if (!node) return [];
      return [{ menu_id: menuId, menu_action_ids: actionIdsFor(node, level) }];
    });

  return {
    name: values.name.trim(),
    description: values.description.trim(),
    status_code: ctx.statusCode,
    user_ids: values.userIds,
    menus,
    scopes: toScopeInput(values, ctx.faculties),
    ...(ctx.canSetFullAccess ? { is_full_access: values.isFullAccess } : {}),
  };
}

/** Fill the form from a group loaded off the API. */
export function toFormValues(
  group: GroupPermissionDto,
  ctx: GroupFormContext,
): GroupFormValues {
  const permissions: Record<string, PermLevel> = {};
  for (const node of flattenMenus(group.menus)) {
    const level = levelOfNode(node);
    if (level !== 'none') permissions[node.id] = level;
  }

  return {
    name: group.name,
    description: group.description ?? '',
    userIds: group.users.map((u) => u.id),
    // `types` is a picker shortcut with nothing to restore from the API.
    types: [],
    permissions,
    isFullAccess: group.is_full_access ?? false,
    ...scopesToFormValues(group, ctx.faculties),
  };
}

// --- User types (derived from the user list) --------------------------------

export interface UserTypeOption {
  id: string;
  label: string;
  code: string | null;
  /** How many users carry this type — shown on the picker card. */
  count: number;
}

/** The distinct `user_type`s present in the user list, ordered by name. */
export function userTypeOptions(users: SystemUserDto[]): UserTypeOption[] {
  const byId = new Map<string, UserTypeOption>();
  for (const user of users) {
    const existing = byId.get(user.user_type.id);
    if (existing) existing.count += 1;
    else byId.set(user.user_type.id, {
      id: user.user_type.id,
      label: user.user_type.name,
      code: user.user_type.code,
      count: 1,
    });
  }
  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label));
}

// --- Handlers ---------------------------------------------------------------

/**
 * Convenience handlers built on top of an RHF methods object. Call `useForm`
 * in the page (so the form instance lives there), then pass its return value
 * here to get the section-friendly setters without duplicating the logic.
 */
export function groupFormHandlers(methods: UseFormReturn<GroupFormValues>) {
  const { getValues, setValue, handleSubmit } = methods;

  // The generic key makes RHF's `setValue` path types collapse to `never`;
  // the callers below are already type-safe, so cast the value at the call.
  /** Set any single top-level field and re-validate it. */
  const setField = <K extends keyof GroupFormValues>(key: K, value: GroupFormValues[K]) =>
    setValue(key, value as never, { shouldValidate: true, shouldDirty: true });

  /** Add/remove an id in one of the array fields. */
  const toggleInArray = (key: ArrayKey, id: string) => {
    const cur = getValues(key);
    setValue(key, (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) as never, {
      shouldDirty: true,
    });
  };

  /** Set a menu's permission level; `none` removes the entry entirely. */
  const setPermission = (menuId: string, level: PermLevel) => {
    const next = { ...getValues('permissions') };
    if (level === 'none') delete next[menuId];
    else next[menuId] = level;
    setValue('permissions', next, { shouldDirty: true });
  };

  /**
   * Returns an RHF submit handler: validates against the schema, and on success
   * calls `onSubmit` with the form's values. Wire straight to a button's
   * `onClick` (e.g. `onClick={submit(handleSubmit)}`).
   */
  const submit = (onSubmit: (values: GroupFormValues) => void) => handleSubmit(onSubmit);

  return { setField, toggleInArray, setPermission, submit };
}
