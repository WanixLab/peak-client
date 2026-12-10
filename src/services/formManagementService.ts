import { conditionErrors } from '@/components/form-management/conditionalLogic';
import type { FormDraft } from '@/models';
import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  CloneFormAsTemplateInput,
  CreateFormTagInput,
  CreateCompleteFormInput,
  CreateCompleteFormResult,
  CreateFormVersionInput,
  FormBuilderMetadataDto,
  FormCategoryDto,
  FormDto,
  FormFieldDto,
  FormListQuery,
  FormListResult,
  FormListSummaryDto,
  FormSectionDto,
  FormTagDto,
  FormVersionDetailDto,
  FormVersionReadinessDto,
  InstantiateTemplateInput,
  InstantiateTemplateResult,
  TemplateLibrarySummaryDto,
  UpdateCompleteFormInput,
  UpdateCompleteFormResult,
  UpdateFormTagInput,
} from '@/models';

interface CreatedOptionDto {
  id: string;
}

interface CreatedValidationDto {
  id: string;
}

interface CreatedScoringDto {
  id: string;
}

export async function listForms(query: FormListQuery = {}): Promise<FormListResult> {
  const response = await apiClient.get<ApiEnvelope<FormListResult>>(
    '/form-builder/forms',
    { query: { ...query } },
  );
  return response.data;
}

export async function listTemplates(
  query: Omit<FormListQuery, 'is_template'> = {},
): Promise<FormListResult> {
  const response = await apiClient.get<ApiEnvelope<FormListResult>>(
    '/template-library',
    { query: { ...query } },
  );
  return response.data;
}

export async function getTemplateSummary(): Promise<TemplateLibrarySummaryDto> {
  const response = await apiClient.get<ApiEnvelope<TemplateLibrarySummaryDto>>(
    '/template-library/summary',
  );
  return response.data;
}

export async function instantiateTemplate(
  id: string,
  input: InstantiateTemplateInput,
): Promise<InstantiateTemplateResult> {
  const response = await apiClient.post<ApiEnvelope<InstantiateTemplateResult>>(
    `/template-library/${id}/instantiate`,
    input,
  );
  return response.data;
}

export async function getFormSummary(): Promise<FormListSummaryDto> {
  const response = await apiClient.get<ApiEnvelope<FormListSummaryDto>>(
    '/form-builder/forms/summary',
  );
  return response.data;
}

export async function getForm(id: string): Promise<FormDto> {
  const response = await apiClient.get<ApiEnvelope<FormDto>>(
    `/form-builder/forms/${id}`,
  );
  return response.data;
}

export async function getFormVersion(id: string): Promise<FormVersionDetailDto> {
  const response = await apiClient.get<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/versions/${id}`,
  );
  return response.data;
}

export async function createFormVersion({
  form_id,
  ...input
}: CreateFormVersionInput): Promise<FormVersionDetailDto> {
  const response = await apiClient.post<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/forms/${form_id}/versions`,
    input,
  );
  return response.data;
}

export async function checkFormVersionReadiness(
  id: string,
): Promise<FormVersionReadinessDto> {
  const response = await apiClient.get<ApiEnvelope<FormVersionReadinessDto>>(
    `/form-builder/versions/${id}/readiness`,
  );
  return response.data;
}

export async function publishFormVersion(
  id: string,
  statusCode: string,
): Promise<FormVersionDetailDto> {
  const response = await apiClient.post<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/versions/${id}/publish`,
    { status_code: statusCode },
  );
  return response.data;
}

export async function deleteFormVersion(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/form-builder/versions/${id}`);
}

export async function deactivateFormVersion(id: string): Promise<FormVersionDetailDto> {
  const response = await apiClient.post<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/versions/${id}/deactivate`,
    {},
  );
  return response.data;
}

export async function reactivateFormVersion(id: string): Promise<FormVersionDetailDto> {
  const response = await apiClient.post<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/versions/${id}/reactivate`,
    {},
  );
  return response.data;
}

export async function archiveForm(id: string): Promise<FormDto> {
  const response = await apiClient.post<ApiEnvelope<FormDto>>(
    `/form-builder/forms/${id}/archive`,
    {},
  );
  return response.data;
}

export async function restoreForm(id: string): Promise<FormDto> {
  const response = await apiClient.post<ApiEnvelope<FormDto>>(
    `/form-builder/forms/${id}/restore`,
    {},
  );
  return response.data;
}

export async function cloneFormAsTemplate(
  id: string,
  input: CloneFormAsTemplateInput,
): Promise<FormDto> {
  const response = await apiClient.post<ApiEnvelope<FormDto>>(
    `/form-builder/forms/${id}/clone-as-template`,
    input,
  );
  return response.data;
}

