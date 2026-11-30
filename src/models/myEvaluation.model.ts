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

/** The level an evaluator picked for one `LEVEL` rubric criterion. */
export interface LevelScoreDto {
  rubric_criteria_id: string;
  rubric_level_id: string;
}

/** A member of a group target, as shown to the evaluator. */
export interface MyEvaluationTargetMemberDto {
  user_id: string;
  /** Student code (empty when the member is not a student). */
  code: string;
  name: string;
  /** Role in the group (user_types.code), e.g. LEADER / MEMBER. */
  role: string;
  role_name: string;
  position: string | null;
}

export interface MyEvaluationTaskDto {
  /** `evaluation_tasks.id` */
  id: string;
  assignment_match_id: string;
  assignment: {
    id: string;
    title: string;
    evaluation_type: string;
    /** `CODE name` */
    course: string;
    /** Thai wall-clock time sent as ISO with `Z`. */
    start_at: string;
    due_at: string;
    can_resubmit: boolean;
    max_attempts: number;
    /** ผู้ดูแลปิดรับการประเมินแล้ว = ส่ง/แก้ไม่ได้ (server เก่าไม่ส่งมา) */
    closed_at?: string | null;
    form_version: { id: string; name: string; version_no: number };
  };
  target: {
    type: 'student' | 'group' | 'user';
    code: string;
    name: string;
    /** Group members in the assignment's course (group targets only; leader first). */
    members?: MyEvaluationTargetMemberDto[];
    /** Student's profile image / user type (student targets only). */
    profile_url?: string | null;
    user_type_code?: string;
  };
  evaluator: { id: string; name: string; profile_url?: string | null; user_type_code?: string };
  /** How many times this task has been submitted (resubmission allowed while < max_attempts). */
  submitted_count: number;
  /** Whether the signed-in user is this task's evaluator — only then can they answer it. */
  is_mine: boolean;
  /** Fields owned by other evaluators when topics are split — not shown. */
  hidden_field_ids: string[];
  /** `LEVEL` criteria the evaluator rates by picking a level; empty = scored from the answers. */
  level_criteria_ids: string[];
  /** Latest answers; `null` when the task has not been started. */
  response: {
    attempt_no: number;
    submitted_at: string | null;
    saved_at: string | null;
    values: MyEvaluationValueDto[];
    level_scores: LevelScoreDto[];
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
  /** Picked levels of the `LEVEL` criteria; submitting requires one per criterion. */
  level_scores?: LevelScoreDto[];
  /** `true` submits; `false` saves a draft. */
  submit: boolean;
}
