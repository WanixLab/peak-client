import type { RJSFSchema, UiSchema } from '@rjsf/utils';
import { z } from 'zod';
import { conditionErrors, resolveConditions } from '../conditionalLogic';
import type {
  BuilderFieldDraft,
  BuilderOptionDraft,
  BuilderSectionDraft,
  FormDraft,
  FormFieldType,
} from '@/models';

export type SectionTemplateId =
  | 'team_cycle'
  | 'performance'
  | 'competency';

export interface BuilderPresetMeta<T extends string> {
  id: T;
  label: string;
  description: string;
}

const OPTION_TYPES = new Set<FormFieldType>([
  'radio',
  'checkbox',
  'dropdown',
  'yes_no',
  'rating_scale',
  'likert',
  'emoji',
]);

/** Types whose answer is a number — they score with a min/max range. */
const NUMERIC_TYPES = new Set<FormFieldType>(['number', 'star_rating', 'linear_scale']);

/** Option types with a fixed set of answers: labels can be renamed, not added or removed. */
const FIXED_OPTION_TYPES = new Set<FormFieldType>(['yes_no', 'emoji']);

/** Types that are scales by nature, so they start with scoring switched on. */
const SCORED_BY_DEFAULT = new Set<FormFieldType>(['rating_scale', 'likert', 'emoji', 'star_rating', 'linear_scale']);

const randomId = (prefix: string) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export function isOptionField(type: FormFieldType): boolean {
  return OPTION_TYPES.has(type);
}

export function isNumericField(type: FormFieldType): boolean {
  return NUMERIC_TYPES.has(type);
}

export function hasFixedOptions(type: FormFieldType): boolean {
  return FIXED_OPTION_TYPES.has(type);
}

/** Questions whose card offers the "นำคำตอบข้อนี้ไปคิดคะแนน" switch. */
export function isScorableField(type: FormFieldType): boolean {
  return isOptionField(type) || isNumericField(type);
}

/** The score range a numeric question answers in — star ratings start at 0. */
export function numericRange(field: Pick<BuilderFieldDraft, 'field_type' | 'min_value' | 'max_value'>) {
  return {
    min: field.field_type === 'star_rating' ? 0 : field.min_value,
    max: field.max_value,
  };
}

/**
 * The changes that switch scoring on or off for a question. Numeric questions
 * score inside their answer range; option questions get default option scores
 * (1, 2, 3 … or ใช่ = 1 / ไม่ใช่ = 0) that the Rubric page can change later.
 */
export function withScoring(field: BuilderFieldDraft, enabled: boolean): Partial<BuilderFieldDraft> {
  if (isNumericField(field.field_type)) {
    const range = numericRange(field);
    return {
      scoring: {
        ...field.scoring,
        enabled,
        scoring_type: 'numeric',
        min_score: range.min,
        max_score: range.max,
        can_use_decimal: field.step !== undefined && field.step < 1,
      },
    };
  }
  const yesNo = field.field_type === 'yes_no';
  const options = field.options.map((item, index) => ({
    ...item,
    score: item.score ?? (yesNo ? (index === 0 ? 1 : 0) : index + 1),
  }));
  const scores = options.map((item) => item.score ?? 0);
  return {
    options: enabled ? options : field.options,
    scoring: {
      ...field.scoring,
      enabled,
      scoring_type: 'option',
      min_score: scores.length ? Math.min(...scores) : undefined,
      max_score: scores.length ? Math.max(...scores) : undefined,
      can_use_decimal: scores.some((score) => !Number.isInteger(score)),
    },
  };
}

/** Apply a change to a numeric question's range and keep its score range in step. */
export function withNumericSettings(
  field: BuilderFieldDraft,
  changes: Pick<Partial<BuilderFieldDraft>, 'min_value' | 'max_value' | 'step'>,
): Partial<BuilderFieldDraft> {
  const next = { ...field, ...changes };
  return field.scoring.enabled ? { ...changes, ...withScoring(next, true) } : changes;
}

function option(label: string, index: number, score?: number): BuilderOptionDraft {
  return {
    id: randomId('option'),
    option_code: `OPTION_${index + 1}`,
    label,
    value: String(index + 1),
    score,
  };
}

