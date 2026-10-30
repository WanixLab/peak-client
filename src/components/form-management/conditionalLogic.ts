import type { BuilderConditionDraft, FormDraft } from '@/models';
import { richTextToPlainText } from './renderer/richText';
import { isNumericField, isOptionField } from './builder/formBuilder';

export const CONDITION_OPERATORS = {
  equals: 'เท่ากับ', not_equals: 'ไม่เท่ากับ', contains: 'มีคำตอบ / ข้อความ',
  not_contains: 'ไม่มีคำตอบ / ข้อความ', greater_than: 'มากกว่า',
  greater_than_or_equal: 'มากกว่าหรือเท่ากับ', less_than: 'น้อยกว่า',
  less_than_or_equal: 'น้อยกว่าหรือเท่ากับ', is_empty: 'ยังไม่ตอบ', is_not_empty: 'ตอบแล้ว',
};
export const CONDITION_ACTIONS = { show: 'แสดงเมื่อ', hide: 'ซ่อนเมื่อ', enable: 'เปิดให้กรอกเมื่อ', disable: 'ปิดการกรอกเมื่อ' };
export function isEmptyAnswer(value: unknown): boolean {
  return value == null || value === '' || (Array.isArray(value) && !value.length);
}
export function matchesCondition(rule: BuilderConditionDraft, value: unknown): boolean {
  if (rule.operator === 'is_empty') return isEmptyAnswer(value);
  if (rule.operator === 'is_not_empty') return !isEmptyAnswer(value);
  if (isEmptyAnswer(value)) return false;
  const compare = rule.compare_value;
  const equal = Array.isArray(value) ? value.some((item) => String(item) === compare) : String(value) === compare;
  const contains = Array.isArray(value) ? equal : (typeof value === 'string' ? richTextToPlainText(value) : String(value)).includes(compare);
  switch (rule.operator) {
    case 'equals': return equal;
    case 'not_equals': return !equal;
    case 'contains': return contains;
    case 'not_contains': return !contains;
    default: {
      if (Array.isArray(value) || typeof value === 'boolean' || !compare.trim()) return false;
      const a = Number(value), b = Number(compare);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      switch (rule.operator) {
        case 'greater_than': return a > b;
        case 'greater_than_or_equal': return a >= b;
        case 'less_than': return a < b;
        case 'less_than_or_equal': return a <= b;
        default: return false;
      }
    }
  }
}

/** Dependencies are evaluated recursively; inactive answers never trigger downstream rules. */
export function resolveConditions(draft: FormDraft, answers: Record<string, unknown>) {
  const fields = draft.sections.flatMap((section, index) => section.fields.map((field) => ({ field, key: `section_${index + 1}` })));
  const byCode = new Map(fields.map((entry) => [entry.field.field_code, entry]));
  const states = new Map<string, { visible: boolean; enabled: boolean }>();
  const visiting = new Set<string>();
  function resolve(code: string): { visible: boolean; enabled: boolean } {
    const cached = states.get(code);
    if (cached) return cached;
    const entry = byCode.get(code);
    if (!entry || visiting.has(code)) return { visible: false, enabled: false };
    visiting.add(code);
    const rules = entry.field.conditions ?? [];
    const matches = (rule: BuilderConditionDraft) => {
      const source = byCode.get(rule.source_field_code);
      const state = resolve(rule.source_field_code);
      if (!source || !state.visible || !state.enabled) return false;
      const values = answers[source.key] as Record<string, unknown> | undefined;
      return matchesCondition(rule, values?.[rule.source_field_code]);
    };
    const shows = rules.filter((rule) => rule.action === 'show');
    const enables = rules.filter((rule) => rule.action === 'enable');
    const state = {
      visible: shows.every(matches) && !rules.some((rule) => rule.action === 'hide' && matches(rule)),
      enabled: !entry.field.is_read_only && enables.every(matches) && !rules.some((rule) => rule.action === 'disable' && matches(rule)),
    };
    visiting.delete(code);
    states.set(code, state);
    return state;
  }
  fields.forEach(({ field }) => resolve(field.field_code));
  return states;
}

export function activeAnswers(draft: FormDraft, answers: Record<string, unknown>) {
  const states = resolveConditions(draft, answers);
  return Object.fromEntries(draft.sections.map((section, index) => {
    const key = `section_${index + 1}`;
    const values = answers[key] as Record<string, unknown> | undefined;
    return [key, Object.fromEntries(section.fields.filter((field) => {
      const state = states.get(field.field_code)!;
      return state.visible && state.enabled && values?.[field.field_code] !== undefined;
    }).map((field) => [field.field_code, values![field.field_code]]))];
  }));
}

export function conditionErrors(draft: FormDraft): string[] {
  const fields = draft.sections.flatMap((section) => section.fields);
  const byCode = new Map(fields.map((field) => [field.field_code, field]));
  const errors: string[] = [];
  const visited = new Set<string>(), visiting = new Set<string>();
  function visit(code: string) {
    if (visiting.has(code)) { errors.push('เงื่อนไขคำถามอ้างอิงวนกลับ กรุณาแก้ไขคำถามต้นทาง'); return; }
    if (visited.has(code)) return;
    visiting.add(code);
    const field = byCode.get(code);
    for (const rule of field?.conditions ?? []) {
      const source = byCode.get(rule.source_field_code);
      if (!source) errors.push(`“${field?.label}” กรุณาเลือกคำถามต้นทางที่ยังอยู่ในฟอร์ม`);
      else visit(source.field_code);
      if (!(rule.action in CONDITION_ACTIONS) || !(rule.operator in CONDITION_OPERATORS)) errors.push('เงื่อนไขไม่ถูกต้อง');
      if (!['is_empty', 'is_not_empty'].includes(rule.operator)) {
        if (!rule.compare_value.trim()) errors.push(`“${field?.label}” กรุณาระบุคำตอบที่ใช้เปรียบเทียบ`);
        if (['greater_than', 'greater_than_or_equal', 'less_than', 'less_than_or_equal'].includes(rule.operator)
          && (!source || !isNumericField(source.field_type) || !Number.isFinite(Number(rule.compare_value)))) errors.push(`“${field?.label}” เงื่อนไขเปรียบเทียบตัวเลขต้องใช้คำถามและค่าที่เป็นตัวเลข`);
        if (source?.field_type === 'yes_no' && !['true', 'false'].includes(rule.compare_value)) errors.push(`“${field?.label}” กรุณาเลือกใช่หรือไม่ใช่ใหม่`);
        if (source && isOptionField(source.field_type) && source.field_type !== 'yes_no' && !source.options.some((option) => option.value === rule.compare_value)) errors.push(`“${field?.label}” ตัวเลือกต้นทางถูกเปลี่ยนหรือลบ กรุณาเลือกใหม่`);
      }
    }
    visiting.delete(code); visited.add(code);
  }
  fields.forEach((field) => visit(field.field_code));
  return [...new Set(errors)];
}
