import { apiClient } from './apiClient';
import type { ApiEnvelope, EvaluationHistoryDetailDto, EvaluationHistoryItemDto, EvaluationHistoryQuery, EvaluationHistoryResult } from '@/models';

/** Evaluation-history service — `/evaluation/history`. */

/** GET /evaluation/history — submitted evaluations, server-side paginated, with summary counts. */
export async function list(query: EvaluationHistoryQuery = {}): Promise<EvaluationHistoryResult> {
  const response = await apiClient.get<ApiEnvelope<EvaluationHistoryResult>>('/evaluation/history', {
    query: { ...query },
  });
  return response.data;
}

/** GET /evaluation/history/:id — one submitted evaluation (evaluation task id). */
export async function getOne(id: string): Promise<EvaluationHistoryItemDto> {
  const response = await apiClient.get<ApiEnvelope<EvaluationHistoryItemDto>>(`/evaluation/history/${encodeURIComponent(id)}`);
  return response.data;
}

/**
 * GET /evaluation/history/:id/detail — the chosen attempt's answers (latest when `attempt` is omitted),
 * all attempts, per-field scores and other evaluators of the same target.
 */
export async function getDetail(
  id: string,
  query: { attempt?: number } = {},
): Promise<EvaluationHistoryDetailDto> {
  const response = await apiClient.get<ApiEnvelope<EvaluationHistoryDetailDto>>(`/evaluation/history/${encodeURIComponent(id)}/detail`, {
    query: { ...query },
  });
  return response.data;
}