export function createField(
  type: FormFieldType,
  sequence: number,
): BuilderFieldDraft {
  const field: BuilderFieldDraft = {
    id: randomId('field'),
    field_code: `FIELD_${String(sequence).padStart(3, '0')}`,
    field_type: type,
    label: FIELD_TYPE_META[type].defaultLabel,
    description: '',
    placeholder: '',
    default_value: '',
    is_required: false,
    is_read_only: false,
    options: [],
    scoring: {
      enabled: false,
      scoring_type: type === 'number' ? 'numeric' : isOptionField(type) ? 'option' : 'manual',
      can_use_decimal: false,
    },
  };

  if (type === 'text') field.max_length = 255;
  if (type === 'textarea') field.max_length = 1000;
  if (type === 'number') {
    field.min_value = 0;
    field.max_value = 100;
  }
  if (type === 'star_rating') {
    field.max_value = 5;
    field.step = 0.5;
  }
  if (type === 'linear_scale') {
    field.min_value = 0;
    field.max_value = 10;
  }
  const labels: Partial<Record<FormFieldType, string[]>> = {
    yes_no: ['ใช่', 'ไม่ใช่'],
    rating_scale: ['ควรปรับปรุง', 'พอใช้', 'ดี', 'ดีมาก', 'ยอดเยี่ยม'],
    likert: ['ไม่เห็นด้วยอย่างยิ่ง', 'ไม่เห็นด้วย', 'เฉยๆ', 'เห็นด้วย', 'เห็นด้วยอย่างยิ่ง'],
    emoji: ['ไม่พอใจมาก', 'ไม่พอใจ', 'เฉยๆ', 'พอใจ', 'พอใจมาก'],
  };
  if (labels[type]) {
    field.options = labels[type].map((label, index) => option(label, index));
  } else if (isOptionField(type)) {
    field.options = [option('ตัวเลือก 1', 0), option('ตัวเลือก 2', 1)];
  }
  return SCORED_BY_DEFAULT.has(type) ? { ...field, ...withScoring(field, true) } : field;
}

export const SECTION_TEMPLATES: BuilderPresetMeta<SectionTemplateId>[] = [
  {
    id: 'team_cycle',
    label: 'ประเมินกลุ่ม 1 วงรอบ',
    description: '8 หัวข้อ · คะแนน 1–5 พร้อมความคิดเห็นทุกข้อ',
  },
  {
    id: 'performance',
    label: 'ประเมินผลการปฏิบัติงาน',
    description: 'คุณภาพงาน การส่งมอบ และข้อเสนอแนะ',
  },
  {
    id: 'competency',
    label: 'ประเมินสมรรถนะ',
    description: 'การสื่อสาร การทำงานร่วมกัน และการแก้ปัญหา',
  },
];

