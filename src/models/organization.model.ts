/**
 * Organization contracts — `/faculties` and `/departments`.
 *
 * Both are flat, paginated lists; a department carries its faculty inline, so
 * the scope picker can nest them client-side without a second lookup.
 */

export interface FacultyDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** Short form of the faculty a department belongs to. */
export interface FacultyRefDto {
  id: string;
  code: string;
  name: string;
}

export interface DepartmentDto {
  id: string;
  faculty: FacultyRefDto;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** POST /faculties — code and name must not repeat an active faculty. */
export interface CreateFacultyInput {
  code: string;
  name: string;
  description?: string;
}

/** POST /departments — code and name must not repeat within the same faculty. */
export interface CreateDepartmentInput {
  faculty_id: string;
  code: string;
  name: string;
  description?: string;
}

/** PUT /faculties/:id — fields left out stay as they are. */
export type UpdateFacultyInput = Partial<CreateFacultyInput> & { is_active?: boolean };

/** PUT /departments/:id — fields left out stay as they are; `faculty_id` moves it. */
export type UpdateDepartmentInput = Partial<CreateDepartmentInput> & { is_active?: boolean };

/** A faculty with its departments — what the scope picker renders per card. */
export interface FacultyWithDepartments extends FacultyDto {
  departments: DepartmentDto[];
}

/** Nest a flat department list under its faculties, preserving faculty order. */
export function groupDepartmentsByFaculty(
  faculties: FacultyDto[],
  departments: DepartmentDto[],
): FacultyWithDepartments[] {
  return faculties.map((faculty) => ({
    ...faculty,
    departments: departments.filter((d) => d.faculty.id === faculty.id),
  }));
}

// --- GET /faculties/with-departments ------------------------------------------

/** ภาควิชา/สาขาที่ซ้อนอยู่ใต้คณะ — ไม่มี `faculty` ซ้ำเพราะอยู่ใต้คณะนั้นอยู่แล้ว */
export interface FacultyDepartmentDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** คณะ 1 รายการพร้อมภาควิชา/สาขา — `departments` เป็น array ว่างเมื่อคณะยังไม่มีภาควิชา */
export interface FacultyWithDepartmentsDto extends FacultyDto {
  departments: FacultyDepartmentDto[];
}

/** ยอดนับของ 1 ภาควิชา (จาก `GET /faculties/with-departments/summary`) */
export interface DepartmentCountDto {
  department_id: string;
  student_count: number;
  course_count: number;
}

/** GET /faculties/with-departments/summary — นับเฉพาะนักศึกษา/รายวิชาที่เชื่อมกับภาควิชาที่ active */
export interface OrganizationSummaryDto {
  total_students: number;
  total_courses: number;
  departments: DepartmentCountDto[];
}

