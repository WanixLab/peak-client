import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  MyEvaluationsDto,
  MyEvaluationTaskDto,
  SaveMyEvaluationResponseInput,
} from '@/models';

/** My-evaluations service — `/evaluation/my-tasks`. */

/** GET /evaluation/my-tasks — tasks of the signed-in user (admins: all) with their form schemas. */
export async function listMine(): Promise<MyEvaluationsDto> {
  const res = await apiClient.get<ApiEnvelope<MyEvaluationsDto>>('/evaluation/my-tasks');
  return res.data;
}

/** PUT /evaluation/my-tasks/:id/response — save a draft or submit (own tasks only). */
export async function saveResponse(id: string, input: SaveMyEvaluationResponseInput): Promise<MyEvaluationTaskDto> {
  const res = await apiClient.put<ApiEnvelope<MyEvaluationTaskDto>>(`/evaluation/my-tasks/${id}/response`, input);
  return res.data;
}
