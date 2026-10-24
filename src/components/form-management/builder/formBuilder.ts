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

export type ScoringQuestionPresetId =
  | 'rating_5'
  | 'agreement_5'
  | 'numeric_10'
  | 'pass_fail';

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
]);

const randomId = (prefix: string) =>
  `${prefix}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;

export function isOptionField(type: FormFieldType): boolean {
  return OPTION_TYPES.has(type);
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
      weight: 100,
      can_use_decimal: false,
    },
  };

  if (type === 'text') field.max_length = 255;
  if (type === 'textarea') field.max_length = 1000;
  if (type === 'number') {
    field.min_value = 0;
    field.max_value = 100;
  }
  if (type === 'yes_no') {
    field.options = [option('ใช่', 0), option('ไม่ใช่', 1)];
  } else if (isOptionField(type)) {
    field.options = [option('ตัวเลือก 1', 0), option('ตัวเลือก 2', 1)];
  }
  return field;
}

export const SCORING_QUESTION_PRESETS: BuilderPresetMeta<ScoringQuestionPresetId>[] = [
  {
    id: 'rating_5',
    label: 'ระดับคะแนน 1–5',
    description: 'เลือกหนึ่งระดับและผูกคะแนน 1 ถึง 5',
  },
  {
    id: 'agreement_5',
    label: 'ระดับความเห็น 5 ระดับ',
    description: 'ไม่เห็นด้วยอย่างยิ่ง ถึง เห็นด้วยอย่างยิ่ง',
  },
  {
    id: 'numeric_10',
    label: 'คะแนนตัวเลข 0–10',
    description: 'กรอกคะแนนได้ตั้งแต่ 0 ถึง 10',
  },
  {
    id: 'pass_fail',
    label: 'ผ่าน / ไม่ผ่าน',
    description: 'ผ่าน = 1 คะแนน และไม่ผ่าน = 0 คะแนน',
  },
];

export function createScoringField(
  presetId: ScoringQuestionPresetId,
  sequence: number,
): BuilderFieldDraft {
  if (presetId === 'numeric_10') {
    const field = createField('number', sequence);
    return {
      ...field,
      label: 'กรอกคะแนนประเมิน',
      min_value: 0,
      max_value: 10,
      scoring: {
        enabled: true,
        scoring_type: 'numeric',
        min_score: 0,
        max_score: 10,
        weight: 100,
        can_use_decimal: false,
      },
    };
  }

  if (presetId === 'pass_fail') {
    const field = createField('yes_no', sequence);
    return {
      ...field,
      label: 'ผลการประเมินผ่านเกณฑ์หรือไม่',
      options: [option('ผ่าน', 0, 1), option('ไม่ผ่าน', 1, 0)],
      scoring: {
        enabled: true,
        scoring_type: 'option',
        min_score: 0,
        max_score: 1,
        weight: 100,
        can_use_decimal: false,
      },
    };
  }

  const labels = presetId === 'agreement_5'
    ? ['ไม่เห็นด้วยอย่างยิ่ง', 'ไม่เห็นด้วย', 'ปานกลาง', 'เห็นด้วย', 'เห็นด้วยอย่างยิ่ง']
    : ['ควรปรับปรุง', 'พอใช้', 'ดี', 'ดีมาก', 'ยอดเยี่ยม'];
  const field = createField('radio', sequence);
  return {
    ...field,
    label: presetId === 'agreement_5' ? 'โปรดเลือกระดับความคิดเห็น' : 'โปรดเลือกระดับคะแนน',
    options: labels.map((label, index) => option(label, index, index + 1)),
    scoring: {
      enabled: true,
      scoring_type: 'option',
      min_score: 1,
      max_score: 5,
      weight: 100,
      can_use_decimal: false,
    },
  };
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
  const scored = (preset: ScoringQuestionPresetId, label: string) => {
    sequence += 1;
    return { ...createScoringField(preset, sequence), label };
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
      const scoreField = scored('rating_5', 'ระดับผลการประเมิน');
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
              weight: 12.5,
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
          scored('rating_5', 'การสื่อสารอย่างชัดเจนและเหมาะสม'),
          scored('rating_5', 'การทำงานร่วมกับผู้อื่น'),
          scored('rating_5', 'การวิเคราะห์และแก้ไขปัญหา'),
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
        scored('rating_5', 'คุณภาพและความถูกต้องของผลงาน'),
        scored('rating_5', 'ความรับผิดชอบและการส่งมอบงานตามกำหนด'),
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
  { label: string; defaultLabel: string; group: 'basic' | 'choice' }
> = {
  text: { label: 'ข้อความ (แบบเดิม)', defaultLabel: 'ความคิดเห็นสั้น', group: 'basic' },
  textarea: { label: 'ข้อความ / ความคิดเห็น', defaultLabel: 'ความคิดเห็นและข้อเสนอแนะ', group: 'basic' },
  number: { label: 'คะแนน / ตัวเลข', defaultLabel: 'กรอกคะแนนประเมิน', group: 'basic' },
  date: { label: 'วันที่', defaultLabel: 'เลือกวันที่', group: 'basic' },
  datetime: { label: 'วันที่และเวลา', defaultLabel: 'เลือกวันที่และเวลา', group: 'basic' },
  radio: { label: 'เลือกหนึ่งคำตอบ', defaultLabel: 'เลือกผลการประเมินหนึ่งคำตอบ', group: 'choice' },
  checkbox: { label: 'เลือกหลายคำตอบ', defaultLabel: 'เลือกผลการประเมินได้หลายคำตอบ', group: 'choice' },
  dropdown: { label: 'รายการตัวเลือก', defaultLabel: 'เลือกจากรายการ', group: 'choice' },
  yes_no: { label: 'ใช่ / ไม่ใช่', defaultLabel: 'ผลการประเมินใช่หรือไม่', group: 'choice' },
};

/** ข้อความสั้น/ยาวรวมเป็นชนิดเดียว ('textarea' แบบ rich text) — 'text' ยังรองรับสำหรับฟอร์มเดิม */
export const EVALUATION_FIELD_TYPES: FormFieldType[] = [
  'textarea',
  'radio',
  'checkbox',
  'yes_no',
];

function fieldSchema(field: BuilderFieldDraft): RJSFSchema {
  const common = {
    title: field.label || 'คำถามไม่มีชื่อ',
    description: field.description || undefined,
    default: field.default_value || undefined,
  };
  switch (field.field_type) {
    case 'number':
      return {
        ...common,
        type: 'number',
        minimum: field.min_value,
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
      return {
        ...options,
        'ui:widget': field.scoring.enabled ? 'RatingScaleWidget' : 'ChoiceCardWidget',
      };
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
  let totalScoringWeight = 0;
  let scoredFieldCount = 0;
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
        field.min_value !== undefined &&
        field.max_value !== undefined &&
        field.min_value > field.max_value
      ) {
        addIssue(`“${field.label}” มีค่าต่ำสุดมากกว่าค่าสูงสุด`, [...fieldPath, 'min_value']);
      }
      if (field.scoring.enabled) {
        scoredFieldCount += 1;
        totalScoringWeight += field.scoring.weight ?? 0;
        if (field.scoring.weight !== undefined && (field.scoring.weight < 0 || field.scoring.weight > 100)) {
          addIssue(`“${field.label}” ต้องมีน้ำหนักอยู่ระหว่าง 0–100`, [...fieldPath, 'scoring', 'weight']);
        }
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
  if (scoredFieldCount > 0 && Math.abs(totalScoringWeight - 100) > 0.001) {
    addIssue(`น้ำหนักรวมของคำถามให้คะแนนต้องเท่ากับ 100% (ปัจจุบัน ${Number(totalScoringWeight.toFixed(2))}%)`, ['sections']);
  }
});

export function validateDraft(draft: FormDraft): string[] {
  const result = formDraftSchema.safeParse(draft);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}
