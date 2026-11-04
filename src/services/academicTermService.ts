import { apiClient } from './apiClient';
import type {
  AcademicTermDto,
  ApiEnvelope,
  CreateAcademicTermInput,
  PagedResult,
  UpdateAcademicTermInput,
} from '@/models';

/**
 * Academic-term service — `/academic-terms` (year + semesters as one unit).
 *
 * Import as a namespace: `import * as academicTermService from '…'`.
 */

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** GET /academic-terms — every active year, newest first, across all pages. */
export async function list(): Promise<AcademicTermDto[]> {
  const terms: AcademicTermDto[] = [];
  for (let page = 0; ; page += 1) {
    const res = await apiClient.get<ApiEnvelope<PagedResult<AcademicTermDto>>>('/academic-terms', {
      query: { page, page_size: MAX_PAGE_SIZE },
    });
    terms.push(...res.data.items);
    if (terms.length >= res.data.total_count || res.data.items.length === 0) return terms;
  }
}

export interface AcademicTermPageResult extends PagedResult<AcademicTermDto> {
  summary: { years: number; semesters: number; empty_years: number; all_years: number[] };
}

/** GET /academic-terms — one page only (the academic-period table). */
export async function listPage(query: {
  page: number;
  page_size: number;
  keyword?: string;
  year?: number;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}): Promise<AcademicTermPageResult> {
  const res = await apiClient.get<ApiEnvelope<AcademicTermPageResult>>('/academic-terms', { query: { ...query } });
  return res.data;
}

/** GET /academic-terms/:id */
export async function get(id: string): Promise<AcademicTermDto> {
  const res = await apiClient.get<ApiEnvelope<AcademicTermDto>>(`/academic-terms/${id}`);
  return res.data;
}

/** POST /academic-terms — the year and its semesters in one transaction. */
export async function create(input: CreateAcademicTermInput): Promise<AcademicTermDto> {
  const res = await apiClient.post<ApiEnvelope<AcademicTermDto>>('/academic-terms', input);
  return res.data;
}

/** PUT /academic-terms/:id — `semesters`, when sent, replaces the year's whole list. */
export async function update(id: string, input: UpdateAcademicTermInput): Promise<AcademicTermDto> {
  const res = await apiClient.put<ApiEnvelope<AcademicTermDto>>(`/academic-terms/${id}`, input);
  return res.data;
}

/** DELETE /academic-terms/:id — soft-deletes the year with all its semesters. */
export async function remove(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/academic-terms/${id}`);
}
