/**
 * Organization contracts — `GET /faculties` and `GET /departments`.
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
}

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
