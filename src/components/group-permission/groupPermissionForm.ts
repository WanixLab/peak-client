import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { MENU_ACTION } from '@/components/layout/PagePermission';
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
 * | `permissions[menuId] = codes` | `menus[] = { menu_id, menu_action_ids }`|
 * | `allScope` / `facultyIds` / `departmentIds` | `scopes[] = { faculty_id, department_id }` |
 * | `userIds`                     | `user_ids`                              |
 * | `types`                       | — (UI shortcut only, never sent)        |
 *
 * `toGroupPermissionInput` / `toFormValues` are the two sides of that mapping;
 * everything else in the feature works in form shape.
 */

// --- Actions ----------------------------------------------------------------

/**
 * ระดับสรุปของเมนูหนึ่ง (ใช้กับป้ายนับในแถบซ้าย) — ตัวสิทธิ์จริงคือรายการ action
 * `view` = มีแค่ VIEW, `manage` = มี action เขียนอย่างน้อยหนึ่งตัว
 */
export type PermLevel = 'none' | 'view' | 'manage';

const VIEW = MENU_ACTION.VIEW;
const MANAGE = MENU_ACTION.MANAGE;

/** ชื่อ action ภาษาไทย — action ใหม่ที่ไม่มีที่นี่ใช้ description จาก API */
export const ACTION_LABELS: Record<string, string> = {
  VIEW: 'ดู',
  CREATE: 'เพิ่ม',
  EDIT: 'แก้ไข',
  DELETE: 'ลบ',
  MANAGE: 'จัดการทั้งหมด',
};

/** ลำดับคอลัมน์ — action ใหม่ต่อท้ายตามลำดับที่ API ส่งมา */
const ACTION_ORDER = Object.keys(ACTION_LABELS);

const codeOf = (action: MenuActionDto) => action.action_code.trim().toUpperCase();

export interface ActionColumn {
  code: string;
  label: string;
}

/** คอลัมน์ action ทั้งหมดที่มีในแคตตาล็อก (รวมทุกเมนู) */
export function actionColumns(catalog: GroupMenuNodeDto[]): ActionColumn[] {
  const seen = new Map<string, string>();
  for (const node of flattenMenus(catalog)) {
    for (const action of node.actions) {
      const code = codeOf(action);
      if (!seen.has(code)) seen.set(code, ACTION_LABELS[code] ?? action.description ?? code);
    }
  }
  const rank = (code: string) => {
    const i = ACTION_ORDER.indexOf(code);
    return i === -1 ? ACTION_ORDER.length : i;
  };
  return [...seen.entries()]
    .map(([code, label]) => ({ code, label }))
    .sort((a, b) => rank(a.code) - rank(b.code));
}

/** action ที่เมนูนี้เลือกได้ */
export const offeredCodes = (node: GroupMenuNodeDto): string[] => node.actions.map(codeOf);

/**
 * ทำให้ชุด action สอดคล้องกัน:
 *  - MANAGE = ทุก action ที่เมนูมี
 *  - มี action เขียนใด ต้องมี VIEW ด้วย
 *  - เก็บเฉพาะ action ที่เมนูมีจริง
 */
export function normalizeCodes(node: GroupMenuNodeDto, codes: string[]): string[] {
  const offered = offeredCodes(node);
  let next = [...new Set(codes.map((c) => c.toUpperCase()))].filter((c) => offered.includes(c));
  if (next.includes(MANAGE)) next = offered;
  if (next.length && offered.includes(VIEW) && !next.includes(VIEW)) next.push(VIEW);
  return offered.filter((c) => next.includes(c));
}

/** ระดับสรุปจากชุด action */
export function levelOfCodes(codes: string[] | undefined): PermLevel {
  if (!codes?.length) return 'none';
  return codes.some((c) => c !== VIEW) ? 'manage' : 'view';
}

// --- Schema -----------------------------------------------------------------

/** Array-valued fields of the form that use simple toggle semantics. */
export type ArrayKey = 'userIds' | 'types' | 'facultyIds' | 'departmentIds';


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
  /** menu id → action codes ที่ให้ (ไม่มี key = ไม่เห็นเมนู) */
  permissions: z.record(z.string(), z.array(z.string())),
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

/** action ids ของ code ที่เลือกในเมนูหนึ่ง */
function actionIdsFor(node: GroupMenuNodeDto, codes: string[]): string[] {
  const wanted = new Set(normalizeCodes(node, codes));
  return node.actions.filter((a) => wanted.has(codeOf(a))).map((a) => a.id);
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
    .filter(([, codes]) => codes.length > 0)
    .flatMap(([menuId, codes]) => {
      const node = byId.get(menuId);
      // A permission for a menu the catalog no longer has is dropped rather
      // than sent — the backend would reject the whole request over it.
      if (!node) return [];
      return [{ menu_id: menuId, menu_action_ids: actionIdsFor(node, codes) }];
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
  const permissions: Record<string, string[]> = {};
  for (const node of flattenMenus(group.menus)) {
    if (!node.granted) continue;
    // เมนูที่ให้สิทธิ์แต่ไม่มี action เลย = เข้าถึงหน้าได้ ถือเป็น VIEW
    permissions[node.id] = node.actions.length ? node.actions.map(codeOf) : [VIEW];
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

  /** ตั้ง action ของเมนู (ปรับให้สอดคล้องด้วย normalizeCodes) — ว่าง = ลบสิทธิ์เมนูนั้น */
  const setPermission = (node: GroupMenuNodeDto, codes: string[]) => {
    const next = { ...getValues('permissions') };
    const normalized = normalizeCodes(node, codes);
    if (normalized.length === 0) delete next[node.id];
    else next[node.id] = normalized;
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
