import { resolveConditions } from '@/components/form-management/conditionalLogic';
import { isNumericField } from '@/components/form-management/builder/formBuilder';
import { hasAnswer, sectionAnswers, type LevelCriterion } from '@/data/myEvaluations';
import type { BuilderFieldDraft, FormDraft } from '@/models';

/** One question on the projector view: the picked answer only, never the other choices. */
export interface PresentationItem {
  id: string;
  /** Position within its section; unset for a score + comment pair, which the form leaves unnumbered too. */
  number?: number;
  question: string;
  answered: boolean;
  /** Set only for questions answered with a score. */
  score?: number;
  maxScore?: number;
  /** Label of the picked choice or level; for a comment, the rich text HTML as the evaluator wrote it. */
  text?: string;
  /** Free-text answers are hidden until the evaluator chooses to show them. */
  isComment: boolean;
}

export interface PresentationSection {
  id: string;
  title: string;
  /** Whose answers these are; set when the view combines several evaluators. */
  byline?: string;
  /** Start on a new page instead of following the previous section. */
  pageBreak?: boolean;
  items: PresentationItem[];
}

/** Choice types that read as a scale even when the question does not count towards the score. */
const SCALE_TYPES = ['rating_scale', 'likert', 'emoji'];
const COMMENT_TYPES = ['text', 'textarea'];

function answerOf(field: BuilderFieldDraft, value: unknown): Pick<PresentationItem, 'score' | 'maxScore' | 'text'> {
  if (isNumericField(field.field_type)) return { score: Number(value), maxScore: field.max_value };
  if (COMMENT_TYPES.includes(field.field_type)) return { text: String(value) };
  if (field.field_type === 'date' || field.field_type === 'datetime') {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) return { text: String(value) };
    return { text: new Intl.DateTimeFormat('th-TH', { dateStyle: 'long', ...(field.field_type === 'datetime' && { timeStyle: 'short' }) }).format(date) };
  }
  if (field.field_type === 'checkbox') {
    const picked = Array.isArray(value) ? value : [];
    const chosen = field.options.filter((option) => picked.includes(option.value));
    const text = chosen.map((option) => option.label).join(', ');
    const max = field.scoring.max_score;
    if (!field.scoring.enabled || max === undefined) return { text };
    // รวมคะแนนทุกตัวเลือกแต่ไม่เกินคะแนนเต็ม เหมือนที่ server คิด
    return { text, score: Math.min(max, chosen.reduce((sum, option) => sum + (option.score ?? 0), 0)), maxScore: max };
  }
  const index = field.field_type === 'yes_no' ? (value ? 0 : 1) : field.options.findIndex((option) => option.value === value);
  const option = field.options[index];
  if (!option) return { text: field.field_type === 'yes_no' ? (value ? 'ใช่' : 'ไม่ใช่') : String(value) };
  if (!field.scoring.enabled && !SCALE_TYPES.includes(field.field_type)) return { text: option.label };
  // คะแนนเดียวกับที่ widget ในฟอร์มแสดง: คะแนนของตัวเลือก ถ้าไม่ได้ตั้งไว้ใช้ลำดับของตัวเลือก
  const scores = field.options.map((item, order) => item.score ?? order + 1);
  return { score: scores[index], maxScore: Math.max(...scores), text: option.label };
}

/** Visible questions in form order, then the criteria rated by picking a level. */
export function presentationSections(
  draft: FormDraft,
  answers: Record<string, unknown>,
  criteria: LevelCriterion[],
  levels: Record<string, string>,
): PresentationSection[] {
  const states = resolveConditions(draft, answers);
  const sections: PresentationSection[] = draft.sections.map((section, index) => {
    const values = sectionAnswers(answers, index);
    const name = `ส่วนที่ ${index + 1}`;
    const label = section.label.trim();
    // คู่ "คะแนน + ความคิดเห็น" นับเป็นข้อเดียวของส่วน จึงไม่มีเลขข้อ เหมือนในฟอร์ม
    const isPair = section.fields.length === 2 && section.fields[0].scoring.enabled && section.fields[1].field_type === 'textarea';
    let number = 0;
    return {
      id: section.id,
      title: label.startsWith('ส่วนที่') ? label : `${name} ${label}`.trim(),
      items: section.fields.flatMap((field) => {
        const state = states.get(field.field_code);
        if (!state?.visible || !state.enabled) return [];
        number += 1;
        const value = values[field.field_code];
        const answered = hasAnswer(value);
        return [{
          id: field.id,
          number: isPair ? undefined : number,
          question: field.label,
          answered,
          isComment: COMMENT_TYPES.includes(field.field_type),
          ...(answered && answerOf(field, value)),
        }];
      }),
    };
  });
  if (criteria.length) {
    sections.push({
      id: 'level-criteria',
      title: 'คะแนนตามเกณฑ์',
      items: criteria.map((criterion, index) => {
        const level = criterion.levels.find((item) => item.id === levels[criterion.id]);
        return {
          id: criterion.id,
          number: index + 1,
          question: criterion.label,
          answered: Boolean(level),
          isComment: false,
          ...(level && { score: level.score, maxScore: Math.max(...criterion.levels.map((item) => item.score)), text: level.label }),
        };
      }),
    });
  }
  return sections.filter((section) => section.items.length > 0);
}
