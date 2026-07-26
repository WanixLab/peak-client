import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { type GroupInput, type PermLevel } from '@/data/groupPermissions';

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
  userIds: z.array(z.string()),
  types: z.array(z.string()),
  permissions: z.record(z.string(), permLevelSchema),
  allScope: z.boolean(),
  facultyIds: z.array(z.string()),
  departmentIds: z.array(z.string()),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;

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
   * calls `onSubmit` with trimmed name/description. Wire straight to a button's
   * `onClick` (e.g. `onClick={submit(handleSubmit)}`).
   */
  const submit = (onSubmit: (input: GroupInput) => void) =>
    handleSubmit((data) =>
      onSubmit({ ...data, name: data.name.trim(), description: data.description.trim() }),
    );

  return { setField, toggleInArray, setPermission, submit };
}
