import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  CreateEvaluationSeriesInput,
  EvaluationSeriesDetailDto,
  EvaluationSeriesDto,
  PagedResult,
  SeriesTargetScoreDto,
} from '@/models';

/** Evaluation-series service — `/evaluation-series`. */

/** GET /evaluation-series — active series of a course, newest first. */
export async function listByCourse(courseId: string): Promise<EvaluationSeriesDto[]> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<EvaluationSeriesDto>>>('/evaluation-series', {
    query: { course_id: courseId, page: 0, page_size: 200 },
  });
  return res.data.items;
}

/** GET /evaluation-series/:id — series with its rounds. */
export async function get(id: string): Promise<EvaluationSeriesDetailDto> {
  const res = await apiClient.get<ApiEnvelope<EvaluationSeriesDetailDto>>(`/evaluation-series/${id}`);
  return res.data;
}

/** POST /evaluation-series */
export async function create(input: CreateEvaluationSeriesInput): Promise<EvaluationSeriesDetailDto> {
  const res = await apiClient.post<ApiEnvelope<EvaluationSeriesDetailDto>>('/evaluation-series', input);
  return res.data;
}

/** GET /evaluation-series/:id/scores — per-round and total score of every target. */
export async function listScores(id: string): Promise<SeriesTargetScoreDto[]> {
  const res = await apiClient.get<ApiEnvelope<SeriesTargetScoreDto[]>>(`/evaluation-series/${id}/scores`);
  return res.data;
}

/** GET /evaluation-series/:id/scores/:targetId — the same for one target (404 when it is not in the series). */
export async function getTargetScore(id: string, targetId: string): Promise<SeriesTargetScoreDto> {
  const res = await apiClient.get<ApiEnvelope<SeriesTargetScoreDto[]>>(`/evaluation-series/${id}/scores/${targetId}`);
  return res.data[0];
}
