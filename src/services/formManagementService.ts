import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  CreateCompleteFormInput,
  CreateCompleteFormResult,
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
  UpdateCompleteFormInput,
  UpdateCompleteFormResult,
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

export async function updateCompleteForm({
  form_id,
  version_id,
  draft,
}: UpdateCompleteFormInput): Promise<UpdateCompleteFormResult> {
  const schemaResponse = await apiClient.put<ApiEnvelope<FormVersionDetailDto>>(
    `/form-builder/versions/${version_id}/schema`,
    {
      name: draft.version_name.trim(),
      description: draft.description.trim() || undefined,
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
  const formResponse = await apiClient.put<ApiEnvelope<FormDto>>(
    `/form-builder/forms/${form_id}`,
    {
      department_id: draft.department_id,
      form_category_id: draft.form_category_id,
      name: draft.name.trim(),
      description: draft.description.trim() || undefined,
      is_template: draft.is_template,
      is_private: draft.is_private,
      tag_ids: draft.tag_ids,
    },
  );
  return {
    form: formResponse.data,
    version: schemaResponse.data,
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

/**
 * สร้าง form พร้อม draft version และ schema ทั้งชุดผ่าน endpoint ย่อยของ
 * Form Builder API ตามลำดับ Form → Version → Section → Field → Config.
 */
export async function createCompleteForm({
  form_status_id,
  version_status_id,
  draft,
}: CreateCompleteFormInput): Promise<CreateCompleteFormResult> {
  const formResponse = await apiClient.post<ApiEnvelope<FormDto>>(
    '/form-builder/forms',
    {
      status_id: form_status_id,
      department_id: draft.department_id,
      form_category_id: draft.form_category_id,
      code: draft.code.trim(),
      name: draft.name.trim(),
      description: draft.description.trim() || undefined,
      is_template: draft.is_template,
      is_private: draft.is_private,
      tag_ids: draft.tag_ids,
      initial_version_name: draft.version_name.trim(),
      initial_version_status_id: version_status_id,
    },
  );

  const form = formResponse.data;
  const version = form.versions.find((item) => item.version_no === 1) ?? form.versions[0];
  if (!version) {
    throw new Error('สร้างฟอร์มแล้ว แต่ API ไม่ได้คืน version สำหรับบันทึกคำถาม');
  }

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
    }
  }

  return {
    form,
    version_id: version.id,
    section_count: draft.sections.length,
    field_count: fieldCount,
  };
}