export function createSectionsFromTemplate(
  templateId: SectionTemplateId,
  sectionSequence: number,
  firstFieldSequence: number,
): { sections: BuilderSectionDraft[]; nextFieldSequence: number } {
  let sequence = firstFieldSequence;
  const scored = (label: string) => {
    sequence += 1;
    return { ...createField('rating_scale', sequence), label };
  };
  const textArea = (label: string) => {
    sequence += 1;
    return { ...createField('textarea', sequence), label };
  };

  if (templateId === 'team_cycle') {
    const topics = [
      'การตั้งเป้าหมาย ตัวชี้วัดและผลการดำเนินงาน',
      'การวางแผน ความก้าวหน้าของงาน และผลการดำเนินงาน',
      'การประชุมกับทีม ประชุมกับพี่โค้ช และประชุมกับลูกค้า',
      'การจัดทำเอกสารข้อกำหนดความต้องการ',
      'การออกแบบซอฟต์แวร์ตามมาตรฐานการออกแบบ',
      'การเขียนโปรแกรมตามมาตรฐานการเขียนโปรแกรม',
      'การทดสอบซอฟต์แวร์และตรวจความเรียบร้อยของเอกสารซอฟต์แวร์',
      'การนำกลับมาใช้ใหม่และการควบคุมการเปลี่ยนแปลง',
    ];
    const ratingLevels = [
      { score: 1, label: 'ต้องปรับปรุงเร่งด่วน' },
      { score: 1.5, label: 'ระหว่างระดับ 1 และ 2' },
      { score: 2, label: 'ยังไม่ผ่าน ต้องปรับปรุง' },
      { score: 2.5, label: 'ระหว่างระดับ 2 และ 3' },
      { score: 3, label: 'ผ่านเกณฑ์ขั้นต่ำ' },
      { score: 3.5, label: 'ระหว่างระดับ 3 และ 4' },
      { score: 4, label: 'ดีกว่าที่คาดหวัง' },
      { score: 4.5, label: 'ระหว่างระดับ 4 และ 5' },
      { score: 5, label: 'เป็นแบบอย่าง' },
    ];
    const sections = topics.map((topic, topicIndex) => {
      const scoreField = scored('ระดับผลการประเมิน');
      const commentField = textArea('ความคิดเห็นและหลักฐานประกอบ');

      return {
        ...createSection(sectionSequence + topicIndex),
        label: topic,
        description: 'ประเมินหัวข้อนี้ด้วยคะแนน 1–5 พร้อมบันทึกความคิดเห็นหรือหลักฐานประกอบ',
        fields: [
          {
            ...scoreField,
            description: 'เลือกระดับที่ตรงกับผลการดำเนินงานของกลุ่มมากที่สุด',
            is_required: true,
            options: ratingLevels.map((level, index) => option(level.label, index, level.score)),
            scoring: {
              ...scoreField.scoring,
              min_score: 1,
              max_score: 5,
              can_use_decimal: true,
            },
          },
          {
            ...commentField,
            description: 'ระบุสิ่งที่พบ จุดเด่น ปัญหา หรือข้อเสนอแนะที่สัมพันธ์กับคะแนนข้างต้น',
            is_required: true,
            max_length: 5000,
          },
        ],
      };
    });
    return { sections, nextFieldSequence: sequence };
  }

  if (templateId === 'competency') {
    return {
      sections: [{
        ...createSection(sectionSequence),
        label: 'การประเมินสมรรถนะ',
        description: 'ประเมินพฤติกรรมและสมรรถนะสำคัญในระดับ 1–5',
        fields: [
          scored('การสื่อสารอย่างชัดเจนและเหมาะสม'),
          scored('การทำงานร่วมกับผู้อื่น'),
          scored('การวิเคราะห์และแก้ไขปัญหา'),
        ],
      }],
      nextFieldSequence: sequence,
    };
  }

  return {
    sections: [{
      ...createSection(sectionSequence),
      label: 'ผลการปฏิบัติงาน',
      description: 'ประเมินคุณภาพและความสำเร็จของงานในรอบการประเมิน',
      fields: [
        scored('คุณภาพและความถูกต้องของผลงาน'),
        scored('ความรับผิดชอบและการส่งมอบงานตามกำหนด'),
        textArea('จุดเด่นและสิ่งที่ควรพัฒนา'),
      ],
    }],
    nextFieldSequence: sequence,
  };
}

export function createSection(sequence: number): BuilderSectionDraft {
  return {
    id: randomId('section'),
    label: `ส่วนที่ ${sequence}`,
    description: '',
    fields: [],
  };
}

export function emptyFormDraft(): FormDraft {
  return {
    code: `FORM-${Date.now().toString(36).toUpperCase()}-${(globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)).slice(0, 8).toUpperCase()}`,
    name: '',
    description: '',
    department_id: null,
    form_category_id: null,
    tag_ids: [],
    is_private: true,
    is_template: false,
    version_name: 'ฉบับร่างครั้งที่ 1',
    version_description: '',
    sections: [
      {
        id: 'section-initial',
        label: 'ส่วนที่ 1',
        description: '',
        fields: [],
      },
    ],
  };
}

export const FIELD_TYPE_META: Record<
  FormFieldType,
  { label: string; defaultLabel: string; hint: string }
