import { apiClient } from './apiClient';
import type { ApiEnvelope, StatusDto } from '@/models';

/** Load only code and label for status dropdowns. */
export async function list(): Promise<StatusDto[]> {
  const res = await apiClient.get<ApiEnvelope<StatusDto[]>>('/statuses/options');
  return res.data;
}
