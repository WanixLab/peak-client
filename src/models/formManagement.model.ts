import type { PagedResult, PaginationQuery } from './api.model';

export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'date'
  | 'datetime'
  | 'radio'
  | 'checkbox'
  | 'dropdown'
  | 'yes_no';

export type FormScoringType = 'numeric' | 'option' | 'manual';

export interface FormCategoryDto {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface FormTagDto {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

export interface FormBuilderMetadataDto {
  field_types: FormFieldType[];
  validation_types: string[];
  scoring_types: string[];
  condition_operators: string[];
  condition_actions: string[];
}

export interface FormVersionSummaryDto {
  id: string;
  status_id: string;
  version_no: number;
  name: string;
  description: string | null;
  published_at: string | null;
  created_at: string;
  statuses?: FormStatusSummaryDto;
}

export interface FormStatusSummaryDto {
  id: string;
  code: string;
  name: string;
}

export interface FormDepartmentSummaryDto {
  id: string;
  code: string;
  name: string;
}

export interface FormCategorySummaryDto {
  id: string;
  name: string;
}

export interface FormDto {
  id: string;
  status_id: string;
  department_id: string | null;
  form_category_id: string | null;
  code: string;
  name: string;
  description: string | null;
  is_template: boolean;
  is_private: boolean;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
  statuses: FormStatusSummaryDto;
  departments: FormDepartmentSummaryDto | null;
  form_categories: FormCategorySummaryDto | null;
  tags: FormTagDto[];
  versions: FormVersionSummaryDto[];
}

export interface FormListQuery extends PaginationQuery {
  status_id?: string;
  department_id?: string;
  form_category_id?: string;
  tag_id?: string;
  is_template?: boolean;
  is_private?: boolean;
}

export type FormListResult = PagedResult<FormDto>;

export interface FormListSummaryDto {
  total: number;
  published: number;
  draft: number;
  templates: number;
}

export interface FormSectionDto {
  id: string;
  form_version_id: string;
  label: string;
  description: string | null;
  sort_order: number;
}

export interface FormFieldDto {
  id: string;
  form_section_id: string;
  field_code: string;
  field_type: FormFieldType;
  label: string;
  description: string | null;
  placeholder: string | null;
  default_value: string | null;
  is_required: boolean;
  is_read_only: boolean;
  sort_order: number;
}

export interface FormFieldValidationDto {
  id: string;
  validation_type: string;
  value_text: string | null;
  value_number: string | number | null;
  error_message: string | null;
}

export interface FormFieldScoringDto {
  id: string;
  scoring_type: FormScoringType;
  min_score: string | number | null;
  max_score: string | number | null;
  weight: string | number | null;
  can_use_decimal: boolean;
}

export interface FormFieldOptionDto {
  id: string;
  option_code: string;
  label: string;
  value: string;
  score: string | number | null;
  sort_order: number;
}

export interface FormVersionFieldDto extends FormFieldDto {
  form_field_validations: FormFieldValidationDto[];
  form_field_scoring: FormFieldScoringDto | null;
  form_field_options: FormFieldOptionDto[];
}

export interface FormVersionSectionDto extends FormSectionDto {
  form_fields: FormVersionFieldDto[];
}

export interface FormVersionDetailDto extends FormVersionSummaryDto {
  form_id: string;
  forms: Pick<FormDto, 'id' | 'code' | 'name' | 'is_template' | 'is_private'>;
  form_sections: FormVersionSectionDto[];
}

export interface BuilderOptionDraft {
  id: string;
  option_code: string;
  label: string;
  value: string;
  score?: number;
}

export interface BuilderScoringDraft {
  enabled: boolean;
  scoring_type: FormScoringType;
  min_score?: number;
  max_score?: number;
  weight?: number;
  can_use_decimal: boolean;
}

export interface BuilderFieldDraft {
  id: string;
  field_code: string;
  field_type: FormFieldType;
  label: string;
  description: string;
  placeholder: string;
  default_value: string;
  is_required: boolean;
  is_read_only: boolean;
  min_value?: number;
  max_value?: number;
  max_length?: number;
  options: BuilderOptionDraft[];
  scoring: BuilderScoringDraft;
}

export interface BuilderSectionDraft {
  id: string;
  label: string;
  description: string;
  fields: BuilderFieldDraft[];
}

export interface FormDraft {
  code: string;
  name: string;
  description: string;
  department_id: string | null;
  form_category_id: string | null;
  tag_ids: string[];
  is_private: boolean;
  is_template: boolean;
  version_name: string;
  sections: BuilderSectionDraft[];
}

export interface CreateCompleteFormInput {
  form_status_id: string;
  version_status_id: string;
  draft: FormDraft;
}

export interface CreateCompleteFormResult {
  form: FormDto;
  version_id: string;
  section_count: number;
  field_count: number;
}

export interface UpdateCompleteFormInput {
  form_id: string;
  version_id: string;
  draft: FormDraft;
}

export interface UpdateCompleteFormResult {
  form: FormDto;
  version: FormVersionDetailDto;
  section_count: number;
  field_count: number;
}
