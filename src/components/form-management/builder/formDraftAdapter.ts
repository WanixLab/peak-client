import type { FormDraft, FormDto, FormVersionDetailDto } from '@/models';

function numberOrUndefined(value: string | number | null | undefined): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : undefined;
}

/** แปลง schema จาก API กลับเป็น draft ชุดเดียวกับที่ builder และ renderer ใช้ */
export function versionToDraft(
  form: Pick<FormDto, 'code' | 'name' | 'description' | 'department_id' | 'form_category_id' | 'tags' | 'is_private' | 'is_template'>,
  version: FormVersionDetailDto,
): FormDraft {
  return {
    code: form.code,
    name: form.name,
    description: form.description ?? '',
    department_id: form.department_id,
    form_category_id: form.form_category_id,
    tag_ids: form.tags.map((tag) => tag.id),
    is_private: form.is_private,
    is_template: form.is_template,
    version_name: version.name,
    version_description: version.description ?? '',
    sections: version.form_sections.map((section) => ({
      id: section.id,
      label: section.label,
      description: section.description ?? '',
      fields: section.form_fields.map((field) => {
        const validation = (type: string) =>
          field.form_field_validations.find((item) => item.validation_type === type);
        const scoring = field.form_field_scoring;
        return {
          conditions: version.form_sections.flatMap((part) => part.form_fields).flatMap((source) =>
            (source.form_field_conditions_form_field_conditions_source_field_idToform_fields ?? [])
              .filter((rule) => rule.target_field_id === field.id)
              .map((rule) => ({ source_field_code: source.field_code, operator: rule.operator, action: rule.action_type, compare_value: rule.compare_value ?? '' }))),
          id: field.id,
          field_code: field.field_code,
          field_type: field.field_type,
          label: field.label,
          description: field.description ?? '',
          placeholder: field.placeholder ?? '',
          default_value: field.default_value ?? '',
          is_required: field.is_required,
          is_read_only: field.is_read_only,
          min_value: numberOrUndefined(validation('min')?.value_number),
          max_value: numberOrUndefined(validation('max')?.value_number),
          max_length: numberOrUndefined(validation('max_length')?.value_number),
          step: numberOrUndefined(validation('step')?.value_number),
          options: field.form_field_options.map((option) => ({
            id: option.id,
            option_code: option.option_code,
            label: option.label,
            value: option.value,
            score: numberOrUndefined(option.score),
          })),
          scoring: {
            enabled: Boolean(scoring),
            scoring_type: scoring?.scoring_type ?? 'numeric',
            min_score: numberOrUndefined(scoring?.min_score),
            max_score: numberOrUndefined(scoring?.max_score),
            weight: numberOrUndefined(scoring?.weight),
            can_use_decimal: scoring?.can_use_decimal ?? false,
          },
        };
      }),
    })),
  };
}
