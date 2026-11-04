import type { SvgIconComponent } from '@mui/icons-material';
import FieldScoreIcon from '@mui/icons-material/FactCheckOutlined';
import LevelScoreIcon from '@mui/icons-material/LeaderboardOutlined';
import type { RubricDto, RubricFormulaType, RubricMetadataDto, RubricScoringMode } from '@/models';

/**
 * Shared vocabulary of the Rubric Config feature — the labels the UI puts on
 * each backend formula code, the fallback metadata used before
 * `GET /rubric/metadata` answers, and the small numeric helpers the page and
 * its dialogs both need.
 *
 * Kept next to the dialogs (not in the page) so `RubricConfigPage`,
 * `RubricDialog`, `CriterionDialog` and `LevelDialog` all read the same
 * definitions instead of each restating them.
 */

export const FORMULA_LABEL: Record<RubricFormulaType, string> = {
  sum: 'ผลรวมคะแนน',
  average: 'ค่าเฉลี่ยคะแนน',
  weighted_sum: 'ผลรวมถ่วงน้ำหนัก',
  weighted_average: 'ค่าเฉลี่ยถ่วงน้ำหนัก',
};

export const FORMULA_HELP: Record<RubricFormulaType, string> = {
  sum: 'นำคะแนนที่ได้จากทุกหัวข้อมาบวกกัน โดยไม่ใช้น้ำหนัก',
  average: 'นำคะแนนทุกหัวข้อมารวมแล้วหารด้วยจำนวนหัวข้อ โดยไม่ใช้น้ำหนัก',
  weighted_sum: 'นำคะแนนแต่ละหัวข้อมาคิดตามน้ำหนักแล้วรวม เหมาะเมื่อน้ำหนักรวมครบ 100%',
  weighted_average: 'นำคะแนนมาคิดตามน้ำหนัก แล้วหารด้วยน้ำหนักรวม ผลลัพธ์ยังอยู่ในช่วงคะแนนเดิม',
};

/** The two ways a rubric can score — a rubric uses exactly one. */
export const SCORING_MODE_META: Record<RubricScoringMode, { label: string; short: string; description: string; Icon: SvgIconComponent }> = {
  FIELD: {
    label: 'คะแนนจากคำตอบในฟอร์ม',
    short: 'จากคำตอบ',
    description: 'ผู้ประเมินตอบคำถามในฟอร์ม ระบบคิดคะแนนจากคำตอบให้อัตโนมัติ แต่ละเกณฑ์ผูกกับคำถามที่มีคะแนน',
    Icon: FieldScoreIcon,
  },
  LEVEL: {
    label: 'ผู้ประเมินเลือกระดับคะแนน',
    short: 'เลือกระดับ',
    description: 'ผู้ประเมินเลือกระดับ (เช่น 1–5) ตามคำอธิบายของแต่ละเกณฑ์ คำตอบในฟอร์มไม่ถูกนำมาคิดคะแนน',
    Icon: LevelScoreIcon,
  },
};

/**
 * A server without the `scoring_mode` column sends none — infer it the way
 * the server's backfill does: criteria bound to a field mean FIELD.
 */
export const scoringModeOf = (
  rubric: Pick<RubricDto, 'scoring_mode' | 'rubric_criteria'>,
): RubricScoringMode =>
  rubric.scoring_mode === 'FIELD' || rubric.scoring_mode === 'LEVEL'
    ? rubric.scoring_mode
    : (rubric.rubric_criteria ?? []).some((item) => item.field_id)
      ? 'FIELD'
      : 'LEVEL';

export const SCORING_TYPE_LABEL: Record<string, string> = {
  numeric: 'คะแนนตัวเลข',
  option: 'คะแนนตามคำตอบ',
  manual: 'กำหนดคะแนนเอง',
};

/** Fallback used until `getRubricMetadata()` answers, so the dialogs can open. */
export const DEFAULT_METADATA: RubricMetadataDto = {
  formula_types: ['sum', 'average', 'weighted_sum', 'weighted_average'],
  scoring_modes: ['FIELD', 'LEVEL'],
  level_templates: [
    { code: 'five_level', name: 'มาตรฐาน 5 ระดับ', level_count: 5 },
    { code: 'three_level', name: 'แบบย่อ 3 ระดับ', level_count: 3 },
  ],
};

/** Scores and weights arrive as strings from the API — coerce, never NaN. */
export const num = (value: string | number | null | undefined): number => {
  const result = Number(value ?? 0);
  return Number.isFinite(result) ? result : 0;
};

export const messageOf = (reason: unknown): string =>
  reason instanceof Error ? reason.message : String(reason);

/** A rubric's total criterion weight — 100% means it is ready to use. */
export const rubricWeight = (rubric: RubricDto): number =>
  rubric.rubric_criteria.reduce((sum, item) => sum + num(item.weight), 0);

/**
 * One answerable question of the selected version, flattened out of its
 * section so a criterion can be bound to it. `scored` marks the questions that
 * actually carry a `form_field_scoring` row. The score values are stored on the
 * form but edited from the rubric; weight lives only on the criterion.
 */
export interface FieldChoice {
  id: string;
  label: string;
  section: string;
  scored: boolean;
  scoringType: string | null;
  minScore: number | null;
  maxScore: number | null;
  canUseDecimal: boolean;
  options: Array<{ id: string; label: string; score: number | null }>;
}

/** "1–5 คะแนน" for a numeric range, the option scores for a choice question. */
export const fieldScoreSummary = (field: FieldChoice): string => {
  if (field.scoringType === 'option' && field.options.length) {
    return field.options.map((option) => `${option.label} = ${option.score ?? '–'}`).join(', ');
  }
  if (field.minScore != null || field.maxScore != null) {
    return `${field.minScore ?? '–'}–${field.maxScore ?? '–'} คะแนน`;
  }
  return 'ยังไม่ได้ตั้งคะแนน';
};
