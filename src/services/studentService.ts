import { apiClient } from './apiClient';
import type { ApiEnvelope, PagedResult, StudentDto, StudentListQuery } from '@/models';

/**
 * Student service — `/students` (read-only on the backend).
 *
 * Import as a namespace: `import * as studentService from '…'`.
 */

/** GET /students — paginated; filter by department and admission year. */
export async function list(query: StudentListQuery = {}): Promise<PagedResult<StudentDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<StudentDto>>>('/students', { query: { ...query } });
  return res.data;
}

/** GET /students/:id */
export async function get(id: string): Promise<StudentDto> {
  const res = await apiClient.get<ApiEnvelope<StudentDto>>(`/students/${id}`);
  return res.data;
}