async function saveConditions(draft: FormDraft, fields: Array<{ id: string; field_code: string }>): Promise<void> {
  const ids = new Map(fields.map((field) => [field.field_code, field.id]));
  for (const target of draft.sections.flatMap((section) => section.fields)) {
    for (const rule of target.conditions ?? []) {
      const sourceId = ids.get(rule.source_field_code);
      const targetId = ids.get(target.field_code);
      if (!sourceId || !targetId) throw new Error('ไม่พบคำถามสำหรับบันทึกเงื่อนไข');
      await apiClient.post(`/form-builder/fields/${sourceId}/conditions`, {
        target_field_id: targetId, operator: rule.operator, action_type: rule.action,
        compare_value: ['is_empty', 'is_not_empty'].includes(rule.operator) ? undefined : rule.compare_value,
      });
    }
  }
}

export async function updateCompleteForm({
  form_id,
  version_id,
  draft,
}: UpdateCompleteFormInput): Promise<UpdateCompleteFormResult> {
  const errors = conditionErrors(draft);
  if (errors.length) throw new Error(errors.join('\n'));
  const schemaResponse = await apiClient.put<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/versions/${version_id}/schema`,
    {
      name: draft.version_name.trim(),
      description: draft.version_description.trim() || undefined,
      sections: draft.sections.map((section, sectionIndex) => ({
        label: section.label.trim(),
        description: section.description.trim() || undefined,
        sort_order: sectionIndex + 1,
        fields: section.fields.map((field, fieldIndex) => ({
          field_code: field.field_code,
          field_type: field.field_type,
          label: field.label.trim(),
          description: field.description.trim() || undefined,
          placeholder: field.placeholder.trim() || undefined,
          default_value: field.default_value.trim() || undefined,
          is_required: field.is_required,
          is_read_only: field.is_read_only,
          sort_order: fieldIndex + 1,
          options: field.options.map((option, optionIndex) => ({
            option_code: option.option_code,
            label: option.label.trim(),
            value: option.value.trim() || option.option_code,
            score: option.score,
            sort_order: optionIndex + 1,
          })),
          validations: [
            ...(field.max_length === undefined ? [] : [{ validation_type: 'max_length', value_number: field.max_length, error_message: `กรอกได้ไม่เกิน ${field.max_length} ตัวอักษร` }]),
            ...(field.min_value === undefined ? [] : [{ validation_type: 'min', value_number: field.min_value, error_message: `ค่าต้องไม่น้อยกว่า ${field.min_value}` }]),
            ...(field.max_value === undefined ? [] : [{ validation_type: 'max', value_number: field.max_value, error_message: `ค่าต้องไม่เกิน ${field.max_value}` }]),
            ...(field.step === undefined ? [] : [{ validation_type: 'step', value_number: field.step }]),
          ],
          scoring: field.scoring.enabled
            ? {
                scoring_type: field.scoring.scoring_type,
                min_score: field.scoring.min_score,
                max_score: field.scoring.max_score,
                weight: field.scoring.weight,
                can_use_decimal: field.scoring.scoring_type === 'option'
                  ? field.options.some((option) => typeof option.score === 'number' && !Number.isInteger(option.score))
                  : field.scoring.can_use_decimal,
              }
            : undefined,
        })),
      })),
    },
  );
  await saveConditions(draft, schemaResponse.data.form_sections.flatMap((section) => section.form_fields));
  const savedVersion = await getFormVersion(version_id);
  const formResponse = await apiClient.put<ApiEnvelope<FormDto>>(
    `/form-builder/forms/${form_id}`,
    {
      department_id: draft.department_id,
      form_category_id: draft.form_category_id,
      name: draft.name.trim(),
      description: draft.description.trim() || undefined,
      is_private: draft.is_private,
      tag_ids: draft.tag_ids,
    },
  );
  return {
    form: formResponse.data,
    version: savedVersion,
    section_count: draft.sections.length,
    field_count: draft.sections.reduce((sum, section) => sum + section.fields.length, 0),
  };
}

export async function getBuilderMetadata(): Promise<FormBuilderMetadataDto> {
  const response = await apiClient.get<ApiEnvelope<FormBuilderMetadataDto>>(
    '/form-builder/metadata',
  );
  return response.data;
}

export async function listCategories(): Promise<FormCategoryDto[]> {
  const response = await apiClient.get<ApiEnvelope<FormCategoryDto[]>>(
    '/form-builder/categories',
  );
  return response.data;
}

export async function listTags(): Promise<FormTagDto[]> {
  const response = await apiClient.get<ApiEnvelope<FormTagDto[]>>(
    '/form-builder/tags',
  );
  return response.data;
}

export async function createTag(input: CreateFormTagInput): Promise<FormTagDto> {
  const response = await apiClient.post<ApiEnvelope<FormTagDto>>(
    '/form-builder/tags',
    input,
  );
  return response.data;
}

export async function updateTag(
  id: string,
  input: UpdateFormTagInput,
): Promise<FormTagDto> {
  const response = await apiClient.put<ApiEnvelope<FormTagDto>>(
    `/form-builder/tags/${id}`,
    input,
  );
  return response.data;
}

export async function deleteTag(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/form-builder/tags/${id}`);
}

