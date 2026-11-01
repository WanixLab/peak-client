import type { FormDraft } from '@/models';

/**
 * Everything the builder derives from the draft it is editing — counts and the
 * readiness flags behind the workflow guide.
 *
 * These are pure reads of `FormDraft`, and the header, the workflow guide and
 * the canvas all need them, so they are computed here once per consumer rather
 * than restated in each. Score values and weights are not part of the builder:
 * they are set on the Rubric page.
 */
export interface BuilderDraftStats {
  fieldCount: number;
  scoredFieldCount: number;
  /** Name and version name filled in. */
  generalInfoReady: boolean;
}

export function builderDraftStats(draft: FormDraft): BuilderDraftStats {
  const fieldCount = draft.sections.reduce((sum, section) => sum + section.fields.length, 0);
  const scoredFieldCount = draft.sections.reduce(
    (sum, section) => sum + section.fields.filter((field) => field.scoring.enabled).length,
    0,
  );

  return {
    fieldCount,
    scoredFieldCount,
    generalInfoReady: Boolean(draft.name.trim() && draft.version_name.trim()),
  };
}

/**
 * The five-step "what to do next" checklist. The last two steps are always
 * shown as not-done: they happen after this page saves.
 */
export function builderWorkflowSteps(
  stats: BuilderDraftStats,
  hasPreviewed: boolean,
): Array<{ title: string; description: string; done: boolean }> {
  return [
    {
      title: 'ข้อมูลทั่วไป',
      description: 'กรอกชื่อแบบฟอร์มและชื่อฉบับให้เรียบร้อย',
      done: stats.generalInfoReady,
    },
    {
      title: 'เพิ่มคำถาม',
      description: 'เพิ่มคำถามเองหรือเลือกจากแม่แบบ ลากเพื่อสลับลำดับได้ และเปิด "นำคำตอบข้อนี้ไปคิดคะแนน" เฉพาะข้อที่ต้องคิดคะแนน',
      done: stats.fieldCount > 0,
    },
    {
      title: 'ดูตัวอย่าง',
      description: 'ลองกรอกดูว่าผู้ประเมินจะเห็นหน้าตาแบบไหน',
      done: hasPreviewed,
    },
    {
      title: 'บันทึกฉบับร่าง',
      description: 'บันทึกไว้ก่อนได้ ฉบับร่างยังไม่ถูกนำไปใช้ประเมิน',
      done: false,
    },
    {
      title: 'ตั้งคะแนนและเผยแพร่',
      description: 'ไปหน้า Rubric เพื่อตั้งคะแนนเต็ม น้ำหนัก และคะแนนของตัวเลือก แล้วกดเผยแพร่',
      done: false,
    },
  ];
}
