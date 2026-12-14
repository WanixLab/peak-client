import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  AssignmentEvaluatorCandidateDto,
  AssignmentTargetCandidateDto,
  AssignmentTargetType,
  AssignmentFormOptionDto,
  AssignmentResultRowDto,
  AssignmentTargetEvaluationsDto,
  CreatedEvaluatorAssignmentDto,
  CreateEvaluatorAssignmentInput,
  EvaluatorAssignmentDto,
  PagedResult,
} from '@/models';

/** Evaluator-assignment service — `/evaluator-assignment`. */

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** GET /evaluator-assignment — every active assignment, newest first, across all pages. */
export async function list(): Promise<EvaluatorAssignmentDto[]> {
  const assignments: EvaluatorAssignmentDto[] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<ApiEnvelope<PagedResult<EvaluatorAssignmentDto>>>('/evaluator-assignment', {
      query: { page, page_size: MAX_PAGE_SIZE },
    });
    assignments.push(...response.data.items);
    if (assignments.length >= response.data.total_count || response.data.items.length === 0) return assignments;
  }
}

export interface AssignmentPageResult extends PagedResult<EvaluatorAssignmentDto> {
  summary: { total: number; active: number; total_tasks: number; submitted: number };
}

/** GET /evaluator-assignment — one page only (the assignment page). */
export async function listPage(query: {
  page: number;
  page_size: number;
  keyword?: string;
  evaluation_type?: string;
  status?: string;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}): Promise<AssignmentPageResult> {
  const response = await apiClient.get<ApiEnvelope<AssignmentPageResult>>('/evaluator-assignment', { query: { ...query } });
  return response.data;
}

/** GET /evaluator-assignment/:id */
export async function get(id: string): Promise<EvaluatorAssignmentDto> {
  const res = await apiClient.get<ApiEnvelope<EvaluatorAssignmentDto>>(`/evaluator-assignment/${id}`);
  return res.data;
}

/** GET /evaluator-assignment/:id/results — score of every target of one assignment. */
export async function getResults(id: string): Promise<AssignmentResultRowDto[]> {
  const res = await apiClient.get<ApiEnvelope<AssignmentResultRowDto[]>>(`/evaluator-assignment/${id}/results`);
  return res.data;
}

/** GET /evaluator-assignment/:id/targets/:targetId/evaluations — one target's score, answers and comments from every evaluator. */
export async function getTargetEvaluations(id: string, targetId: string): Promise<AssignmentTargetEvaluationsDto> {
  const res = await apiClient.get<ApiEnvelope<AssignmentTargetEvaluationsDto>>(`/evaluator-assignment/${id}/targets/${targetId}/evaluations`);
  return res.data;
}

/** PUT /evaluator-assignment/:id — full wizard payload; unchanged evaluator × target pairs keep their tasks. */
export async function update(id: string, input: CreateEvaluatorAssignmentInput): Promise<EvaluatorAssignmentDto> {
  const res = await apiClient.put<ApiEnvelope<EvaluatorAssignmentDto>>(`/evaluator-assignment/${id}`, input);
  return res.data;
}

/** DELETE /evaluator-assignment/:id — soft delete with its evaluation tasks. */
export async function remove(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/evaluator-assignment/${id}`);
}

/** GET /evaluator-assignment/options — published forms with their usable rubrics. */
export async function listOptions(): Promise<AssignmentFormOptionDto[]> {
  const res = await apiClient.get<ApiEnvelope<AssignmentFormOptionDto[]>>('/evaluator-assignment/options');
  return res.data;
}


export interface CandidatePageQuery {
  course_id: string;
  page: number;
  page_size: number;
  keyword?: string;
  /** key ที่เลือกไว้ ใช้คู่กับ selection */
  selected?: string[];
  selection?: 'only' | 'exclude';
  type?: AssignmentTargetType;
  user_type_id?: string;
}

const candidateQuery = ({ selected, ...query }: CandidatePageQuery) => ({
  ...query,
  ...(selected ? { selected: selected.join(',') } : {}),
});

/** GET /evaluator-assignment/candidates/evaluators — ผู้ประเมินที่เลือกได้ ทีละหน้า */
export async function listEvaluatorCandidates(query: CandidatePageQuery): Promise<PagedResult<AssignmentEvaluatorCandidateDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<AssignmentEvaluatorCandidateDto>>>('/evaluator-assignment/candidates/evaluators', { query: candidateQuery(query) });
  return res.data;
}

/** GET /evaluator-assignment/candidates/targets — ผู้ถูกประเมินของรายวิชา ทีละหน้า */
export async function listTargetCandidates(query: CandidatePageQuery): Promise<PagedResult<AssignmentTargetCandidateDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<AssignmentTargetCandidateDto>>>('/evaluator-assignment/candidates/targets', { query: candidateQuery(query) });
  return res.data;
}

/** POST /evaluator-assignment — creates the assignment and its evaluation tasks. */
export async function create(input: CreateEvaluatorAssignmentInput): Promise<CreatedEvaluatorAssignmentDto> {
  const res = await apiClient.post<ApiEnvelope<CreatedEvaluatorAssignmentDto>>('/evaluator-assignment', input);
  return res.data;
}
