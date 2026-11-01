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
  /** `users.id` */
  id: string;
  name: string;
}

export type AssignmentTargetType = 'student' | 'group';

export interface AssignmentTargetCandidateDto {
  type: AssignmentTargetType;
  /** `students.id` or `groups.id` */
  id: string;
  name: string;
  /** Student code; `null` for groups. */
  code: string | null;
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
  series: { id: string; code: string; name: string } | null;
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
}
