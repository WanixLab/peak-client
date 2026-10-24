import { resolveConditions } from '@/components/form-management/conditionalLogic';
import { isNumericField, isOptionField } from '@/components/form-management/builder/formBuilder';
import type { FormDraft } from '@/models';
import { hasAnswer, sectionAnswers } from '@/data/myEvaluations';

export interface AnswerIssue { section: number; label: string; message: string }

/** Validate the field types used by the preview forms, including false/zero answers. */
export function validatePreviewAnswers(draft: FormDraft, answers: Record<string, unknown>): AnswerIssue[] {
  const issues: AnswerIssue[] = [];
  const states = resolveConditions(draft, answers);
  draft.sections.forEach((part, index) => {
    const values = sectionAnswers(answers, index);
    part.fields.forEach((field) => {
      const state = states.get(field.field_code)!;
      if (!state.visible || !state.enabled) return;
      const value = values[field.field_code];
      const add = (message: string) => issues.push({ section: index, label: field.label, message });
      if (!hasAnswer(value)) {
        if (field.is_required) add('กรุณาตอบคำถามนี้');
        return;
      }
      if (isNumericField(field.field_type)) {
        if (typeof value !== 'number' || !Number.isFinite(value)) add('กรุณาระบุตัวเลข');
        else if ((field.min_value !== undefined && value < field.min_value) || (field.max_value !== undefined && value > field.max_value)) add(`กรุณาระบุคะแนน ${field.min_value ?? 0}–${field.max_value ?? 100}`);
        else if (!field.scoring.can_use_decimal && !Number.isInteger(value)) add('กรุณาระบุคะแนนเป็นจำนวนเต็ม');
      } else if (field.field_type === 'yes_no') {
        if (typeof value !== 'boolean') add('กรุณาเลือกคำตอบ');
      } else if (field.field_type === 'checkbox') {
        if (!Array.isArray(value) || value.some((item) => !field.options.some((option) => option.value === item))) add('กรุณาเลือกจากตัวเลือกที่กำหนด');
      } else if (isOptionField(field.field_type)) {
        if (!field.options.some((option) => option.value === value)) add('กรุณาเลือกจากตัวเลือกที่กำหนด');
      } else if (typeof value !== 'string') add('กรุณาระบุข้อความ');
      else if (field.max_length && value.length > field.max_length) add(`ระบุข้อความไม่เกิน ${field.max_length} ตัวอักษร`);
    });
  });
  return issues;
}
