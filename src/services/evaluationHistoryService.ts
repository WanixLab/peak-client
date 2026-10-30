import { apiClient } from './apiClient';
import type { ApiEnvelope, EvaluationHistoryQuery, EvaluationHistoryResult } from '@/models';

/** Evaluation-history service — `/evaluation/history`. */

/** GET /evaluation/history — submitted evaluations, server-side paginated, with summary counts. */
export async function list(query: EvaluationHistoryQuery = {}): Promise<EvaluationHistoryResult> {
  const response = await apiClient.get<ApiEnvelope<EvaluationHistoryResult>>('/evaluation/history', {
    query: { ...query },
  });
  return response.data;
}
