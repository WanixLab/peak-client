import { plainText } from '@/utils/plainText';
import { ACCENT } from '@/theme/accents';
import { evaluationTypesConfig } from '@/config';
import { STATUS_COLORS } from '@/config';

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
  /** Team members in this course (groups only; `/view-score/*`). */
  members?: ReportMemberDto[];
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

/** `evaluation_series` of an assignment, with this assignment's round. */
export interface ReportSeriesDto {
  id: string;
  code: string;
  name: string;
  score_method: 'SUM' | 'AVERAGE' | 'WEIGHTED_SUM' | 'WEIGHTED';
  /** Planned rounds; null = open-ended. */
  total_rounds: number | null;
  round_no: number;
  weight: number | null;
}

/** A member of the evaluated group. */
export interface ReportMemberDto {
  user_id: string;
  name: string;
  student_code: string | null;
  /** Role in the group, e.g. หัวหน้ากลุ่ม / สมาชิกกลุ่ม. */
  role: string | null;
  /** Position in the team, e.g. นักวิเคราะห์ระบบ. */
  position: string | null;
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
  /** null = ยังไม่ประกาศผล (ไม่มีคะแนน), undefined = server เก่า */
  results_released_at?: string | null;
  closed_at?: string | null;
  /**
   * Semester of the assignment's start date. When no semester covers that date
   * the nearest one is used and `is_estimated` is true; null when there are no semesters.
   */
  term: { academic_year: number; semester: string; is_estimated: boolean } | null;
  /** Series the assignment is a round of; null = a stand-alone assignment. */
  series?: ReportSeriesDto | null;
  course: ReportCourseDto;
  targets: ReportTargetDto[];
  matches: ReportMatchDto[];
  results: ReportResultDto[];
}

export interface ScoreReportDto {
  generated_at: string;
  assignments: ReportAssignmentDto[];
}

/** One evaluated student / group in every round of a series — `GET /view-score/series/:id/targets/:entityId`. */
export interface SeriesTargetReportDto extends ScoreReportDto {
  /** Score per rubric criterion of each graded round, in rubric order. */
  round_criteria: { assignment_id: string; criteria: { label: string; score: number | null; max_score: number | null }[] }[];
}

// --- Score-report read model (my-scores / view-scores pages) ---------------

/**
 * Score-report read model shared by the score pages (my-scores, view-scores).
 *
 * The shape follows the Prisma relations:
 * evaluation_assignments -> assignment_matches -> evaluation_tasks
 * -> evaluation_responses, while per-target summaries come from
 * evaluation_results. API DTOs are adapted to it in `myScore.model` /
 * `viewScore.model`.
 */
export type EvaluationType = 'SELF' | 'PEER' | 'ADVISOR' | 'COMMITTEE';
export type TargetType = 'STUDENT' | 'GROUP';
export type AssignmentStatusCode = 'SCHEDULED' | 'ACTIVE' | 'CLOSED';
export type TaskStatusCode = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface StatusRef {
  id: string;
  code: string;
  name: string;
}

export interface FacultyRef {
  id: string;
  code: string;
  name: string;
}

export interface CourseRef {
  id: string;
  status_id: string;
  department_id: string;
  course_code: string;
  name: string;
  assessment_type: 'INDIVIDUAL' | 'GROUP' | 'BOTH';
  department: {
    id: string;
    faculty_id: string;
    code: string;
    name: string;
    faculty: FacultyRef;
  };
}

export interface UserRef {
  id: string;
  username: string;
  name: string;
  profile_url: string | null;
}

export interface AssignmentTargetReport {
  /** assignment_targets.id */
  id: string;
  assignment_id: string;
  target_type: TargetType;
  student_id: string | null;
  group_id: string | null;
  /** Stable entity id used to find the same student/group across assignments. */
  entity_id: string;
  name: string;
  code: string;
  user_id: string | null;
  member_user_ids: string[];
  /** Team members in this course (groups only; `/view-score/*`). */
  members?: ReportMemberDto[];
}

export interface ReportField {
  id: string;
  label: string;
  type: 'TEXT' | 'NUMBER' | 'CHOICE' | 'MULTIPLE_CHOICE' | 'BOOLEAN' | 'DATE' | 'DATETIME';
  unit?: string;
  options?: { id: string; label: string }[];
}

/** Report DTO joining response values with field and option metadata. */
export interface ReportAnswer {
  field_id: string;
  value: string | number | boolean | string[] | null;
}

export function isSubmitted(response: EvaluationResponseReport | null | undefined): response is EvaluationResponseReport {
  return response?.status.code === 'SUBMITTED';
}

export function resultStateFor(result: EvaluationResultReport | undefined, submitted: number, total: number) {
  if (result?.is_passed === true) return 'PASSED';
  if (result?.is_passed === false) return 'FAILED';
  if (submitted > 0 && submitted === total) return 'COMPLETED';
  if (submitted > 0) return 'PARTIAL';
  return 'PENDING';
}

