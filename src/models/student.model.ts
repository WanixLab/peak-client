/**
 * Student contracts — `/students` (read-only on the backend).
 */

import type { PaginationQuery, RefDto } from './api.model';

/** The user account linked 1:1 to a student. */
export interface StudentUserRefDto {
  id: string;
  username: string;
  name: string;
  email: string;
}

export interface StudentDto {
  id: string;
  user: StudentUserRefDto;
  department: RefDto;
  status: RefDto;
  student_code: string;
  name: string;
  /** ปีที่เข้าศึกษา (พ.ศ.) */
  admission_year: number;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** GET /students — `keyword` plus department / admission-year filters. */
export interface StudentListQuery extends PaginationQuery {
  department_id?: string;
  admission_year?: number;
}
