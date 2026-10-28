/**
 * Student contracts — `/students`.
 *
 * A student always belongs to one department (สาขา) and is linked 1:1 to a
 * user account; the student code must not repeat among active students.
 */

/** Short form of a joined relation (department / status). */
export interface StudentRefDto {
  id: string;
  code: string;
  name: string;
}

/** The user account linked to a student. */
export interface StudentUserRefDto {
  id: string;
  username: string;
  name: string;
  email: string;
}

/** A group the student belongs to (group_members of the student's account, active only). */
export interface StudentGroupDto {
  id: string;
  name: string;
  course: StudentRefDto;
  /** Role in the group (ADVISOR / LEADER / MEMBER). */
  role: { code: string; name: string };
  position: string | null;
}

export interface StudentDto {
  id: string;
  user: StudentUserRefDto;
  department: StudentRefDto;
  status: StudentRefDto;
  student_code: string;
  name: string;
  /** ปีที่เข้าศึกษา (ค.ศ.) */
  admission_year: number;
  /**
   * One entry per active group membership across every course (same rule as GET /groups/by-course).
   * The same group in two courses appears twice — count distinct `id` for a group count.
   */
  groups: StudentGroupDto[];
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** POST /students — `status_code` defaults to `ACTIVE` on the backend. */
export interface CreateStudentInput {
  user_id: string;
  department_id: string;
  student_code: string;
  name: string;
  admission_year: number;
  status_code?: string;
}

/** POST /students/with-account — creates a STUDENT-type account together with the student. */
export type CreateStudentWithAccountInput = Omit<CreateStudentInput, 'user_id'> & {
  username: string;
  email: string;
  /** At least 8 characters. */
  password: string;
  /** Account display name (users.name); defaults to the student's `name`. */
  user_name?: string;
  /** statuses.code of the account (ACTIVE | INACTIVE); defaults to `ACTIVE`. Separate from the student's `status_code`. */
  user_status_code?: string;
  profile_url?: string;
  // must_change_password is always `true` on the backend and is not accepted here.
};

/** PUT /students/:id — fields left out stay as they are. */
export type UpdateStudentInput = Partial<CreateStudentInput> & { is_active?: boolean };
