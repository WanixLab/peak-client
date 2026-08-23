/**
 * Status catalog contracts — `GET /statuses`.
 *
 * Several write endpoints (e.g. `POST /group-permission`) require a
 * `status_id`, and those ids are generated per database, so they can't be
 * hard-coded here. Look the wanted `code` up at runtime instead.
 */

export interface StatusDto {
  id: string;
  /** Stable identifier — `ACTIVE`, `INACTIVE`, … */
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
}

/** Saved and ready to use. */
export const ACTIVE_STATUS_CODE = 'ACTIVE';

/** Saved but not in use yet — what "บันทึกฉบับร่าง" stores. */
export const DRAFT_STATUS_CODE = 'DRAFT';

/** Published previously but no longer selectable for new work. */
export const INACTIVE_STATUS_CODE = 'INACTIVE';

/** Hidden from normal lists while remaining recoverable. */
export const ARCHIVED_STATUS_CODE = 'ARCHIVED';
