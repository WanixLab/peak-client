/**
 * Course contracts — `/courses` (read-only on the backend).
 */

import type { PaginationQuery, RefDto } from './api.model';

export interface CourseDto {
  id: string;
  department: RefDto;
  status: RefDto;
  course_code: string;
  name: string;
  description: string | null;
  /** รูปแบบการประเมินของรายวิชา */
  assessment_type: string;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** GET /courses — `keyword` plus an optional department filter. */
export interface CourseListQuery extends PaginationQuery {
  department_id?: string;
}

/** ยอดนับของ 1 ภาควิชา (จาก `GET /courses/summary`) */
export interface DepartmentCountDto {
  department_id: string;
  student_count: number;
  course_count: number;
}

/** GET /courses/summary — นับเฉพาะนักศึกษา/รายวิชาที่เชื่อมกับภาควิชาที่ active */
export interface CourseSummaryDto {
  total_students: number;
  total_courses: number;
  departments: DepartmentCountDto[];
}