export function answerText(field: ReportField, value: ReportAnswer['value']): string {
  if (value == null || value === '') return 'ไม่ได้ตอบ';
  const label = (id: string) => field.options?.find((option) => option.id === id)?.label ?? id;
  if (Array.isArray(value)) return value.length ? value.map(label).join(', ') : 'ไม่ได้เลือก';
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่ใช่';
  if (field.type === 'CHOICE') return label(String(value));
  // textarea answers arrive as HTML (e.g. <p>Hello</p>) — show what the evaluator wrote
  return plainText(String(value)) + (field.unit ? ' ' + field.unit : '');
}

export interface EvaluationResponseReport {
  /** evaluation_responses.id */
  id: string;
  status: StatusRef;
  evaluation_task_id: string;
  attempt_no: number;
  answers: ReportAnswer[];
  started_at: string | null;
  submitted_at: string | null;
  total_score: number | null;
  max_score: number | null;
  score_percent: number | null;
  is_passed: boolean | null;
}

/** One submitted attempt of an evaluator's form. */
export interface ResponseAttempt {
  attempt_no: number;
  submitted_at: string;
  score_percent: number | null;
}

export interface AssignmentMatchReport {
  /** assignment_matches.id */
  id: string;
  assignment_id: string;
  assignment_evaluator_id: string;
  assignment_target_id: string;
  evaluator: {
    id: string;
    assignment_id: string;
    user_id: string;
    user: UserRef;
  };
  task: {
    /** evaluation_tasks.id */
    id: string;
    status: StatusRef;
    assignment_match_id: string;
    started_at: string | null;
    completed_at: string | null;
    latest_response: EvaluationResponseReport | null;
    /** Every submitted attempt, oldest first — only when the source provides it (sample data); the latest one counts. */
    attempts?: ResponseAttempt[];
  };
}

export interface EvaluationResultReport {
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

export interface EvaluationAssignmentReport {
  /** evaluation_assignments fields */
  id: string;
  status: StatusRef;
  form_version_id: string;
  has_scoring: boolean;
  /** Pass mark (%) — set by the API adapters; absent in the old fixtures. */
  pass_threshold?: number | null;
  /** Series round info from `/view-score/*`; absent in the sample data. */
  series?: ReportSeriesDto | null;
  fields: ReportField[];
  course_id: string;
  title: string;
  description: string;
  evaluation_type: EvaluationType;
  start_at: string;
  due_at: string;
  is_anonymous: boolean;
  can_resubmit: boolean;
  max_attempts: number;
  /** null = ยังไม่ประกาศผล (ไม่มีคะแนน), undefined = server เก่า */
  results_released_at?: string | null;
  closed_at?: string | null;
  course: CourseRef;
  targets: AssignmentTargetReport[];
  matches: AssignmentMatchReport[];
  results: EvaluationResultReport[];
}

export interface ReportTargetOption {
  entityId: string;
  type: TargetType;
  name: string;
  code: string;
  userId: string | null;
  memberUserIds: string[];
}

/** From `config/domain/evaluationTypes.config.json` — the one place type colours are set. */
export const EVALUATION_TYPE_META: Record<EvaluationType, { label: string; color: string }> = evaluationTypesConfig;

/** Label + colour for an evaluation type, with a neutral fallback for unknown codes. */
export function evaluationTypeMeta(type: string): { label: string; color: string } {
  return EVALUATION_TYPE_META[type as EvaluationType] ?? { label: type, color: ACCENT.slate };
}

/** Name to show for an evaluator — anonymous assignments never reveal who scored. */
export function evaluatorName(assignment: EvaluationAssignmentReport, match: AssignmentMatchReport, index: number): string {
  return assignment.is_anonymous || !match.evaluator.user.name ? `ผู้ประเมินคนที่ ${index + 1}` : match.evaluator.user.name;
}

export const ASSIGNMENT_STATUS_META: Record<AssignmentStatusCode, { label: string; color: string }> = {
  SCHEDULED: { label: 'ตั้งเวลาไว้', color: STATUS_COLORS.status.SCHEDULED },
  ACTIVE: { label: 'กำลังดำเนินการ', color: STATUS_COLORS.status.IN_PROGRESS },
  CLOSED: { label: 'ปิดแล้ว', color: STATUS_COLORS.status.CLOSED },
};

export const EVALUATION_TYPES = Object.keys(EVALUATION_TYPE_META) as EvaluationType[];

export function targetInAssignment(assignment: EvaluationAssignmentReport, entityId: string): AssignmentTargetReport | undefined {
  return assignment.targets.find((target) => target.entity_id === entityId);
}

/** `/view-score/*` assignment → the report shape the score pages render (evaluation / assessment type narrowed to the known codes). */
export function fromReportAssignment(dto: ReportAssignmentDto): EvaluationAssignmentReport {
  return {
    ...dto,
    evaluation_type: dto.evaluation_type.toUpperCase() as EvaluationType,
    course: { ...dto.course, assessment_type: dto.course.assessment_type.toUpperCase() as EvaluationAssignmentReport['course']['assessment_type'] },
  };
}