> = {
  text: { label: 'ข้อความ (แบบเดิม)', defaultLabel: 'ความคิดเห็นสั้น', hint: 'ช่องกรอกข้อความบรรทัดเดียว' },
  textarea: { label: 'ข้อความ / ความคิดเห็น', defaultLabel: 'ความคิดเห็นและข้อเสนอแนะ', hint: 'พิมพ์ข้อความยาว จัดรูปแบบได้' },
  number: { label: 'คะแนน / ตัวเลข', defaultLabel: 'กรอกคะแนนประเมิน', hint: 'กรอกตัวเลขในช่วงที่กำหนด' },
  date: { label: 'วันที่', defaultLabel: 'เลือกวันที่', hint: 'เลือกวันที่จากปฏิทิน' },
  datetime: { label: 'วันที่และเวลา', defaultLabel: 'เลือกวันที่และเวลา', hint: 'เลือกวันที่และเวลา' },
  radio: { label: 'เลือกหนึ่งคำตอบ', defaultLabel: 'เลือกผลการประเมินหนึ่งคำตอบ', hint: 'การ์ดตัวเลือก เลือกได้ข้อเดียว' },
  checkbox: { label: 'เลือกหลายคำตอบ', defaultLabel: 'เลือกผลการประเมินได้หลายคำตอบ', hint: 'การ์ดตัวเลือก เลือกได้หลายข้อ' },
  dropdown: { label: 'รายการตัวเลือก', defaultLabel: 'เลือกจากรายการ', hint: 'เมนูดรอปดาวน์ เหมาะกับตัวเลือกจำนวนมาก' },
  yes_no: { label: 'ใช่ / ไม่ใช่', defaultLabel: 'ผลการประเมินใช่หรือไม่', hint: 'สองปุ่ม ใช้แทนผ่าน/ไม่ผ่านได้' },
  rating_scale: { label: 'ระดับคะแนน', defaultLabel: 'โปรดเลือกระดับคะแนน', hint: 'การ์ดเรียงตามระดับ แสดงคะแนนและคำอธิบาย' },
  likert: { label: 'ระดับความเห็น', defaultLabel: 'โปรดเลือกระดับความคิดเห็น', hint: 'แถบ 5 ช่อง ไม่เห็นด้วย → เห็นด้วย' },
  emoji: { label: 'ความพึงพอใจ', defaultLabel: 'คุณพึงพอใจเพียงใด', hint: 'อีโมจิ 5 หน้า กดหน้าที่ตรงกับความรู้สึก' },
  star_rating: { label: 'ให้ดาว', defaultLabel: 'ให้คะแนนเป็นดาว', hint: 'ดาวเรียงกัน กดครึ่งดาวได้' },
  linear_scale: { label: 'สเกลตัวเลข', defaultLabel: 'ให้คะแนนตามสเกล', hint: 'แถบเลื่อนพร้อมช่องกรอก เช่น 0 ถึง 10' },
};

/**
 * The question library and the "ชนิดคำตอบ" menu read this one list, so they
 * always offer the same types in the same order. 'text' and the date types are
 * still rendered for older forms but are no longer offered.
 */
export const EVALUATION_FIELD_TYPES: FormFieldType[] = [
  'textarea',
  'radio',
  'checkbox',
  'dropdown',
  'yes_no',
  'rating_scale',
  'likert',
  'emoji',
  'star_rating',
  'linear_scale',
  'number',
];

function fieldSchema(field: BuilderFieldDraft): RJSFSchema {
  const common = {
    title: field.label || 'คำถามไม่มีชื่อ',
    description: field.description || undefined,
    default: field.default_value || undefined,
  };
  switch (field.field_type) {
    case 'number':
    case 'star_rating':
    case 'linear_scale':
      return {
        ...common,
        type: 'number',
        minimum: numericRange(field).min,
        maximum: field.max_value,
      };
    case 'date':
      return { ...common, type: 'string', format: 'date' };
    case 'datetime':
      return { ...common, type: 'string', format: 'date-time' };
    case 'checkbox':
      return {
        ...common,
        type: 'array',
        uniqueItems: true,
        items: {
          type: 'string',
          oneOf: field.options.map((item) => ({
            const: item.value,
            title: item.label,
          })),
        },
      };
    case 'yes_no':
      return {
        ...common,
        type: 'boolean',
        oneOf: [
          { const: true, title: field.options[0]?.label || 'ใช่' },
          { const: false, title: field.options[1]?.label || 'ไม่ใช่' },
        ],
      };
    case 'radio':
    case 'dropdown':
    case 'rating_scale':
    case 'likert':
    case 'emoji':
      return {
        ...common,
        type: 'string',
        oneOf: field.options.map((item) => ({
          const: item.value,
          title: item.label,
        })),
      };
    default:
      // ความยาวของคำตอบ rich text นับจากข้อความล้วน จึงตรวจใน FormRenderer แทน maxLength ของ HTML
      return { ...common, type: 'string' };
  }
}

