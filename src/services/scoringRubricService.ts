import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  RubricCriterionDto,
  RubricDto,
  RubricLevelDto,
  RubricMetadataDto,
  SaveCriterionFieldScoringInput,
  SaveRubricCriterionInput,
  SaveRubricInput,
  SaveRubricLevelInput,
} from '@/models';

export async function getRubricMetadata(): Promise<RubricMetadataDto> {
  const response = await apiClient.get<ApiEnvelope<RubricMetadataDto>>('/scoring-rubric/metadata');
  return response.data;
}

export async function listRubrics(versionId: string): Promise<RubricDto[]> {
  const response = await apiClient.get<ApiEnvelope<RubricDto[]>>(
    `/scoring-rubric/versions/${versionId}/rubrics`,
  );
  return response.data;
}

export async function getRubric(id: string): Promise<RubricDto> {
  const response = await apiClient.get<ApiEnvelope<RubricDto>>(`/scoring-rubric/rubrics/${id}`);
  return response.data;
}

export async function createRubric(versionId: string, input: SaveRubricInput): Promise<RubricDto> {
  const response = await apiClient.post<ApiEnvelope<RubricDto>>(
    `/scoring-rubric/versions/${versionId}/rubrics`,
    input,
  );
  return response.data;
}

export async function updateRubric(id: string, input: Partial<SaveRubricInput>): Promise<RubricDto> {
  const response = await apiClient.put<ApiEnvelope<RubricDto>>(`/scoring-rubric/rubrics/${id}`, input);
  return response.data;
}

export async function deleteRubric(id: string): Promise<void> {
  await apiClient.delete(`/scoring-rubric/rubrics/${id}`);
}

export async function createRubricCriterion(
  rubricId: string,
  input: SaveRubricCriterionInput,
): Promise<RubricCriterionDto> {
  const response = await apiClient.post<ApiEnvelope<RubricCriterionDto>>(
    `/scoring-rubric/rubrics/${rubricId}/criteria`,
    input,
  );
  return response.data;
}

export async function generateRubricCriteriaFromFields(rubricId: string): Promise<RubricDto> {
  const response = await apiClient.post<ApiEnvelope<RubricDto>>(
    `/scoring-rubric/rubrics/${rubricId}/criteria/generate-from-fields`,
    {},
  );
  return response.data;
}

export async function updateRubricCriterion(
  id: string,
  input: Partial<SaveRubricCriterionInput>,
): Promise<RubricCriterionDto> {
  const response = await apiClient.put<ApiEnvelope<RubricCriterionDto>>(
    `/scoring-rubric/criteria/${id}`,
    input,
  );
  return response.data;
}

/** Writes the linked question's score range and option scores. */
export async function updateCriterionFieldScoring(
  id: string,
  input: SaveCriterionFieldScoringInput,
): Promise<void> {
  await apiClient.put(`/scoring-rubric/criteria/${id}/field-scoring`, input);
}

export async function deleteRubricCriterion(id: string): Promise<void> {
  await apiClient.delete(`/scoring-rubric/criteria/${id}`);
}

export async function createRubricLevel(
  criterionId: string,
  input: SaveRubricLevelInput,
): Promise<RubricLevelDto> {
  const response = await apiClient.post<ApiEnvelope<RubricLevelDto>>(
    `/scoring-rubric/criteria/${criterionId}/levels`,
    input,
  );
  return response.data;
}

export async function applyRubricLevelTemplate(
  criterionId: string,
  templateCode: 'five_level' | 'three_level',
): Promise<RubricDto> {
  const response = await apiClient.post<ApiEnvelope<RubricDto>>(
    `/scoring-rubric/criteria/${criterionId}/levels/apply-template`,
    { template_code: templateCode },
  );
  return response.data;
}

export async function updateRubricLevel(
  id: string,
  input: Partial<SaveRubricLevelInput>,
): Promise<RubricLevelDto> {
  const response = await apiClient.put<ApiEnvelope<RubricLevelDto>>(
    `/scoring-rubric/levels/${id}`,
    input,
  );
  return response.data;
}

export async function deleteRubricLevel(id: string): Promise<void> {
  await apiClient.delete(`/scoring-rubric/levels/${id}`);
}
