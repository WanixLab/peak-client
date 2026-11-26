import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  AccountLockResult,
  CreateSystemUserInput,
  PagedResult,
  PaginationQuery,
  RefDto,
  ResetPasswordResult,
  SystemUserDto,
  UpdateSystemUserInput,
} from '@/models';

/**
 * User service — CRUD against the backend `/user` module.
 */

/** Filters accepted by GET /user; `status_code: 'SUSPENDED'` means currently locked. */
export interface UserListQuery extends PaginationQuery {
  user_type_id?: string;
  status_code?: string;
  /** ids shown first (comma-separated), e.g. members already ticked */
  pinned_ids?: string;
}

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** GET /user — one page, newest first; `keyword` matches name/email/username. */
export async function list(query: UserListQuery = {}): Promise<PagedResult<SystemUserDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<SystemUserDto>>>('/user', {
    query: { sort_dir: 'desc', ...query },
  });
  return res.data;
}

/** GET /user — every user across all pages (for pickers that need the full list). */
export async function listAll(): Promise<SystemUserDto[]> {
  const users: SystemUserDto[] = [];
  for (let page = 0; ; page += 1) {
    const paged = await list({ page, page_size: MAX_PAGE_SIZE });
    users.push(...paged.items);
    if (users.length >= paged.total_count || paged.items.length === 0) return users;
  }
}

/** GET /user/:id */
export async function get(id: string): Promise<SystemUserDto> {
  const res = await apiClient.get<ApiEnvelope<SystemUserDto>>(`/user/${id}`);
  return res.data;
}

/** GET /user/types — active user type catalog. */
export async function types(): Promise<RefDto[]> {
  const res = await apiClient.get<ApiEnvelope<RefDto[]>>('/user/types');
  return res.data;
}

/** POST /user */
export async function create(input: CreateSystemUserInput): Promise<SystemUserDto> {
  const res = await apiClient.post<ApiEnvelope<SystemUserDto>>('/user', input);
  return res.data;
}

/** PUT /user/:id */
export async function update(
  id: string,
  input: UpdateSystemUserInput,
): Promise<SystemUserDto> {
  const res = await apiClient.put<ApiEnvelope<SystemUserDto>>(`/user/${id}`, input);
  return res.data;
}

/** DELETE /user/:id — backend soft-deletes the user. */
export async function remove(id: string): Promise<SystemUserDto> {
  const res = await apiClient.delete<ApiEnvelope<SystemUserDto>>(`/user/${id}`);
  return res.data;
}

/** PATCH /auth/:id/lock — omit `until` to keep the account locked until an admin unlocks it. */
export async function lock(id: string, until?: string): Promise<AccountLockResult> {
  const res = await apiClient.patch<ApiEnvelope<AccountLockResult>>(`/auth/${id}/lock`, {
    until: until ?? '2099-12-31T23:59:59.000Z',
  });
  return res.data;
}

/** PATCH /auth/:id/unlock */
export async function unlock(id: string): Promise<AccountLockResult> {
  const res = await apiClient.patch<ApiEnvelope<AccountLockResult>>(`/auth/${id}/unlock`, {});
  return res.data;
}

/** POST /user/:id/reset-password — returns a one-time temporary password. */
export async function resetPassword(id: string): Promise<ResetPasswordResult> {
  const res = await apiClient.post<ApiEnvelope<ResetPasswordResult>>(
    `/user/${id}/reset-password`,
    {},
  );
  return res.data;
}
