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
import sectionTemplatesConfigJson from '@/config/domain/sectionTemplates.config.json';

export interface SectionTemplateOptionConfig { label: string; score?: number }
export interface SectionTemplateFieldConfig {
  type: string;
  label: string;
  description?: string;
  required?: boolean;
  maxLength?: number;
  options?: SectionTemplateOptionConfig[];
  optionSet?: string;
  scoring?: { min?: number; max?: number; decimal?: boolean };
}
export interface SectionTemplateConfig {
  id: string;
  label: string;
  description: string;
  icon: string;
  color: string;
  sections: { label?: string; repeatFor?: string[]; description?: string; fields: SectionTemplateFieldConfig[] }[];
}
export const SECTION_TEMPLATE_CONFIG = sectionTemplatesConfigJson as unknown as {
  optionSets: Record<string, SectionTemplateOptionConfig[]>;
  templates: SectionTemplateConfig[];
};

/** id ของชุดหัวข้อประเมิน — กำหนดใน `src/config/domain/sectionTemplates.config.json` */
export type SectionTemplateId = string;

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

/**
 * UUID ที่ใช้ได้ทุกที่ — crypto.randomUUID มีเฉพาะหน้าที่เปิดผ่าน https หรือ localhost
 * หน้าที่เปิดผ่าน http (เช่น เครื่อง dev) เรียกแล้วพังทั้งหน้า จึงสร้างเองจาก getRandomValues แทน
 */
export function newUuid(): string {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === "function") return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  if (typeof cryptoApi?.getRandomValues === "function") cryptoApi.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const randomId = (prefix: string) => `${prefix}-${newUuid()}`;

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

/** ชุดหัวข้อประเมิน — แก้/เพิ่มที่ `sectionTemplates.config.json` ไม่ต้องแก้โค้ด */
export const SECTION_TEMPLATES: BuilderPresetMeta<SectionTemplateId>[] = SECTION_TEMPLATE_CONFIG.templates.map(
  ({ id, label, description }) => ({ id, label, description }),
);

/** สร้างส่วนและคำถามตามชุดหัวข้อใน config (`repeatFor` = สร้างส่วนซ้ำหนึ่งส่วนต่อหัวข้อ) */
export function createSectionsFromTemplate(
  templateId: SectionTemplateId,
  sectionSequence: number,
  firstFieldSequence: number,
): { sections: BuilderSectionDraft[]; nextFieldSequence: number } {
  const template = SECTION_TEMPLATE_CONFIG.templates.find((item) => item.id === templateId);
  let sequence = firstFieldSequence;
  let sectionIndex = 0;
  const buildField = (spec: SectionTemplateFieldConfig): BuilderFieldDraft => {
    sequence += 1;
    const base = createField(spec.type as FormFieldType, sequence);
    const optionSpecs = spec.options ?? (spec.optionSet ? SECTION_TEMPLATE_CONFIG.optionSets[spec.optionSet] : undefined);
    return {
      ...base,
      label: spec.label,
      ...(spec.description ? { description: spec.description } : {}),
      ...(spec.required ? { is_required: true } : {}),
      ...(spec.maxLength ? { max_length: spec.maxLength } : {}),
      ...(optionSpecs ? { options: optionSpecs.map((item, index) => option(item.label, index, item.score)) } : {}),
      ...(spec.scoring
        ? { scoring: { ...base.scoring, min_score: spec.scoring.min ?? base.scoring.min_score, max_score: spec.scoring.max ?? base.scoring.max_score, can_use_decimal: spec.scoring.decimal ?? base.scoring.can_use_decimal } }
        : {}),
    };
  };
  const sections = (template?.sections ?? []).flatMap((spec) =>
    (spec.repeatFor ?? [spec.label ?? '']).map((label) => ({
      ...createSection(sectionSequence + sectionIndex++),
      ...(label ? { label } : {}),
      description: spec.description ?? '',
      fields: spec.fields.map(buildField),
    })),
  );
  return { sections, nextFieldSequence: sequence };
}

export function createSection(sequence: number): BuilderSectionDraft {
  return {
    id: randomId('section'),
    label: `ส่วนที่ ${sequence}`,
    description: '',
    fields: [],
  };
}

/**
 * Copy a whole section with its questions. Question codes must be new, so
 * conditions between questions inside the section are pointed at the copies;
 * conditions on questions outside it keep their source.
 */
