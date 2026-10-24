/**
 * Academic group contracts — `/groups` and `/groups/:id/members`
 * (read-only on the backend). Not to be confused with permission groups.
 */

import type { PaginationQuery, RefDto } from './api.model';

export interface AcademicGroupDto {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

export interface AcademicGroupMemberUserDto {
  id: string;
  username: string;
  name: string;
  email: string;
}

/** A member always belongs to the group through one course. */
export interface AcademicGroupMemberDto {
  id: string;
  user: AcademicGroupMemberUserDto;
  /** บทบาทในกลุ่ม */
  role: RefDto;
  /** รายวิชาที่สังกัด */
  course: RefDto;
  position: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** GET /groups/:id/members — `course_id` is required by the backend. */
export interface AcademicGroupMemberListQuery extends PaginationQuery {
  course_id: string;
}
