/**
 * Academic-term contracts — `/academic-terms`.
 *
 * A year and its semesters are one unit: every response carries the year's
 * active semesters, and every write sends the year with its semesters.
 */

export interface SemesterDto {
  id: string;
  name: string;
  /** `YYYY-MM-DD` */
  start_date: string;
  /** `YYYY-MM-DD` */
  end_date: string;
  is_active: boolean;
}

export interface AcademicTermDto {
  id: string;
  /** ปีการศึกษา (ค.ศ.) */
  year: number;
  /** Active semesters, ordered by `start_date`. */
  semesters: SemesterDto[];
  is_active: boolean;
  created_by: string;
  created_at: string | null;
  updated_by: string | null;
  updated_at: string | null;
}

/** One semester in a write — `id` set = edit that semester, omitted = add a new one. */
export interface SemesterInput {
  id?: string;
  name: string;
  start_date: string;
  end_date: string;
}

export interface CreateAcademicTermInput {
  year: number;
  semesters?: SemesterInput[];
  is_active?: boolean;
}

/**
 * Fields left out stay as they are. `semesters`, when sent, is the year's
 * complete list: existing semesters missing from it are deleted.
 */
export type UpdateAcademicTermInput = Partial<CreateAcademicTermInput>;