/**
 * สร้าง form พร้อม draft version และ schema ทั้งชุดผ่าน endpoint ย่อยของ
 * Form Builder API ตามลำดับ Form → Version → Section → Field → Config.
 */
export async function createCompleteForm({
  form_status_code,
  version_status_code,
  draft,
}: CreateCompleteFormInput): Promise<CreateCompleteFormResult> {
  const errors = conditionErrors(draft);
  if (errors.length) throw new Error(errors.join('\n'));
  const formResponse = await apiClient.post<ApiEnvelope<FormDto>>(
    '/form-builder/forms',
    {
      status_code: form_status_code,
      department_id: draft.department_id,
      form_category_id: draft.form_category_id,
      code: draft.code.trim(),
      name: draft.name.trim(),
      description: draft.description.trim() || undefined,
      is_template: draft.is_template,
      is_private: draft.is_private,
      tag_ids: draft.tag_ids,
      initial_version_name: draft.version_name.trim(),
      initial_version_description: draft.version_description.trim() || undefined,
      initial_version_status_code: version_status_code,
    },
  );

  const form = formResponse.data;
  const version = form.versions.find((item) => item.version_no === 1) ?? form.versions[0];
  if (!version) {
    throw new Error('สร้างฟอร์มแล้ว แต่ API ไม่ได้คืน version สำหรับบันทึกคำถาม');
  }

  const createdFields: FormFieldDto[] = [];
  let fieldCount = 0;
  for (const [sectionIndex, section] of draft.sections.entries()) {
    const sectionResponse = await apiClient.post<ApiEnvelope<FormSectionDto>>(
      `/form-builder/versions/${version.id}/sections`,
      {
        label: section.label.trim(),
        description: section.description.trim() || undefined,
        sort_order: sectionIndex + 1,
      },
    );

    for (const [fieldIndex, field] of section.fields.entries()) {
      const fieldResponse = await apiClient.post<ApiEnvelope<FormFieldDto>>(
        `/form-builder/sections/${sectionResponse.data.id}/fields`,
        {
          field_code: field.field_code,
          field_type: field.field_type,
          label: field.label.trim(),
          description: field.description.trim() || undefined,
          placeholder: field.placeholder.trim() || undefined,
          default_value: field.default_value.trim() || undefined,
          is_required: field.is_required,
          is_read_only: field.is_read_only,
          sort_order: fieldIndex + 1,
        },
      );
      createdFields.push(fieldResponse.data);
      fieldCount += 1;
      const fieldId = fieldResponse.data.id;

      for (const [optionIndex, option] of field.options.entries()) {
        await apiClient.post<ApiEnvelope<CreatedOptionDto>>(
          `/form-builder/fields/${fieldId}/options`,
          {
            option_code: option.option_code,
            label: option.label.trim(),
            value: option.value.trim() || option.option_code,
            score: option.score,
            sort_order: optionIndex + 1,
          },
        );
      }

      if (field.scoring.enabled) {
        await apiClient.put<ApiEnvelope<CreatedScoringDto>>(
          `/form-builder/fields/${fieldId}/scoring`,
          {
            scoring_type: field.scoring.scoring_type,
            min_score: field.scoring.min_score,
            max_score: field.scoring.max_score,
            weight: field.scoring.weight,
            can_use_decimal: field.scoring.scoring_type === 'option'
              ? field.options.some((option) => typeof option.score === 'number' && !Number.isInteger(option.score))
              : field.scoring.can_use_decimal,
          },
        );
      }

      if (field.max_length !== undefined) {
        await apiClient.post<ApiEnvelope<CreatedValidationDto>>(
          `/form-builder/fields/${fieldId}/validations`,
          {
            validation_type: 'max_length',
            value_number: field.max_length,
            error_message: `กรอกได้ไม่เกิน ${field.max_length} ตัวอักษร`,
          },
        );
      }
      if (field.min_value !== undefined) {
        await apiClient.post<ApiEnvelope<CreatedValidationDto>>(
          `/form-builder/fields/${fieldId}/validations`,
          {
            validation_type: 'min',
            value_number: field.min_value,
            error_message: `ค่าต้องไม่น้อยกว่า ${field.min_value}`,
          },
        );
      }
      if (field.max_value !== undefined) {
        await apiClient.post<ApiEnvelope<CreatedValidationDto>>(
          `/form-builder/fields/${fieldId}/validations`,
          {
            validation_type: 'max',
            value_number: field.max_value,
            error_message: `ค่าต้องไม่เกิน ${field.max_value}`,
          },
        );
      }
      if (field.step !== undefined) {
        await apiClient.post<ApiEnvelope<CreatedValidationDto>>(
          `/form-builder/fields/${fieldId}/validations`,
          { validation_type: 'step', value_number: field.step },
        );
      }
    }
  }

  await saveConditions(draft, createdFields);
  return {
    form,
    version_id: version.id,
    section_count: draft.sections.length,
    field_count: fieldCount,
  };
}
