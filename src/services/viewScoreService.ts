import { apiClient } from './apiClient';
import type { ApiEnvelope, EvaluationSeriesDto, PagedResult, ScoreExportDto, ViewScoreDetailDto, ViewScoreSummaryDto, ViewScoreSummaryQuery, ViewScoresDto } from '@/models';

/** View-scores service — `/view-score`. */

/** GET /view-score — every evaluated student/group per assignment. */
export async function list(): Promise<ViewScoresDto> {
  const response = await apiClient.get<ApiEnvelope<ViewScoresDto>>('/view-score');
  return response.data;
}

/** GET /view-score/summary — KPIs and chart data for the filtered rows. */
export async function getSummary(query: ViewScoreSummaryQuery): Promise<ViewScoreSummaryDto> {
  const response = await apiClient.get<ApiEnvelope<ViewScoreSummaryDto>>('/view-score/summary', { query: { ...query } });
  return response.data;
}

/** GET /view-score/:targetId — questions and latest submitted answers of one target. */
export async function getDetail(targetId: string): Promise<ViewScoreDetailDto> {
  const response = await apiClient.get<ApiEnvelope<ViewScoreDetailDto>>(`/view-score/${targetId}`);
  return response.data;
}

/** GET /view-score/export — one row per evaluator with real scores and answers (score/export). */
export async function exportRows(): Promise<ScoreExportDto> {
  const response = await apiClient.get<ApiEnvelope<ScoreExportDto>>('/view-score/export');
  return response.data;
}

/** GET /view-score/series — every evaluation series (round groups), for the series tab of score/view-scores. */
export async function listSeries(): Promise<EvaluationSeriesDto[]> {
  const response = await apiClient.get<ApiEnvelope<PagedResult<EvaluationSeriesDto>>>('/view-score/series', { query: { page: 0, page_size: 200 } });
  return response.data.items;
}

export type SeriesExportColumn = 'target' | 'rounds' | 'total' | 'progress';

/** POST /view-score/series/:id/export — Excel of one series' round scores (chosen targets / columns). */
export async function exportSeries(seriesId: string, options: { target_ids?: string[]; columns?: SeriesExportColumn[] }): Promise<Blob> {
  return apiClient.postBlob(`/view-score/series/${seriesId}/export`, options);
}

export type ExportSheet = 'summary' | 'evaluators';
export type ExportColumnGroup = 'target' | 'course' | 'assignment' | 'score' | 'result' | 'progress';

/** What goes into the file — omitted fields mean "everything". */
export interface ExportOptions {
  sheets?: ExportSheet[];
  columns?: ExportColumnGroup[];
  include_answers?: boolean;
}

/**
 * POST /view-score/export — Excel file (.xlsx) of the given targets (`assignment_targets.id`),
 * limited by the server to what the signed-in user may see.
 */
export async function exportFile(targetIds: string[], options: ExportOptions = {}): Promise<Blob> {
  return apiClient.postBlob('/view-score/export', { target_ids: targetIds, ...options });
}