function fieldUiSchema(field: BuilderFieldDraft, questionNumber: number): UiSchema {
  const options = {
    ...(field.placeholder ? { 'ui:placeholder': field.placeholder } : {}),
    ...(field.is_read_only ? { 'ui:disabled': true } : {}),
    'ui:options': {
      label: false,
      isScored: field.scoring.enabled,
      questionNumber,
      scoreValues: field.options.map((item) => item.score),
      canUseDecimal: field.scoring.can_use_decimal,
      step: field.step,
    },
  } satisfies UiSchema;
  switch (field.field_type) {
    case 'text':
    case 'textarea':
      return { ...options, 'ui:widget': 'RichTextWidget', 'ui:options': { ...options['ui:options'], maxLength: field.max_length } };
    case 'number':
      return field.scoring.enabled
        ? { ...options, 'ui:widget': 'ScoreSliderWidget' }
        : options;
    case 'radio':
      // Same rating-scale look whether or not the question is scored, so
      // turning scoring on or off never changes what the evaluator sees.
      return { ...options, 'ui:widget': 'RatingScaleWidget' };
    case 'rating_scale':
      return { ...options, 'ui:widget': 'RatingScaleWidget' };
    case 'likert':
      return { ...options, 'ui:widget': 'LikertWidget' };
    case 'emoji':
      return { ...options, 'ui:widget': 'EmojiWidget' };
    case 'star_rating':
      return { ...options, 'ui:widget': 'StarRatingWidget' };
    case 'linear_scale':
      return { ...options, 'ui:widget': 'ScoreSliderWidget' };
    case 'yes_no':
      return { ...options, 'ui:widget': 'YesNoWidget' };
    case 'checkbox':
      return { ...options, 'ui:widget': 'CheckboxCardWidget' };
    case 'dropdown':
      return { ...options, 'ui:widget': 'SelectCardWidget' };
    default:
      return options;
  }
}

export function toRjsfSchema(draft: FormDraft, answers: Record<string, unknown> = {}): {
  schema: RJSFSchema;
  uiSchema: UiSchema;
} {
  const properties: Record<string, RJSFSchema> = {};
  const required: string[] = [];
  const uiSchema: UiSchema = {};
  const states = resolveConditions(draft, answers);
  let questionNumber = 0;

  draft.sections.forEach((section, sectionIndex) => {
    const sectionKey = `section_${sectionIndex + 1}`;
    const sectionProperties: Record<string, RJSFSchema> = {};
    const sectionRequired: string[] = [];
    const sectionUi: UiSchema = {};
    const isScoreCommentPair = section.fields.length === 2
      && section.fields[0].scoring.enabled
      && section.fields[1].field_type === 'textarea';

    section.fields.forEach((field) => {
      if (!isScoreCommentPair) questionNumber += 1;
      const state = states.get(field.field_code)!;
      if (!state.visible) return;
      sectionProperties[field.field_code] = fieldSchema(field);
      sectionUi[field.field_code] = fieldUiSchema(field, isScoreCommentPair ? 0 : questionNumber);
      if (!state.enabled) {
        sectionUi[field.field_code]['ui:disabled'] = true;
        delete sectionProperties[field.field_code].default;
      }
      if (field.is_required && state.enabled) sectionRequired.push(field.field_code);
    });

    properties[sectionKey] = {
      type: 'object',
      title: section.label || `ส่วนที่ ${sectionIndex + 1}`,
      description: section.description || undefined,
      properties: sectionProperties,
      required: sectionRequired,
    };
    required.push(sectionKey);
    uiSchema[sectionKey] = sectionUi;
  });

  return {
    schema: {
      type: 'object',
      title: draft.name || 'แบบฟอร์มไม่มีชื่อ',
      description: draft.description || undefined,
      properties,
      required,
    },
    uiSchema,
  };
}

