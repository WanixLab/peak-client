import type { FormDraft } from '@/models';
import { ACCENT } from '@/theme/accents';

/**
 * Everything the builder derives from the draft it is editing — counts, the
 * scoring-weight tally, and the readiness flags behind the workflow guide.
 *
 * These are pure reads of `FormDraft`, and the header, the workflow guide and
 * the canvas all need them, so they are computed here once per consumer rather
 * than restated in each.
 */
export interface BuilderDraftStats {
  fieldCount: number;
  scoredFieldCount: number;
  /** Sum of the weights of every scoring-enabled question. */
  totalScoringWeight: number;
  /** `totalScoringWeight` rounded for display. */
  displayedScoringWeight: number;
  /** How far the total sits from 100%, in either direction. */
  remainingScoringWeight: number;
  scoringWeightComplete: boolean;
  scoringWeightAccent: string;
  scoringWeightStatus: string;
  /** Name and version name filled in. */
  generalInfoReady: boolean;
  /** Has questions, and either no scoring at all or weights adding to 100%. */
  scoringSetupReady: boolean;
}

export function builderDraftStats(draft: FormDraft): BuilderDraftStats {
  const fieldCount = draft.sections.reduce((sum, section) => sum + section.fields.length, 0);
  const scoredFieldCount = draft.sections.reduce(
    (sum, section) => sum + section.fields.filter((field) => field.scoring.enabled).length,
    0,
  );
  const totalScoringWeight = draft.sections.reduce(
    (sectionSum, section) =>
      sectionSum +
      section.fields.reduce(
        (fieldSum, field) => fieldSum + (field.scoring.enabled ? (field.scoring.weight ?? 0) : 0),
        0,
      ),
    0,
  );
  const remainingScoringWeight = Number(Math.abs(100 - totalScoringWeight).toFixed(2));
  const scoringWeightComplete = Math.abs(totalScoringWeight - 100) <= 0.001;
  const over = totalScoringWeight > 100.001;

  return {
    fieldCount,
    scoredFieldCount,
    totalScoringWeight,
    displayedScoringWeight: Number(totalScoringWeight.toFixed(2)),
    remainingScoringWeight,
    scoringWeightComplete,
    scoringWeightAccent: over ? ACCENT.red : scoringWeightComplete ? ACCENT.green : ACCENT.amber,
    scoringWeightStatus: over
      ? `เกินมา ${remainingScoringWeight}% กรุณาลดน้ำหนักก่อนบันทึก`
      : scoringWeightComplete
        ? 'ครบ 100% พร้อมใช้คำนวณผลประเมิน'
        : `ยังขาด ${remainingScoringWeight}% ต้องกำหนดให้ครบก่อนบันทึก`,
    generalInfoReady: Boolean(draft.name.trim() && draft.version_name.trim()),
    scoringSetupReady: fieldCount > 0 && (scoredFieldCount === 0 || scoringWeightComplete),
  };
}

/**
 * The six-step "what to do next" checklist. The last two steps are always shown
 * as not-done: they happen after this page saves.
 */
export function builderWorkflowSteps(
  stats: BuilderDraftStats,
  hasPreviewed: boolean,
): Array<{ title: string; description: string; done: boolean }> {
  return [
    {
      title: 'กรอกข้อมูลทั่วไป',
      description: 'ตั้งชื่อ วัตถุประสงค์ เจ้าของฟอร์ม การมองเห็น และชื่อฉบับ',
      done: stats.generalInfoReady,
    },
    {
      title: 'สร้าง Section และคำถาม',
      description: 'ใช้แม่แบบหรือเพิ่มคำถามเอง แล้วลากเพื่อจัดลำดับตามที่ผู้ประเมินจะเห็น',
      done: stats.fieldCount > 0,
    },
    {
      title: 'ตั้งคะแนนและน้ำหนัก',
      description: 'ทำเฉพาะคำถามที่ใช้คำนวณคะแนน หากเปิดใช้คะแนน น้ำหนักรวมต้องครบ 100%',
      done: stats.scoringSetupReady,
    },
    {
      title: 'ตรวจตัวอย่างแบบฟอร์ม',
      description: 'ตรวจข้อความ ตัวเลือก การบังคับกรอก คะแนน และหน้าตาที่ผู้ประเมินจะเห็น',
      done: hasPreviewed,
    },
    {
      title: 'บันทึกฉบับร่าง',
      description: 'บันทึกไว้แก้ไขต่อได้ ระบบจะยังไม่นำฉบับร่างไปใช้กับงานประเมิน',
      done: false,
    },
    {
      title: 'ตรวจและเผยแพร่',
      description: 'หลังบันทึก ให้ตรวจรายละเอียด ตั้ง Rubric เฉพาะเมื่อจำเป็น แล้วเผยแพร่ Version',
      done: false,
    },
  ];
}
