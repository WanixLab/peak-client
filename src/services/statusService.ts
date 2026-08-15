import { apiClient } from './apiClient';
import { ACTIVE_STATUS_CODE, DRAFT_STATUS_CODE } from '@/models';
import type { ApiEnvelope, StatusDto } from '@/models';

/**
 * Status service — `GET /statuses`.
 *
 * Write endpoints that require a `status_id` (group permissions, courses, …)
 * resolve it through here: the ids are generated per database, so the code is
 * the only stable handle.
 */

/** GET /statuses — every active status, ordered by code. */
export async function list(): Promise<StatusDto[]> {
  const res = await apiClient.get<ApiEnvelope<StatusDto[]>>('/statuses');
  return res.data;
}

/** The id of a status by its code — `undefined` when the DB has no such row. */
export function idOfCode(statuses: StatusDto[], code: string): string | undefined {
  return statuses.find((s) => s.code === code)?.id;
}

/** Shorthand for "saved and ready to use". */
export function activeStatusId(statuses: StatusDto[]): string | undefined {
  return idOfCode(statuses, ACTIVE_STATUS_CODE);
}

/** Shorthand for "saved but not in use yet". */
export function draftStatusId(statuses: StatusDto[]): string | undefined {
  return idOfCode(statuses, DRAFT_STATUS_CODE);
}
