import { versionToDraft } from '@/components/form-management/builder/formDraftAdapter';
import { isNumericField } from '@/components/form-management/builder/formBuilder';
import { EVAL_TYPE_META, type EvalType } from '@/data/formManagement';
import { hasAnswer, sectionAnswers, type EvaluationTask, type LevelCriterion } from '@/data/myEvaluations';
import type {
  FormDraft,
  MyEvaluationFormVersionDto,
  MyEvaluationTaskDto,
  MyEvaluationValueDto,
  LevelScoreDto,
  ResponseValueInput,
} from '@/models';
import { ACCENT } from '@/theme/accents';

/**
 * Server keeps Thai wall-clock time and sends it as ISO with `Z`; read it as
 * local time (like `formatIsoDateTime`) and return a real ISO instant.
 */
const toIso = (value: string) => new Date(value.replace(/Z$/, '')).toISOString();

const CHOICE_TYPES = ['radio', 'dropdown', 'checkbox'];

/** Stored values (by field id) → renderer answers (`section_<n>` / field_code). */
export function toAnswers(draft: FormDraft, values: MyEvaluationValueDto[]): Record<string, unknown> {
  const byField = new Map(values.map((value) => [value.field_id, value]));
  const answers: Record<string, unknown> = {};
  draft.sections.forEach((section, index) => {
    const part: Record<string, unknown> = {};
    section.fields.forEach((field) => {
      const value = byField.get(field.id);
      if (!value) return;
      const chosen = field.options.filter((option) => value.option_ids.includes(option.id)).map((option) => option.value);
      if (field.field_type === 'checkbox') part[field.field_code] = chosen;
      else if (CHOICE_TYPES.includes(field.field_type)) { if (chosen[0] !== undefined) part[field.field_code] = chosen[0]; }
      else if (field.field_type === 'yes_no') { if (value.value_boolean !== null) part[field.field_code] = value.value_boolean; }
      else if (isNumericField(field.field_type)) {
        // ดาว/สเกลตัวเลขถูกเก็บเป็น value_text ("5.5") — แปลงกลับเป็นตัวเลขให้ widget และ validation ใช้ได้
        const numeric = value.value_number ?? (value.value_text !== null && value.value_text.trim() !== '' ? Number(value.value_text) : null);
        if (numeric !== null && Number.isFinite(numeric)) part[field.field_code] = numeric;
      }
      else if (value.value_text !== null) part[field.field_code] = value.value_text;
    });
    if (Object.keys(part).length) answers[`section_${index + 1}`] = part;
  });
  return answers;
}

/** Renderer answers → values to save; unanswered fields are left out. */
export function toResponseValues(draft: FormDraft, answers: Record<string, unknown>): ResponseValueInput[] {
  return draft.sections.flatMap((section, index) => {
    const values = sectionAnswers(answers, index);
    return section.fields.flatMap((field): ResponseValueInput[] => {
      const answer = values[field.field_code];
      if (!hasAnswer(answer)) return [];
      if (CHOICE_TYPES.includes(field.field_type)) {
        const picked = Array.isArray(answer) ? answer : [answer];
        const option_ids = field.options.filter((option) => picked.includes(option.value)).map((option) => option.id);
        return option_ids.length ? [{ field_id: field.id, option_ids }] : [];
      }
      if (field.field_type === 'yes_no') return [{ field_id: field.id, value_boolean: Boolean(answer) }];
      if (field.field_type === 'number') return [{ field_id: field.id, value_number: Number(answer) }];
      return [{ field_id: field.id, value_text: String(answer) }];
    });
  });
}