export const formDraftSchema = z.custom<FormDraft>(
  (value) => Boolean(value && typeof value === 'object'),
  { message: 'ข้อมูลแบบฟอร์มไม่ถูกต้อง' },
).superRefine((draft, context) => {
  const addIssue = (message: string, path: PropertyKey[] = []) => {
    context.addIssue({ code: 'custom', message, path });
  };
  if (!draft.code.trim()) addIssue('ระบบไม่สามารถสร้างรหัสฟอร์มอัตโนมัติได้ กรุณาลองเปิดหน้านี้ใหม่', ['code']);
  if (!draft.name.trim()) addIssue('กรุณากรอกชื่อฟอร์ม', ['name']);
  if (!draft.version_name.trim()) addIssue('กรุณากรอกชื่อฉบับ', ['version_name']);
  if (!draft.sections.length) addIssue('ฟอร์มต้องมีอย่างน้อย 1 ส่วน', ['sections']);

  conditionErrors(draft).forEach((message) => addIssue(message, ['sections']));
  const fieldCodes = new Set<string>();
  for (const [sectionIndex, section] of draft.sections.entries()) {
    if (!section.label.trim()) addIssue(`ส่วนที่ ${sectionIndex + 1} ยังไม่มีชื่อ`, ['sections', sectionIndex, 'label']);
    if (!section.fields.length) {
      addIssue(`“${section.label || `ส่วนที่ ${sectionIndex + 1}`}” ยังไม่มีคำถาม`, ['sections', sectionIndex, 'fields']);
    }
    for (const [fieldIndex, field] of section.fields.entries()) {
      const fieldPath: PropertyKey[] = ['sections', sectionIndex, 'fields', fieldIndex];
      if (!field.label.trim()) addIssue(`คำถาม ${field.field_code} ยังไม่มีข้อความ`, [...fieldPath, 'label']);
      if (!field.field_code.trim()) addIssue('มีคำถามที่ยังไม่มี field code', [...fieldPath, 'field_code']);
      if (fieldCodes.has(field.field_code)) {
        addIssue(`field code “${field.field_code}” ซ้ำกัน`, [...fieldPath, 'field_code']);
      }
      fieldCodes.add(field.field_code);
      if (isOptionField(field.field_type)) {
        if (!field.options.length) addIssue(`“${field.label}” ต้องมีตัวเลือก`, [...fieldPath, 'options']);
        if (field.options.some((item) => !item.label.trim())) {
          addIssue(`“${field.label}” มีตัวเลือกที่ยังไม่มีข้อความ`, [...fieldPath, 'options']);
        }
      }
      if (
        field.field_type !== 'linear_scale' &&
        field.min_value !== undefined &&
        field.max_value !== undefined &&
        field.min_value > field.max_value
      ) {
        addIssue(`“${field.label}” มีค่าต่ำสุดมากกว่าค่าสูงสุด`, [...fieldPath, 'min_value']);
      }
      if (field.field_type === 'linear_scale') {
        if (field.min_value === undefined || field.max_value === undefined) {
          addIssue(`“${field.label}” กรุณากำหนดค่าเริ่มต้นและค่าสูงสุดของสเกล`, [...fieldPath, 'min_value']);
        } else if (!Number.isInteger(field.min_value) || !Number.isInteger(field.max_value)) {
          addIssue(`“${field.label}” ค่าของสเกลต้องเป็นจำนวนเต็ม`, [...fieldPath, 'min_value']);
        } else if (field.min_value >= field.max_value) {
          addIssue(`“${field.label}” ค่าสูงสุดของสเกลต้องมากกว่าค่าเริ่มต้น`, [...fieldPath, 'max_value']);
        }
      }
      // Score values and weights are set on the Rubric page; only guard what
      // the server still needs to accept the schema.
      if (field.scoring.enabled) {
        if (
          field.scoring.min_score !== undefined &&
          field.scoring.max_score !== undefined &&
          field.scoring.min_score > field.scoring.max_score
        ) {
          addIssue(`“${field.label}” มีคะแนนต่ำสุดมากกว่าคะแนนสูงสุด`, [...fieldPath, 'scoring', 'min_score']);
        }
        if (
          field.scoring.scoring_type === 'option' &&
          field.options.some((item) => item.score === undefined)
        ) {
          addIssue(`“${field.label}” ต้องกำหนดคะแนนให้ทุกตัวเลือก`, [...fieldPath, 'options']);
        }
      }
    }
  }
});

export function validateDraft(draft: FormDraft): string[] {
  const result = formDraftSchema.safeParse(draft);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}
