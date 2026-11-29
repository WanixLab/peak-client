import { resolveConditions } from '@/components/form-management/conditionalLogic';
import type { FormDraft, MyEvaluationTargetMemberDto } from '@/models';

/**
 * One evaluation task, ready for the card and the workspace.
 * Built from `/evaluation/my-tasks` by `toEvaluationTask`. Answers use the form
 * renderer's keys: `answers[section_<n>][field_code]`.
 */
/** A `LEVEL` rubric criterion the evaluator rates by picking one level. */
export interface LevelCriterion {
  id: string;
  label: string;
  description: string | null;
  levels: Array<{ id: string; level_no: number; label: string; description: string | null; score: number }>;
}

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
  target: { type: 'group' | 'student' | 'user'; code: string; name: string; members?: MyEvaluationTargetMemberDto[]; profile_url?: string | null; user_type_code?: string };
  evaluator_name: string;
  evaluator_profile_url: string | null;
  evaluator_user_type_code: string | null;
  /** Times this task has been submitted; a draft with submitted_count > 0 is a resubmission in progress. */
  submitted_count: number;
  /** `false` = the user is not this task's evaluator (admin view) — read-only. */
  is_mine: boolean;
  /** Criteria scored by picking a level; empty when the rubric scores from the answers. */
  level_criteria: LevelCriterion[];
  response: {
    attempt_no: number;
    submitted_at: string | null;
    saved_at: string | null;
    answers: Record<string, unknown>;
    /** Picked level id by criterion id. */
    level_scores: Record<string, string>;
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

/**
 * ความคืบหน้า (0–100) ของการประเมิน 1 งาน
 *  - ส่งแล้ว = 100 เสมอ
 *  - มีข้อบังคับ = ข้อบังคับที่ตอบแล้ว / ข้อบังคับทั้งหมด
 *  - ไม่มีข้อบังคับเลย = ข้อที่ตอบแล้ว / ทุกข้อที่แสดงอยู่
 * ข้อที่ยังไม่ได้ให้คะแนนจะถูกเตือนอีกครั้งตอนกดส่ง (ดู unscoredFields)
 */
export function progressPercent(progress: ReturnType<typeof answerProgress>, submitted: boolean): number {
  if (submitted) return 100;
  if (progress.required) return Math.round((progress.requiredAnswered / progress.required) * 100);
  return progress.total ? Math.round((progress.answered / progress.total) * 100) : 100;
}

/** ข้อที่ให้คะแนนได้ (เปิดคิดคะแนน) และแสดงอยู่ แต่ยังไม่ได้ตอบ — ใช้เตือนก่อนส่ง */
export function unscoredFields(draft: FormDraft, answers: Record<string, unknown>) {
  const states = resolveConditions(draft, answers);
  return draft.sections.flatMap((part, section) => {
    const values = sectionAnswers(answers, section);
    return part.fields.flatMap((item) => {
      const state = states.get(item.field_code)!;
      if (!state.visible || !state.enabled || !item.scoring?.enabled) return [];
      return hasAnswer(values[item.field_code]) ? [] : [{ section, label: item.label }];
    });
  });
}

export function statusOf(task: EvaluationTask) {
  // ร่างของการส่งซ้ำ: งานยังนับว่าส่งแล้วด้วยคำตอบครั้งก่อน
  if (task.response.submitted_at || task.submitted_count > 0) return 'submitted';
  return task.response.saved_at || answerProgress(task.assignment.form_version.draft, task.response.answers).answered ? 'draft' : 'pending';
}

export function scheduleOf(task: EvaluationTask, now: number) {
  if (now < Date.parse(task.assignment.start_at)) return 'upcoming';
  if (now > Date.parse(task.assignment.due_at)) return 'closed';
  return 'open';
}

/** จำนวนครั้งที่ยังส่งซ้ำได้ (0 = ส่งซ้ำไม่ได้ / ยังไม่เคยส่ง) */
export function resubmitsLeft(task: EvaluationTask): number {
  if (!task.assignment.can_resubmit || task.submitted_count === 0) return 0;
  return Math.max(0, task.assignment.max_attempts - task.submitted_count);
}

/** แก้ไขและส่งใหม่ได้ไหม: เป็นผู้ประเมินเอง, ยังอยู่ในช่วงเปิด และยังเหลือจำนวนครั้ง */
export function canResubmit(task: EvaluationTask, now: number): boolean {
  return task.is_mine && scheduleOf(task, now) === 'open' && resubmitsLeft(task) > 0;
}

export const EVALUATIONS_PATH = '/evaluation/my-evaluations';
export const evaluationDate = (value: string) => new Intl.DateTimeFormat('th-TH', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok',
}).format(new Date(value));
