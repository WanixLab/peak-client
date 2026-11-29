/**
 * Evaluation-history contracts — `/evaluation/history`.
 *
 * One row per submitted evaluation task. Defaults to the user's own submissions;
 * admins (ADMIN / SYSTEM_MANAGER) may pass `scope: 'all'` to see everyone's.
 */

export interface EvaluationHistoryItemDto {
  /** `evaluation_tasks.id` — opens at `/evaluation/my-evaluations/:id` (read-only). */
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
  evaluator: { id: string; name: string };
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