export function duplicateSection(
  section: BuilderSectionDraft,
  sectionIndex: number,
  firstFieldSequence: number,
): { section: BuilderSectionDraft; nextFieldSequence: number } {
  let sequence = firstFieldSequence;
  const codes = new Map(section.fields.map((field) => {
    sequence += 1;
    return [field.field_code, `FIELD_${String(sequence).padStart(3, '0')}`];
  }));
  return {
    section: {
      ...section,
      id: randomId('section'),
      label: `${section.label.trim() || `ส่วนที่ ${sectionIndex + 1}`} (สำเนา)`,
      fields: section.fields.map((field) => ({
        ...field,
        id: newUuid(),
        field_code: codes.get(field.field_code) ?? field.field_code,
        options: field.options.map((item) => ({ ...item, id: newUuid() })),
        scoring: { ...field.scoring },
        conditions: field.conditions?.map((rule) => ({
          ...rule,
          source_field_code: codes.get(rule.source_field_code) ?? rule.source_field_code,
        })),
      })),
    },
    nextFieldSequence: sequence,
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
  number: { label: 'คะแนน / ตัวเลข', defaultLabel: 'กรอกคะแนนประเมิน', hint: 'ให้ตัวเลขในช่วงที่กำหนด เลือกได้ว่าเป็นช่องกรอกหรือแถบเลื่อน' },
  date: { label: 'วันที่', defaultLabel: 'เลือกวันที่', hint: 'เลือกวันที่จากปฏิทิน' },
  datetime: { label: 'วันที่และเวลา', defaultLabel: 'เลือกวันที่และเวลา', hint: 'เลือกวันที่และเวลา' },
  radio: { label: 'เลือกหนึ่งคำตอบ', defaultLabel: 'เลือกผลการประเมินหนึ่งคำตอบ', hint: 'รายการวงกลม เลือกได้ข้อเดียว เหมาะกับตัวเลือกที่ไม่มีลำดับ' },
  checkbox: { label: 'เลือกหลายคำตอบ', defaultLabel: 'เลือกผลการประเมินได้หลายคำตอบ', hint: 'การ์ดตัวเลือก เลือกได้หลายข้อ' },
  dropdown: { label: 'รายการตัวเลือก', defaultLabel: 'เลือกจากรายการ', hint: 'เมนูดรอปดาวน์ เหมาะกับตัวเลือกจำนวนมาก' },
  yes_no: { label: 'ใช่ / ไม่ใช่', defaultLabel: 'ผลการประเมินใช่หรือไม่', hint: 'สองปุ่ม ใช้แทนผ่าน/ไม่ผ่านได้' },
  rating_scale: { label: 'ระดับคะแนน', defaultLabel: 'โปรดเลือกระดับคะแนน', hint: 'ปุ่มตัวเลขเรียงจากต่ำไปสูง พร้อมคำอธิบายแต่ละระดับ' },
  likert: { label: 'ระดับความเห็น', defaultLabel: 'โปรดเลือกระดับความคิดเห็น', hint: 'แถบ 5 ช่อง ไม่เห็นด้วย → เห็นด้วย' },
  emoji: { label: 'ความพึงพอใจ', defaultLabel: 'คุณพึงพอใจเพียงใด', hint: 'อีโมจิ 5 หน้า กดหน้าที่ตรงกับความรู้สึก' },
  star_rating: { label: 'ให้ดาว', defaultLabel: 'ให้คะแนนเป็นดาว', hint: 'ดาวเรียงกัน กดครึ่งดาวได้' },
  linear_scale: { label: 'คะแนน / ตัวเลข', defaultLabel: 'ให้คะแนนตามสเกล', hint: 'แถบเลื่อนพร้อมช่องกรอก เช่น 0 ถึง 10' },
};

/**
 * The question library and the "ชนิดคำตอบ" menu read this one list, so they
 * always offer the same types in the same order. 'text' and the date types are
 * still rendered for older forms but are no longer offered. 'linear_scale' is
 * offered through 'number': it is the same question answered with a slider.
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
  'number',
];

/** The library entry a type belongs to: the slider is a display style of the number question. */
export function libraryFieldType(type: FormFieldType): FormFieldType {
  return type === 'linear_scale' ? 'number' : type;
}

/** Switch a number question between a typed box and a slider, keeping its range, label and scoring. */
export function withNumberDisplay(field: BuilderFieldDraft, display: 'number' | 'linear_scale'): Partial<BuilderFieldDraft> {
  if (display === 'number') return { field_type: display };
  // The slider moves in whole numbers, so a decimal range is rounded inwards.
  const range = {
    min_value: field.min_value === undefined ? undefined : Math.ceil(field.min_value),
    max_value: field.max_value === undefined ? undefined : Math.floor(field.max_value),
  };
  return { field_type: display, ...withNumericSettings({ ...field, field_type: display }, range) };
}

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
      // Always a typed box: turning scoring on must not change the question into a scale.
      return { ...options, 'ui:widget': 'NumberInputWidget' };
    case 'radio':
      // A plain list, not the numbered scale: the numbers would read as scores.
      return { ...options, 'ui:widget': 'ChoiceCardWidget' };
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
