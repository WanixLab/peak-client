/**
 * Score report contracts — `GET /view-score/my`, `GET /view-score/all` and
 * `GET /dashboard/report` all answer with {@link ScoreReportDto}.
 *
 * The shape follows the Prisma relations:
 * evaluation_assignments -> assignment_matches -> evaluation_tasks
 * -> evaluation_responses, with per-target summaries from evaluation_results.
 * Timestamps are Thai wall-clock time; `scoreReportService` strips the
 * trailing `Z` so `new Date(value)` reads them as local time.
 */

export type ReportEvaluationType = 'SELF' | 'PEER' | 'ADVISOR' | 'COMMITTEE' | (string & {});
export type ReportTargetType = 'STUDENT' | 'GROUP';
export type ReportAssignmentStatusCode = 'SCHEDULED' | 'ACTIVE' | 'CLOSED';
export type ReportTaskStatusCode = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface ReportStatusDto {
  id: string;
  code: string;
  name: string;
}

export interface ReportFacultyDto {
  id: string;
  code: string;
  name: string;
}

export interface ReportCourseDto {
  id: string;
  status_id: string;
  department_id: string;
  course_code: string;
  name: string;
  assessment_type: string;
  department: {
    id: string;
    faculty_id: string;
    code: string;
    name: string;
    faculty: ReportFacultyDto;
  };
}

export interface ReportUserDto {
  /** Empty for anonymous evaluations seen by the person being evaluated. */
  id: string;
  username: string;
  name: string;
  profile_url: string | null;
}

export interface ReportTargetDto {
  /** assignment_targets.id */
  id: string;
  assignment_id: string;
  target_type: ReportTargetType;
  student_id: string | null;
  group_id: string | null;
  /** students.id / groups.id — finds the same student or group across assignments. */
  entity_id: string;
  name: string;
  code: string;
  user_id: string | null;
  member_user_ids: string[];
}

export interface ReportFieldDto {
  id: string;
  label: string;
  type: 'TEXT' | 'NUMBER' | 'CHOICE' | 'MULTIPLE_CHOICE' | 'BOOLEAN' | 'DATE' | 'DATETIME';
  unit?: string;
  options?: { id: string; label: string }[];
}

export interface ReportAnswerDto {
  field_id: string;
  value: string | number | boolean | string[] | null;
}

export interface ReportResponseDto {
  /** evaluation_responses.id */
  id: string;
  status: ReportStatusDto;
  evaluation_task_id: string;
  attempt_no: number;
  answers: ReportAnswerDto[];
  started_at: string | null;
  submitted_at: string | null;
  total_score: number | null;
  max_score: number | null;
  score_percent: number | null;
  is_passed: boolean | null;
}

export interface ReportMatchDto {
  /** assignment_matches.id */
  id: string;
  assignment_id: string;
  assignment_evaluator_id: string;
  assignment_target_id: string;
  evaluator: {
    id: string;
    assignment_id: string;
    user_id: string;
    user: ReportUserDto;
  };
  task: {
    /** evaluation_tasks.id */
    id: string;
    status: ReportStatusDto;
    assignment_match_id: string;
    started_at: string | null;
    completed_at: string | null;
    /** Latest submitted response only — drafts are never sent. */
    latest_response: ReportResponseDto | null;
  };
}

export interface ReportResultDto {
  /** evaluation_results.id */
  id: string;
  assignment_id: string;
  assignment_target_id: string;
  final_score: number | null;
  max_score: number | null;
  score_percent: number | null;
  evaluator_count: number;
  is_passed: boolean | null;
  calculated_at: string | null;
}

export interface ReportAssignmentDto {
  id: string;
  status: ReportStatusDto;
  form_version_id: string;
  has_scoring: boolean;
  fields: ReportFieldDto[];
  course_id: string;
  title: string;
  description: string;
  evaluation_type: ReportEvaluationType;
  start_at: string;
  due_at: string;
  is_anonymous: boolean;
  can_resubmit: boolean;
  max_attempts: number;
  /**
   * Semester of the assignment's start date. When no semester covers that date
   * the nearest one is used and `is_estimated` is true; null when there are no semesters.
   */
  term: { academic_year: number; semester: string; is_estimated: boolean } | null;
  course: ReportCourseDto;
  targets: ReportTargetDto[];
  matches: ReportMatchDto[];
  results: ReportResultDto[];
}

export interface ScoreReportDto {
  generated_at: string;
  assignments: ReportAssignmentDto[];
}
