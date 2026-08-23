import type { FormListQuery } from '@/models';

/**
 * The filter/sort vocabulary shared by the two browse pages — `forms` and
 * `templates`. Both offer the same visibility and archived toggles and map the
 * same sort choices onto `FormListQuery`, so the option lists and the mapping
 * live here instead of being repeated (and drifting) in each page.
 *
 * Page size stays with the page: the two grids have different column counts.
 */

/** "ใช้ร่วมกัน" vs "เฉพาะผู้เกี่ยวข้อง" — maps to `is_private`. */
export type Visibility = 'all' | 'shared' | 'private';

/** Current list vs the archive — maps to `archived`. */
export type RecordState = 'current' | 'archived';

export type SortValue = 'updated_desc' | 'created_desc' | 'created_asc' | 'name_asc';

export const SORT_QUERY: Record<SortValue, Pick<FormListQuery, 'sort_field' | 'sort_dir'>> = {
  updated_desc: { sort_field: 'updated_at', sort_dir: 'desc' },
  created_desc: { sort_field: 'created_at', sort_dir: 'desc' },
  created_asc: { sort_field: 'created_at', sort_dir: 'asc' },
  name_asc: { sort_field: 'name', sort_dir: 'asc' },
};

const SORT_LABEL: Record<SortValue, string> = {
  updated_desc: 'แก้ไขล่าสุด',
  created_desc: 'สร้างล่าสุด',
  created_asc: 'สร้างเก่าสุด',
  name_asc: 'ชื่อ ก–ฮ',
};

/**
 * Options for the "เรียงตาม" dropdown. Pass the subset a page offers —
 * `templates` leaves out `created_asc`.
 */
export const sortOptions = (
  values: SortValue[] = ['updated_desc', 'created_desc', 'created_asc', 'name_asc'],
): Array<{ value: SortValue; label: string }> =>
  values.map((value) => ({ value, label: SORT_LABEL[value] }));

export const VISIBILITY_OPTIONS = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'shared', label: 'ใช้ร่วมกัน' },
  { value: 'private', label: 'เฉพาะผู้เกี่ยวข้อง' },
];

export const RECORD_STATE_OPTIONS = [
  { value: 'current', label: 'กำลังใช้งาน' },
  { value: 'archived', label: 'เก็บถาวรแล้ว' },
];

/** `is_private` for the API — `all` means "don't filter". */
export const visibilityQuery = (visibility: Visibility): boolean | undefined =>
  visibility === 'all' ? undefined : visibility === 'private';
