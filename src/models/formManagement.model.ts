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
  | 'yes_no'
  | 'rating_scale'
  | 'likert'
  | 'emoji'
  | 'star_rating'
  | 'linear_scale';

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

export interface CreateFormTagInput {
  name: string;
  description?: string;
}

export type UpdateFormTagInput = Partial<CreateFormTagInput>;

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
  can_manage?: boolean;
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
  status_code?: string;
  department_id?: string;
  form_category_id?: string;
  tag_id?: string;
  is_template?: boolean;
  is_private?: boolean;
  archived?: boolean;
}

export type FormListResult = PagedResult<FormDto>;

export interface FormListSummaryDto {
  total: number;
  active: number;
  draft: number;
  templates: number;
  archived: number;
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
  form_field_conditions_form_field_conditions_source_field_idToform_fields?: Array<{
    id: string;
    target_field_id: string;
    operator: ConditionOperator;
    action_type: ConditionAction;
    compare_value: string | null;
  }>;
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
  /** Rubrics of this version with their criteria and levels (oldest first). */
  rubrics?: Array<Omit<RubricDto, 'form_versions'>>;
}

export interface CreateFormVersionInput {
  form_id: string;
  status_code: string;
  name: string;
  description?: string;
  source_version_id?: string;
}

export interface FormVersionReadinessIssueDto {
  code: string;
  path: string;
  message: string;
  /** `error` blocks publishing; `warning` is shown but does not block. */
  severity: 'error' | 'warning';
  /** The page the issue is fixed on. */
  target: 'builder' | 'rubric';
}

export interface FormVersionReadinessDto {
  form_version_id: string;
  is_ready: boolean;
  published_at: string | null;
  issues: FormVersionReadinessIssueDto[];
}

export interface TemplateLibrarySummaryDto {
  total: number;
  ready: number;
  draft: number;
  shared: number;
  archived: number;
}

export interface InstantiateTemplateInput {
  status_code: string;
  version_status_code: string;
  source_version_id?: string;
  department_id?: string | null;
  form_category_id?: string | null;
  code: string;
  name: string;
  description?: string;
  version_name?: string;
  is_private?: boolean;
  tag_ids?: string[];
}

export interface InstantiateTemplateResult {
  form: FormDto;
  version: FormVersionDetailDto;
}

export interface CloneFormAsTemplateInput {
  source_version_id: string;
  name: string;
  description?: string;
  is_private?: boolean;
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
  conditions?: BuilderConditionDraft[];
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
  /** Answer increment of a numeric question — 0.5 lets a star rating take half stars. */
  step?: number;
}

export type ConditionOperator = 'equals' | 'not_equals' | 'greater_than' | 'greater_than_or_equal' | 'less_than' | 'less_than_or_equal' | 'contains' | 'not_contains' | 'is_empty' | 'is_not_empty';
export type ConditionAction = 'show' | 'hide' | 'enable' | 'disable';
export interface BuilderConditionDraft {
  source_field_code: string;
  operator: ConditionOperator;
  action: ConditionAction;
  compare_value: string;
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
  version_description: string;
  sections: BuilderSectionDraft[];
}

export interface CreateCompleteFormInput {
  form_status_code: string;
  version_status_code: string;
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

export type RubricFormulaType =
  | 'sum'
  | 'average'
  | 'weighted_sum'
  | 'weighted_average';

/**
 * Where a rubric's criteria take their score from — fixed per rubric.
 * `FIELD`: the answer of the linked scored question. `LEVEL`: the evaluator
 * picks a rubric level.
 */
export type RubricScoringMode = 'FIELD' | 'LEVEL';

export interface RubricMetadataDto {
  formula_types: RubricFormulaType[];
  scoring_modes?: RubricScoringMode[];
  level_templates: Array<{
    code: 'five_level' | 'three_level';
    name: string;
    level_count: number;
  }>;
}

export interface RubricLevelDto {
  id: string;
  rubric_criteria_id: string;
  level_no: number;
  score: string | number;
  label: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
}

export interface RubricCriterionDto {
  id: string;
  rubric_id: string;
  field_id: string | null;
  label: string;
  description: string | null;
  weight: string | number;
  sort_order: number;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
  rubric_levels: RubricLevelDto[];
}

export interface RubricDto {
  id: string;
  status_id: string;
  form_version_id: string;
  name: string;
  description: string | null;
  formula_type: RubricFormulaType;
  scoring_mode: RubricScoringMode;
  pass_threshold: string | number | null;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
  statuses: FormStatusSummaryDto;
  form_versions: Pick<FormVersionSummaryDto, 'id' | 'version_no' | 'name' | 'published_at'> & {
    form_id: string;
  };
  rubric_criteria: RubricCriterionDto[];
}

export interface SaveRubricInput {
  status_code: string;
  name: string;
  description?: string;
  formula_type: RubricFormulaType;
  scoring_mode: RubricScoringMode;
  pass_threshold?: number | null;
}

export interface SaveRubricCriterionInput {
  field_id?: string | null;
  label: string;
  description?: string;
  weight: number;
  sort_order?: number;
  level_template_code?: 'five_level' | 'three_level';
}

/** Score settings of the question a `field`-mode criterion is linked to. */
export interface SaveCriterionFieldScoringInput {
  min_score?: number | null;
  max_score?: number | null;
  can_use_decimal?: boolean;
  options?: Array<{ id: string; score: number }>;
}

export interface SaveRubricLevelInput {
  level_no: number;
  score: number;
  label: string;
  description?: string;
  sort_order?: number;
}