/** The task's `LEVEL` criteria, in rubric order, with levels low → high. */
function levelCriteriaOf(dto: MyEvaluationTaskDto, version: MyEvaluationFormVersionDto): LevelCriterion[] {
  const wanted = new Set(dto.level_criteria_ids ?? []);
  if (!wanted.size) return [];
  return (version.rubrics ?? [])
    .flatMap((rubric) => rubric.rubric_criteria)
    .filter((criterion) => wanted.has(criterion.id))
    .map((criterion) => ({
      id: criterion.id,
      label: criterion.label,
      description: criterion.description,
      levels: [...criterion.rubric_levels]
        .sort((a, b) => Number(a.score) - Number(b.score) || a.level_no - b.level_no)
        .map((level) => ({ id: level.id, level_no: level.level_no, label: level.label, description: level.description, score: Number(level.score) })),
    }));
}

/** Picked levels (by criterion id) → payload; only the task's own criteria are sent. */
export function toLevelScores(task: EvaluationTask, picks: Record<string, string>): LevelScoreDto[] {
  return task.level_criteria.flatMap((criterion) =>
    picks[criterion.id] ? [{ rubric_criteria_id: criterion.id, rubric_level_id: picks[criterion.id] }] : []);
}

/** API task + its form version → the card / workspace task. `null` if the schema is missing. */
export function toEvaluationTask(
  dto: MyEvaluationTaskDto,
  versions: Map<string, MyEvaluationFormVersionDto>,
): EvaluationTask | null {
  const version = versions.get(dto.assignment.form_version.id);
  if (!version) return null;
  const full = versionToDraft({ ...version.forms, department_id: null, form_category_id: null, tags: [] }, version);
  // แบ่งหัวข้อ: ซ่อนช่องที่เป็นหัวข้อของผู้ประเมินคนอื่น
  const hidden = new Set(dto.hidden_field_ids);
  const draft: FormDraft = {
    ...full,
    sections: full.sections
      .map((section) => ({ ...section, fields: section.fields.filter((field) => !hidden.has(field.id)) }))
      .filter((section) => section.fields.length > 0),
  };
  const questions = draft.sections.reduce((sum, section) => sum + section.fields.length, 0);
  // สีการ์ดตามประเภทการประเมิน (กรรมการ = เขียว, ที่ปรึกษา = ฟ้า, …)
  const typeMeta = EVAL_TYPE_META[dto.assignment.evaluation_type as EvalType] ?? { label: dto.assignment.evaluation_type, color: ACCENT.violet };

  return {
    id: dto.id,
    assignment_match_id: dto.assignment_match_id,
    assignment: {
      title: dto.assignment.title,
      course: dto.assignment.course,
      start_at: toIso(dto.assignment.start_at),
      // ปิดรับการประเมินก่อนกำหนด -> ถือว่าครบกำหนดตั้งแต่ตอนปิด (หน้าจอแสดง "ปิดรับแล้ว" ด้วยตรรกะเดิม)
      due_at: toIso(
        dto.assignment.closed_at && dto.assignment.closed_at < dto.assignment.due_at
          ? dto.assignment.closed_at
          : dto.assignment.due_at,
      ),
      form_version: { ...dto.assignment.form_version, draft },
      can_resubmit: dto.assignment.can_resubmit,
      max_attempts: dto.assignment.max_attempts,
    },
    category: typeMeta.label,
    color: typeMeta.color,
    // ประมาณ 30 วินาทีต่อคำถาม
    minutes: Math.max(1, Math.round(questions / 2)),
    target: dto.target,
    evaluator_name: dto.evaluator.name,
    evaluator_profile_url: dto.evaluator.profile_url ?? null,
    evaluator_user_type_code: dto.evaluator.user_type_code ?? null,
    submitted_count: dto.submitted_count ?? 0,
    is_mine: dto.is_mine,
    level_criteria: levelCriteriaOf(dto, version),
    response: {
      attempt_no: dto.response?.attempt_no ?? 1,
      submitted_at: dto.response?.submitted_at ? toIso(dto.response.submitted_at) : null,
      saved_at: dto.response?.saved_at ? toIso(dto.response.saved_at) : null,
      answers: toAnswers(draft, dto.response?.values ?? []),
      level_scores: Object.fromEntries((dto.response?.level_scores ?? []).map((item) => [item.rubric_criteria_id, item.rubric_level_id])),
    },
  };
}
