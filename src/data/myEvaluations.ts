import { resolveConditions } from '@/components/form-management/conditionalLogic';
import type { BuilderFieldDraft, BuilderSectionDraft, FormDraft, FormFieldType } from '@/models';

/** Preview only. Each task models an evaluator/target match and a pinned form version.
 * Answers use the existing form renderer's section/field keys. A future API adapter
 * must map these to form_fields.id and evaluation_response_values/options.
 */
export interface EvaluationPreviewTask {
  id: string;
  assignment_match_id: string;
  assignment: {
    title: string;
    course: string;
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
  response: {
    attempt_no: number;
    submitted_at: string | null;
    saved_at: string | null;
    answers: Record<string, unknown>;
  };
}

function field(code: string, label: string, type: FormFieldType, required = true, choices: string[] = []): BuilderFieldDraft {
  return {
    id: code, field_code: code, label, field_type: type,
    description: '', placeholder: type === 'textarea' ? 'เขียนคำตอบของคุณ พร้อมตัวอย่างประกอบ' : '',
    default_value: '', is_required: required, is_read_only: false,
    max_length: type === 'textarea' ? 1500 : type === 'text' ? 255 : undefined,
    options: choices.map((name, i) => ({ id: `${code}-${i}`, option_code: `OPTION_${i + 1}`, label: name, value: String(i + 1) })),
    scoring: { enabled: false, scoring_type: 'manual', can_use_decimal: false },
  };
}

function rating(code: string, label: string): BuilderFieldDraft {
  const result = field(code, label, 'radio', true, ['ควรปรับปรุง', 'พอใช้', 'ดี', 'ดีมาก', 'ยอดเยี่ยม']);
  return {
    ...result,
    description: 'เลือกคะแนนที่สะท้อนผลงานจริงมากที่สุด',
    options: result.options.map((option, i) => ({ ...option, score: i + 1 })),
    scoring: { enabled: true, scoring_type: 'option', min_score: 1, max_score: 5, weight: 100, can_use_decimal: false },
  };
}

function numeric(code: string, label: string): BuilderFieldDraft {
  return {
    ...field(code, label, 'number'), min_value: 0, max_value: 10,
    description: 'ให้คะแนนตั้งแต่ 0 ถึง 10 คะแนน',
    scoring: { enabled: true, scoring_type: 'numeric', min_score: 0, max_score: 10, weight: 100, can_use_decimal: false },
  };
}

function section(id: string, label: string, description: string, fields: BuilderFieldDraft[]): BuilderSectionDraft {
  return { id, label, description, fields };
}

function form(code: string, name: string, description: string, sections: BuilderSectionDraft[]): FormDraft {
  return {
    code, name, description, sections, department_id: null, form_category_id: null,
    tag_ids: [], is_private: false, is_template: false, version_name: 'ฉบับใช้งาน', version_description: '',
  };
}

export const PREVIEW_FORMS = [
  {
    category: 'ความก้าวหน้าโครงงาน', color: '#7C3AED', minutes: 8,
    draft: form('PROGRESS', 'แบบประเมินความก้าวหน้าโครงงาน', 'ประเมินพัฒนาการของทีมจากผลงานในรอบนี้ พร้อมข้อเสนอแนะที่นำไปปรับใช้ได้', [
      section('progress-quality', 'ความก้าวหน้าและคุณภาพ', 'พิจารณาจากเป้าหมายที่ตกลงร่วมกันและผลงานที่ส่งมอบ', [
        rating('PLAN', 'การวางแผนและความก้าวหน้าตามเป้าหมาย'),
        rating('QUALITY', 'คุณภาพและความสมบูรณ์ของผลงาน'),
        rating('TEAMWORK', 'การแบ่งงานและทำงานร่วมกัน'),
      ]),
      section('progress-next', 'แนวทางพัฒนารอบถัดไป', 'ให้คำแนะนำที่ชัดเจนเพื่อช่วยให้ทีมเดินหน้าต่อ', [
        field('NEXT_STEP', 'สิ่งที่ควรปรับปรุงในรอบถัดไป', 'textarea'),
        field('FEEDBACK', 'ข้อเสนอแนะเพิ่มเติม', 'textarea', false),
      ]),
    ]),
  },
  {
    category: 'ประเมินเพื่อน', color: '#0891B2', minutes: 5,
    draft: form('PEER', 'แบบประเมินการมีส่วนร่วมของเพื่อน', 'สะท้อนการทำงานร่วมกันอย่างตรงไปตรงมา โดยอ้างอิงพฤติกรรมที่สังเกตได้', [
      section('peer-team', 'การทำงานร่วมกัน', 'เลือกระดับที่ตรงกับประสบการณ์การทำงานของคุณ', [
        rating('RESPONSIBILITY', 'รับผิดชอบและส่งงานตามที่ตกลง'),
        rating('COMMUNICATION', 'สื่อสารและรับฟังความคิดเห็นของทีม'),
        field('CONTRIBUTIONS', 'บทบาทที่เพื่อนมีส่วนร่วม', 'checkbox', true, ['วางแผนงาน', 'ออกแบบ', 'พัฒนาระบบ', 'ทดสอบ', 'จัดทำเอกสาร']),
      ]),
      section('peer-example', 'ตัวอย่างที่อยากสะท้อน', 'คำตอบของคุณช่วยให้เพื่อนเห็นจุดแข็งของตนเอง', [
        field('STRENGTH', 'จุดแข็งที่เห็น พร้อมตัวอย่างประกอบ', 'textarea'),
        field('SUPPORT', 'สิ่งที่อยากให้เพื่อนช่วยเพิ่มเติม', 'textarea', false),
      ]),
    ]),
  },
  {
    category: 'ประเมินตนเอง', color: '#2563EB', minutes: 6,
    draft: form('SELF', 'แบบสะท้อนผลการเรียนรู้รายบุคคล', 'ทบทวนสิ่งที่ได้เรียนรู้ ผลงานที่รับผิดชอบ และกำหนดเป้าหมายการพัฒนาตนเอง', [
      section('self-work', 'ผลงานของฉัน', 'บันทึกประสบการณ์ที่เกิดขึ้นจริงในรอบการทำงานนี้', [
        field('ROLE', 'บทบาทหลักของคุณในทีม', 'dropdown', true, ['ผู้วางแผนงาน', 'นักออกแบบ', 'นักพัฒนา', 'ผู้ทดสอบ', 'ผู้ประสานงาน']),
        field('ACHIEVEMENT', 'ผลงานที่คุณภูมิใจที่สุด', 'textarea'),
        field('LEARNING', 'สิ่งสำคัญที่ได้เรียนรู้', 'textarea'),
      ]),
      section('self-goal', 'เป้าหมายถัดไป', 'เปลี่ยนสิ่งที่ได้เรียนรู้ให้เป็นแผนที่ลงมือทำได้', [
        field('GOAL', 'เป้าหมายที่อยากทำให้สำเร็จ', 'text'),
        field('ACTION', 'คุณจะพัฒนาตนเองอย่างไร', 'textarea'),
      ]),
    ]),
  },
  {
    category: 'การนำเสนอ', color: '#D97706', minutes: 7,
    draft: form('PRESENTATION', 'แบบประเมินการนำเสนอโครงงาน', 'พิจารณาความชัดเจนของเนื้อหา การสาธิต และการตอบคำถาม โดยให้คะแนนแต่ละด้าน 0–10', [
      section('present-score', 'คะแนนการนำเสนอ', 'ประเมินแต่ละด้านอย่างเป็นอิสระจากกัน', [
        numeric('CONTENT', 'เนื้อหาและการลำดับเรื่อง'),
        numeric('DEMO', 'ความสมบูรณ์ของการสาธิต'),
        numeric('ANSWER', 'การตอบคำถามและอธิบายเหตุผล'),
      ]),
      section('present-feedback', 'ข้อสังเกตจากกรรมการ', 'สะท้อนจุดที่ทำได้ดีและประเด็นที่ควรพัฒนา', [
        field('HIGHLIGHT', 'จุดเด่นของการนำเสนอ', 'textarea'),
        field('IMPROVEMENT', 'คำแนะนำเพื่อพัฒนาการนำเสนอ', 'textarea', false),
      ]),
    ]),
  },
  {
    category: 'ตรวจรับผลงาน', color: '#0F766E', minutes: 4,
    draft: form('DELIVERY', 'แบบตรวจรับผลงานและเอกสาร', 'ตรวจสอบความครบถ้วนของสิ่งส่งมอบก่อนสิ้นสุดรอบโครงงาน', [
      section('delivery-check', 'รายการตรวจสอบ', 'ตอบตามหลักฐานและสิ่งส่งมอบที่ได้รับ', [
        field('FUNCTIONAL', 'ระบบทำงานได้ตามขอบเขตที่ตกลงหรือไม่', 'yes_no', true, ['ครบถ้วน', 'ยังไม่ครบถ้วน']),
        field('DOCUMENTED', 'เอกสารประกอบครบถ้วนหรือไม่', 'yes_no', true, ['ครบถ้วน', 'ยังไม่ครบถ้วน']),
        field('DELIVERABLES', 'สิ่งส่งมอบที่ได้รับแล้ว', 'checkbox', true, ['ซอร์สโค้ด', 'คู่มือการใช้งาน', 'รายงานทดสอบ', 'เอกสารออกแบบ']),
      ]),
      section('delivery-decision', 'ผลการตรวจรับ', 'เลือกผลการตรวจสอบโดยรวม', [
        field('DECISION', 'ผลการตรวจรับผลงาน', 'radio', true, ['ผ่านการตรวจรับ', 'ผ่านโดยมีรายการแก้ไข', 'ต้องส่งตรวจใหม่']),
        field('FIXES', 'รายการที่ต้องแก้ไข (ถ้ามี)', 'textarea', false),
      ]),
    ]),
  },
  {
    category: 'ความคิดเห็นรายวิชา', color: '#DB2777', minutes: 3,
    draft: form('SURVEY', 'แบบสำรวจประสบการณ์การเรียนรู้', 'แบ่งปันประสบการณ์ของคุณเพื่อช่วยพัฒนากิจกรรมการเรียนรู้ในครั้งถัดไป', [
      section('survey-experience', 'ประสบการณ์ของคุณ', 'ไม่มีคำตอบถูกหรือผิด โปรดเลือกตามความรู้สึกจริง', [
        field('SATISFACTION', 'ความพึงพอใจต่อกิจกรรมโดยรวม', 'radio', true, ['น้อยที่สุด', 'น้อย', 'ปานกลาง', 'มาก', 'มากที่สุด']),
        field('ACTIVITIES', 'กิจกรรมที่ช่วยให้เรียนรู้ได้ดี', 'checkbox', true, ['การลงมือปฏิบัติ', 'การอภิปราย', 'การรับคำแนะนำ', 'การนำเสนอ']),
        field('PACE', 'จังหวะการเรียนรู้เหมาะสมเพียงใด', 'dropdown', true, ['ช้าเกินไป', 'เหมาะสม', 'เร็วเกินไป']),
      ]),
      section('survey-voice', 'เสียงจากผู้เรียน', 'บอกสิ่งที่อยากให้เราพัฒนาต่อ', [
        field('SUGGESTION', 'ข้อเสนอแนะต่อกิจกรรมการเรียนรู้', 'textarea', false),
      ]),
    ]),
  },
];

export function createEvaluationPreview(now: Date): EvaluationPreviewTask[] {
  const at = (days: number) => new Date(now.getTime() + days * 86_400_000).toISOString();
  // Two tasks per form. Every form has an open task, plus examples of other states.
  return Array.from({ length: 12 }, (_, i): EvaluationPreviewTask => {
    const sample = PREVIEW_FORMS[i % PREVIEW_FORMS.length];
    const submitted = i === 7 || i === 9;
    const group = [0, 3, 4].includes(i % 6);
    return {
      // UUID-shaped preview IDs follow the existing protected detail-route convention.
      id: `10000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
      assignment_match_id: `preview-match-${i}`,
      category: sample.category, color: sample.color, minutes: sample.minutes,
      assignment: {
        title: `${sample.category} · รอบที่ ${i < 6 ? 1 : 2}`,
        course: i % 6 === 5 ? 'SE302 · การพัฒนาซอฟต์แวร์' : 'SE401 · โครงงานวิศวกรรมซอฟต์แวร์',
        form_version: { id: `preview-version-${sample.draft.code}`, name: sample.draft.name, version_no: 2, draft: sample.draft },
        start_at: at(i === 10 ? 3 : -14), due_at: at(i === 11 ? -2 : i < 3 ? 3 : 10),
        can_resubmit: false, max_attempts: 1,
      },
      target: {
        type: group ? 'group' : 'student', code: group ? `G${String(i + 1).padStart(2, '0')}` : `650100${String(i + 1).padStart(2, '0')}`,
        name: group ? ['ระบบจัดการห้องสมุด', 'แพลตฟอร์มฝึกงาน', 'ระบบจองห้องประชุม'][i % 3] : `นักศึกษาตัวอย่าง ${i + 1}`,
      },
      response: {
        attempt_no: 1, submitted_at: submitted ? at(-1) : null, saved_at: submitted ? at(-1) : null,
        answers: submitted ? exampleAnswers(sample.draft) : i === 0 ? { section_1: { PLAN: '3' } } : {},
      },
    };
  });
}

function exampleAnswers(draft: FormDraft): Record<string, unknown> {
  return Object.fromEntries(draft.sections.map((part, index) => [
    `section_${index + 1}`,
    Object.fromEntries(part.fields.map((item) => [item.field_code,
      item.field_type === 'number' ? 8 : item.field_type === 'yes_no' ? true : item.field_type === 'checkbox' ? ['1', '2'] : item.options.length ? '3' : 'ตัวอย่างคำตอบ: ส่งมอบงานตามแผนและสื่อสารกับทีมอย่างสม่ำเสมอ',
    ])),
  ]));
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

export function statusOf(task: EvaluationPreviewTask) {
  if (task.response.submitted_at) return 'submitted';
  return task.response.saved_at || answerProgress(task.assignment.form_version.draft, task.response.answers).answered ? 'draft' : 'pending';
}

export function scheduleOf(task: EvaluationPreviewTask, now: number) {
  if (now < Date.parse(task.assignment.start_at)) return 'upcoming';
  if (now > Date.parse(task.assignment.due_at)) return 'closed';
  return 'open';
}

export const EVALUATIONS_PATH = '/evaluation/my-evaluations';
export const evaluationDate = (value: string) => new Intl.DateTimeFormat('th-TH', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok',
}).format(new Date(value));
