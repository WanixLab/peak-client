import { apiClient } from './apiClient';
import type {
  AcademicGroupDto,
  AcademicGroupMemberDto,
  AcademicGroupMemberListQuery,
  ApiEnvelope,
  PagedResult,
  PaginationQuery,
} from '@/models';

/**
 * Academic group service — `/groups` (read-only on the backend). Permission
 * groups live in `groupPermissionService` instead.
 *
 * Import as a namespace: `import * as academicGroupService from '…'`.
 */

/** GET /groups — paginated. */
export async function list(query: PaginationQuery = {}): Promise<PagedResult<AcademicGroupDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<AcademicGroupDto>>>('/groups', { query: { ...query } });
  return res.data;
}

/** GET /groups/:id */
export async function get(id: string): Promise<AcademicGroupDto> {
  const res = await apiClient.get<ApiEnvelope<AcademicGroupDto>>(`/groups/${id}`);
  return res.data;
}

/** GET /groups/:id/members — members are per course, so `course_id` is required. */
export async function members(
  id: string,
  { course_id, ...query }: AcademicGroupMemberListQuery,
): Promise<PagedResult<AcademicGroupMemberDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<AcademicGroupMemberDto>>>(`/groups/${id}/members`, {
    query: { course_id, ...query },
  });
  return res.data;
}
