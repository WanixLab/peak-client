import type { RefDto } from './api.model';
import type { MyEvaluationsDto } from './myEvaluation.model';
/**
 * Evaluator-assignment contracts — `/evaluator-assignment`.
 *
 * Used by the "new assignment" wizard: the form + rubric options (step 1), the
 * evaluator / target candidates of a course (step 2), and the create call.
 */

import type { AssignmentStatus, EvalType } from '@/data/formManagement';

export interface AssignmentCriterionOptionDto {
  id: string;
  label: string;
  /** Scorable form field the criterion is mapped to; `null` = unmapped. */
  field_id: string | null;
}

export interface AssignmentRubricOptionDto {
  id: string;
  name: string;
  /** Usually `weighted` | `average` | `sum`. */
  formula_type: string;
  /** `FIELD` = scored from the answers, `LEVEL` = the evaluator picks a level. */
  scoring_mode: 'FIELD' | 'LEVEL';
  pass_threshold: number | null;
  criteria: AssignmentCriterionOptionDto[];
}

/** A form with its latest published version and that version's usable rubrics. */
export interface AssignmentFormOptionDto {
  id: string;
  form_version_id: string;
  name: string;
  scorable_field_count: number;
  rubrics: AssignmentRubricOptionDto[];
}

export interface AssignmentEvaluatorCandidateDto {
  /** ประเภทผู้ใช้ (กลุ่ม = null) ใช้ทำสี avatar */
  user_type?: RefDto | null;
  /** `users.id` */
  id: string;
  name: string;
  /** Profile picture URL; `null`/missing = show initials. */
  profile_url?: string | null;
  /** Tasks this evaluator already submitted (assignment detail only). */
  submitted_count?: number;
}

/** user = ผู้ใช้ในรายวิชาที่ไม่ใช่นักศึกษา */
export type AssignmentTargetType = 'student' | 'group' | 'user';

export interface AssignmentTargetCandidateDto {
  profile_url?: string | null;
  /** ประเภทผู้ใช้ (กลุ่ม = null) ใช้ทำสี avatar */
  user_type?: RefDto | null;
  type: AssignmentTargetType;
  /** `students.id` or `groups.id` */
  id: string;
  name: string;
  /** Student code; `null` for groups. */
  code: string | null;
  /** Tasks already submitted for this target (assignment detail only). */
  submitted_count?: number;
}

export interface AssignmentCandidatesDto {
  evaluators: AssignmentEvaluatorCandidateDto[];
  targets: AssignmentTargetCandidateDto[];
}

export interface CreateEvaluatorAssignmentInput {
  title: string;
  description?: string;
  evaluation_type: EvalType;
  course_id: string;
  form_version_id: string;
  rubric_id: string;
  evaluator_user_ids: string[];
  targets: { type: AssignmentTargetType; id: string }[];
  /** Only when evaluators divide the criteria; must cover every criterion once. */
  topic_split?: { evaluator_user_id: string; rubric_criteria_ids: string[] }[];
  /** ISO date-time */
  start_at: string;
  /** ISO date-time */
  due_at: string;
  is_anonymous: boolean;
  can_resubmit: boolean;
  max_attempts: number;
  /** Series this assignment is a round of; `null` removes it from its series. Omit on update to keep. */
  series_id?: string | null;
  /** Round in the series — required with `series_id`, unique within it. */
  round_no?: number | null;
  /** Weight of this round in the series total; `null` = 1. */
  weight?: number | null;
}

export interface CreatedEvaluatorAssignmentDto {
  id: string;
  title: string;
  status: 'scheduled' | 'active' | 'closed';
  task_count: number;
}

/** One assignment in the `/evaluator-assignment` list — feeds the card and detail dialog. */
export interface EvaluatorAssignmentDto {
  id: string;
  title: string;
  description: string | null;
  evaluation_type: EvalType;
  /** Computed by the server from `start_at` / `due_at`. */
  status: AssignmentStatus;
  /** Thai wall-clock time sent as ISO — read it with `serverDate`. */
  start_at: string;
  due_at: string;
  is_anonymous: boolean;
  can_resubmit: boolean;
  max_attempts: number;
  /** Series this assignment is a round of; `null` = standalone. */
  series: {
    id: string;
    code: string;
    name: string;
    /** Planned number of rounds; `null` = open-ended. */
    total_rounds?: number | null;
    /** Rounds created so far. */
    round_count?: number;
    /** Rounds that already have a score. */
    scored_round_count?: number;
  } | null;
  round_no: number | null;
  weight: number | null;
  course: { id: string; course_code: string; name: string };
  form: { id: string; name: string };
  /** Read from the criteria given to evaluators; `null` if none. */
  rubric: { id: string; name: string; formula_type: string; pass_threshold: number | null } | null;
  evaluators: AssignmentEvaluatorCandidateDto[];
  targets: AssignmentTargetCandidateDto[];
  /** Only evaluators who got part of the topics; everyone else scores every topic. */
  topic_split: { evaluator_user_id: string; evaluator_name: string; topics: string[] }[];
  task_count: number;
  submitted_count: number;
  /** Targets that already have a score. */
  scored_target_count?: number;
}

/** One target's row in `GET /evaluator-assignment/:id/results`. */
/** One target's result plus every evaluator's latest submitted answers (presentation view). */
export interface AssignmentTargetEvaluationsDto extends AssignmentResultRowDto {
  /** `true` = evaluator names are replaced by the server. */
  is_anonymous: boolean;
  evaluations: MyEvaluationsDto;
}

export interface AssignmentResultRowDto {
  target: AssignmentTargetCandidateDto;
  task_count: number;
  submitted_count: number;
  result: {
    final_score: number | null;
    max_score: number | null;
    score_percent: number | null;
    is_passed: boolean | null;
    evaluator_count: number;
    calculated_at: string | null;
    details: Array<{
      rubric_criteria_id: string;
      label: string;
      score: number | null;
      max_score: number | null;
      weight: number | null;
    }>;
  } | null;
}
