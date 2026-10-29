import { resolveConditions } from '@/components/form-management/conditionalLogic';
import type { FormDraft } from '@/models';

/**
 * One evaluation task, ready for the card and the workspace.
 * Built from `/evaluation/my-tasks` by `toEvaluationTask`. Answers use the form
 * renderer's keys: `answers[section_<n>][field_code]`.
 */
export interface EvaluationTask {
  id: string;
  assignment_match_id: string;
  assignment: {
    title: string;
    course: string;
    /** Real ISO instants (already converted from the server's Thai wall-clock time). */
    start_at: string;
    due_at: string;
    form_version: { id: string; name: string; version_no: number; draft: FormDraft };
    can_resubmit: boolean;
    max_attempts: number;
  };
  category: string;
  color: string;
  minutes: number;
  target: { type: 'group' | 'student'; code: string; name: string };
  evaluator_name: string;
  /** `false` = the user is not this task's evaluator (admin view) — read-only. */
  is_mine: boolean;
  response: {
    attempt_no: number;
    submitted_at: string | null;
    saved_at: string | null;
    answers: Record<string, unknown>;
  };
}

export function hasAnswer(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return typeof value === 'number' ? Number.isFinite(value) : typeof value === 'boolean';
}

export function sectionAnswers(answers: Record<string, unknown>, index: number): Record<string, unknown> {
  const value = answers[`section_${index + 1}`];
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function answerProgress(draft: FormDraft, answers: Record<string, unknown>) {
  const states = resolveConditions(draft, answers);
  let answered = 0;
  let total = 0;
  let required = 0;
  let requiredAnswered = 0;
  draft.sections.forEach((part, index) => {
    const values = sectionAnswers(answers, index);
    part.fields.forEach((item) => {
      const state = states.get(item.field_code)!;
      if (!state.visible || !state.enabled) return;
      total++;
      const filled = hasAnswer(values[item.field_code]);
      if (filled) answered++;
      if (item.is_required) { required++; if (filled) requiredAnswered++; }
    });
  });
  return { answered, total, required, requiredAnswered };
}

export function statusOf(task: EvaluationTask) {
  if (task.response.submitted_at) return 'submitted';
  return task.response.saved_at || answerProgress(task.assignment.form_version.draft, task.response.answers).answered ? 'draft' : 'pending';
}

export function scheduleOf(task: EvaluationTask, now: number) {
  if (now < Date.parse(task.assignment.start_at)) return 'upcoming';
  if (now > Date.parse(task.assignment.due_at)) return 'closed';
  return 'open';
}

export const EVALUATIONS_PATH = '/evaluation/my-evaluations';
export const evaluationDate = (value: string) => new Intl.DateTimeFormat('th-TH', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok',
}).format(new Date(value));
