/**
 * My-evaluations contracts — `/evaluation/my-tasks`.
 *
 * The tasks the signed-in user has to evaluate (admins see everyone's), their
 * latest answers, and the full schema of every form version those tasks use.
 */

import type { FormVersionDetailDto } from './formManagement.model';

export interface MyEvaluationValueDto {
  /** `form_fields.id` */
  field_id: string;
  value_text: string | null;
  value_number: number | null;
  value_boolean: boolean | null;
  /** Chosen `form_field_options.id` (radio / dropdown / checkbox). */
  option_ids: string[];
}

export interface MyEvaluationTaskDto {
  /** `evaluation_tasks.id` */
  id: string;
  assignment_match_id: string;
  assignment: {
    id: string;
    title: string;
    evaluation_type: string;
    /** `CODE · name` */
    course: string;
    /** Thai wall-clock time sent as ISO with `Z`. */
    start_at: string;
    due_at: string;
    can_resubmit: boolean;
    max_attempts: number;
    form_version: { id: string; name: string; version_no: number };
  };
  target: { type: 'student' | 'group'; code: string; name: string };
  evaluator: { id: string; name: string };
  /** Whether the signed-in user is this task's evaluator — only then can they answer it. */
  is_mine: boolean;
  /** Fields owned by other evaluators when topics are split — not shown. */
  hidden_field_ids: string[];
  /** Latest answers; `null` when the task has not been started. */
  response: {
    attempt_no: number;
    submitted_at: string | null;
    saved_at: string | null;
    values: MyEvaluationValueDto[];
  } | null;
}

/** Same schema as `GET /form-builder/versions/:id`, plus the form description. */
export type MyEvaluationFormVersionDto = FormVersionDetailDto & {
  forms: FormVersionDetailDto['forms'] & { description: string | null };
};

export interface MyEvaluationsDto {
  tasks: MyEvaluationTaskDto[];
  form_versions: MyEvaluationFormVersionDto[];
}

export interface ResponseValueInput {
  field_id: string;
  value_text?: string;
  value_number?: number;
  value_boolean?: boolean;
  option_ids?: string[];
}

export interface SaveMyEvaluationResponseInput {
  values: ResponseValueInput[];
  /** `true` submits; `false` saves a draft. */
  submit: boolean;
}
