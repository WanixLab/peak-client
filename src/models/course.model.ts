/**
 * Course contracts — `/courses`.
 *
 * A course always belongs to one department (สาขา); its name must not repeat
 * within that department, and its code must not repeat across the system.
 */

/** How a course is evaluated — matches the backend's `assessment_type`. */
export type CourseAssessmentType = 'individual' | 'group' | 'both';

/** Short form of a joined relation (department / status). */
export interface CourseRefDto {
  id: string;
  code: string;
  name: string;
}

export interface CourseDto {
  id: string;
  department: CourseRefDto;
  /** `ACTIVE` = เผยแพร่แล้ว, `DRAFT` = ฉบับร่าง */
  status: CourseRefDto;
  course_code: string;
  name: string;
  description: string | null;
  /**
   * Usually a `CourseAssessmentType`, but rows entered straight into the DB may
   * hold the Thai label (e.g. `'รายบุคคล'`) — read it through `toCourseAssessmentType`.
   */
  assessment_type: string;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** POST /courses */
export interface CreateCourseInput {
  department_id: string;
  course_code: string;
  name: string;
  description?: string;
  /** Deprecated: every course can hold groups; the server defaults to `both`. */
  assessment_type?: CourseAssessmentType;
  status_code: string;
}

/** PUT /courses/:id — fields left out stay as they are. */
export type UpdateCourseInput = Partial<CreateCourseInput> & { is_active?: boolean };

const ASSESSMENT_TYPE_LABELS: Record<CourseAssessmentType, string> = {
  individual: 'รายบุคคล',
  group: 'เป็นกลุ่ม',
  both: 'ได้ทั้งสองแบบ',
};

/** Read `assessment_type` as a code, accepting the Thai label too; unknown → `undefined`. */
export function toCourseAssessmentType(value: string): CourseAssessmentType | undefined {
  const types = Object.keys(ASSESSMENT_TYPE_LABELS) as CourseAssessmentType[];
  return types.find((type) => type === value || ASSESSMENT_TYPE_LABELS[type] === value.trim());
}
