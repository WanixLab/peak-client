import type { MyEvaluationsDto } from './myEvaluation.model';
/**
 * Evaluation-history contracts — `/evaluation/history`.
 *
 * One row per submitted evaluation task. Defaults to the user's own submissions;
 * admins (ADMIN / SYSTEM_MANAGER) may pass `scope: 'all'` to see everyone's.
 */

export interface EvaluationHistoryItemDto {
  /** `evaluation_tasks.id` — answers load via `/evaluation/my-evaluations/:id` and show inline on `/evaluation/history/view/:id`. */
  id: string;
  /** Thai wall-clock time sent as ISO with `Z`. */
  submitted_at: string;
  attempt_no: number;
  assignment_id: string;
  assignment_title: string;
  evaluation_type: string;
  /** `CODE name` */
  course: string;
  form_name: string;
  form_version_no: number;
  evaluator: { id: string; name: string; profile_url?: string | null; user_type_code?: string | null };
  is_mine: boolean;
  target: { type: 'student' | 'group' | 'user'; code: string; name: string };
  answered_count: number;
  /** From the submitted answers on scored fields; `null` when the form has none. */
  score: { raw: number; max: number; percent: number } | null;
}

export interface EvaluationHistorySummary {
  total: number;
  assignments: number;
  targets: number;
  evaluators: number;
}

export interface EvaluationHistoryResult {
  items: EvaluationHistoryItemDto[];
  total_count: number;
  summary: EvaluationHistorySummary;
  /** ผู้ใช้ขอดูของทุกคนได้ (ADMIN / SYSTEM_MANAGER) */
  can_see_all: boolean;
}

export interface EvaluationHistoryAttemptDto {
  attempt_no: number;
  submitted_at: string;
  score: EvaluationHistoryItemDto['score'];
}

/** GET /evaluation/history/:id/detail — answers of the chosen attempt + context for reviewing results. */
export interface EvaluationHistoryDetailDto {
  /** The chosen attempt as a history row. */
  item: EvaluationHistoryItemDto;
  /** Same shape as GET /evaluation/my-tasks/:id; `response` is the chosen attempt. */
  evaluation: MyEvaluationsDto;
  /** Every submitted attempt, first to last. */
  attempts: EvaluationHistoryAttemptDto[];
  /** Score per scored field of the chosen attempt (key = form field id). */
  field_scores: { field_id: string; raw: number; max: number }[];
  /** Latest submission of every evaluator of the same target in this assignment (includes this one). */
  peers: EvaluationHistoryItemDto[];
}

export interface EvaluationHistoryQuery {
  page?: number;
  page_size?: number;
  keyword?: string;
  evaluation_type?: string;
  /** ISO 8601 */
  from?: string;
  to?: string;
  sort_by?: 'submitted_at' | 'assignment_title' | 'evaluator' | 'evaluation_type';
  sort_order?: 'asc' | 'desc';
  /** mine (ค่าเริ่มต้น) หรือ all — all ใช้ได้เฉพาะผู้ดูแลระบบ */
  scope?: 'mine' | 'all';
}
