import { apiClient } from './apiClient';
import { toLocalTimestamps } from './scoreReportService';
import type { ApiEnvelope, FormVersionDetailDto, EvaluationSeriesDto, PagedResult, ScoreExportDto, ScoreReportDto, SeriesTargetReportDto, ViewScoreDetailDto, ViewScoreSummaryDto, ViewScoreSummaryQuery, ViewScoresDto } from '@/models';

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

export interface ViewScoreResultsQuery extends ViewScoreSummaryQuery {
  page: number;
  page_size: number;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}

/** One page of the results table: the report trimmed to this page's targets + their order. */
export interface ViewScoreResultsDto extends ScoreReportDto {
  rows: { assignment_id: string; target_id: string }[];
  total_count: number;
  filter_options: {
    faculties: { id: string; name: string }[];
    courses: { id: string; course_code: string; name: string }[];
    evaluation_types: string[];
  };
}

/** GET /view-score/results — the score/view-scores table, one page at a time (filtered / sorted on the server). */
export async function listResults(query: ViewScoreResultsQuery): Promise<ViewScoreResultsDto> {
  const response = await apiClient.get<ApiEnvelope<ViewScoreResultsDto>>('/view-score/results', { query: { ...query } });
  return response.data;
}

/** GET /view-score/report/:targetId — the report trimmed to one target (result detail page). */
export async function getReportOf(targetId: string): Promise<ScoreReportDto> {
  const response = await apiClient.get<ApiEnvelope<ScoreReportDto>>(`/view-score/report/${targetId}`);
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

/** GET /view-score/series/:id/targets/:entityId — one target in every round of a series, with scores per criterion. */
export async function getSeriesTarget(seriesId: string, entityId: string): Promise<SeriesTargetReportDto> {
  const response = await apiClient.get<ApiEnvelope<SeriesTargetReportDto>>(`/view-score/series/${seriesId}/targets/${entityId}`);
  return toLocalTimestamps(response.data);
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

/** Rows to export: explicit targets, or filters the server resolves (export dialog). */
export type ExportScope =
  | { target_ids: string[] }
  | { course_id?: string; evaluation_type?: string; result_state?: string };

/**
 * POST /view-score/export — Excel file (.xlsx) of the chosen targets,
 * limited by the server to what the signed-in user may see.
 */
export async function exportFile(scope: ExportScope, options: ExportOptions = {}): Promise<Blob> {
  return apiClient.postBlob('/view-score/export', { ...scope, ...options });
}

/**
 * GET /view-score/form-versions/:id (or `/view-score/my/form-versions/:id` for my-scores)
 * — the form schema an assignment uses, so answers render like the form preview.
 */
export async function getFormVersion(id: string, scope: 'all' | 'my' = 'all'): Promise<FormVersionDetailDto> {
  const response = await apiClient.get<ApiEnvelope<FormVersionDetailDto>>(scope === 'my' ? `/view-score/my/form-versions/${id}` : `/view-score/form-versions/${id}`);
  return response.data;
}
