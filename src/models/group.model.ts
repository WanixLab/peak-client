/**
 * Group contracts — `/groups`.
 *
 * A group is not tied to a course directly: each member row
 * (`group_members`) carries the course, so every read and write here is
 * scoped to one course.
 */

/** Role of a member inside a group — `user_types.code`. */
export type GroupMemberRoleCode = 'ADVISOR' | 'LEADER' | 'MEMBER';

/** Short form of a joined relation (course / role). */
export interface GroupRefDto {
  id: string;
  code: string;
  name: string;
}

export interface CourseGroupMemberDto {
  id: string;
  user: { id: string; username: string; name: string; email: string; profile_url?: string | null };
  /** Student profile of the account — `null` when the account is not a student. */
  student: { id: string; student_code: string; name: string } | null;
  role: GroupRefDto;
  position: string | null;
}

/** GET /groups/by-course/:courseId — a group with its members in that course. */
export interface GroupDto {
  id: string;
  name: string;
  description: string | null;
  course: GroupRefDto;
  members: CourseGroupMemberDto[];
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

export interface GroupMemberInput {
  user_id: string;
  role_code: GroupMemberRoleCode;
  position?: string;
}

/** POST /groups — needs at least one member. */
export interface CreateGroupInput {
  course_id: string;
  name: string;
  description?: string;
  members: GroupMemberInput[];
}

/** PUT /groups/:id — `members` replaces every member of the group in `course_id`. */
export type UpdateGroupInput = Partial<Omit<CreateGroupInput, 'course_id'>> & { course_id: string };
