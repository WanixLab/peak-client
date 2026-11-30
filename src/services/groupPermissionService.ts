import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  CreateGroupPermissionInput,
  GroupMenuNodeDto,
  GroupPermissionDto,
  GroupPermissionListItemDto,
  PagedResult,
  PaginationQuery,
  UpdateGroupPermissionInput,
  UserPermissionDto,
} from '@/models';

/**
 * Group-permission service — talks to the PEAK backend
 * (`/group-permission/*`).
 *
 * Every response is wrapped in the standard envelope, so each function unwraps
 * `data`. Errors surface as `ApiError` carrying the backend's message (e.g.
 * "System group cannot be modified" on a `is_system` group).
 *
 * Import as a namespace: `import * as groupPermissionService from '…'`.
 */

/**
 * GET /group-permission — paginated; `keyword` matches the group name and
 * `status_code` filters by status. Rows carry
 * display fields and counts only — use `get` for members, menus and scopes.
 */
export async function list(
  query: PaginationQuery & { status_code?: string } = {},
): Promise<PagedResult<GroupPermissionListItemDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<GroupPermissionListItemDto>>>(
    '/group-permission',
    { query: { sort_dir: 'desc', ...query } },
  );
  return res.data;
}

/** GET /group-permission/:id — one group with its members, menus and scopes. */
export async function get(id: string): Promise<GroupPermissionDto> {
  const res = await apiClient.get<ApiEnvelope<GroupPermissionDto>>(`/group-permission/${id}`);
  return res.data;
}

/**
 * GET /group-permission/available-menus — the full menu catalog as a tree,
 * every node carrying every action. This is what the menu picker offers, and
 * where the action ids sent back on save come from.
 */
export async function availableMenus(): Promise<GroupMenuNodeDto[]> {
  const res = await apiClient.get<ApiEnvelope<GroupMenuNodeDto[]>>(
    '/group-permission/available-menus',
  );
  return res.data;
}

/** GET /group-permission/me — effective menu tree for the signed-in user. */
export async function me(): Promise<UserPermissionDto> {
  const res = await apiClient.get<ApiEnvelope<UserPermissionDto>>('/group-permission/me');
  return res.data;
}

/** POST /group-permission — group + members + menus + scopes in one call. */
export async function create(input: CreateGroupPermissionInput): Promise<GroupPermissionDto> {
  const res = await apiClient.post<ApiEnvelope<GroupPermissionDto>>('/group-permission', input);
  return res.data;
}

/**
 * PUT /group-permission/:id — fields left out stay as they are, while
 * `user_ids` / `menus` / `scopes` that are sent replace the current set.
 */
export async function update(
  id: string,
  input: UpdateGroupPermissionInput,
): Promise<GroupPermissionDto> {
  const res = await apiClient.put<ApiEnvelope<GroupPermissionDto>>(
    `/group-permission/${id}`,
    input,
  );
  return res.data;
}

/** POST /group-permission/:id/users — append users without replacing existing members. */
export async function addUsers(
  id: string,
  userIds: string[],
): Promise<GroupPermissionDto> {
  const res = await apiClient.post<ApiEnvelope<GroupPermissionDto>>(
    `/group-permission/${id}/users`,
    { user_ids: userIds },
  );
  return res.data;
}

/** DELETE /group-permission/:id — soft delete (`is_active: false`). */
export function remove(id: string): Promise<void> {
  return apiClient.delete<void>(`/group-permission/${id}`);
}
