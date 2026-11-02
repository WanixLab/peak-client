import { apiClient } from './apiClient';
import type { ApiEnvelope, MyScoresDto } from '@/models';

/** My-scores service — `/dashboard/my-scores`. */

/** GET /dashboard/my-scores — the signed-in user's own and group evaluation results. */
export async function getMine(): Promise<MyScoresDto> {
  const response = await apiClient.get<ApiEnvelope<MyScoresDto>>('/dashboard/my-scores');
  return response.data;
}
