import { apiClient } from './apiClient';
import type { ApiEnvelope, DepartmentDto, FacultyDto, PagedResult } from '@/models';

/**
 * Organization service — `GET /faculties` and `GET /departments`.
 *
 * Both endpoints paginate. Pickers want the whole tree at once, so the
 * functions below ask for a single page at the backend's maximum size.
 */

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** GET /faculties — one page at max size, which covers every real dataset. */
export async function listFaculties(): Promise<FacultyDto[]> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<FacultyDto>>>('/faculties', {
    query: { page: 0, page_size: MAX_PAGE_SIZE },
  });
  return res.data.items;
}

/** GET /departments — each row carries its faculty inline. */
export async function listDepartments(): Promise<DepartmentDto[]> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<DepartmentDto>>>('/departments', {
    query: { page: 0, page_size: MAX_PAGE_SIZE },
  });
  return res.data.items;
}
