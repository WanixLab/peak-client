/** Minimal status option returned by GET /statuses/options. */
export interface StatusDto {
  code: string;
  name: string;
}

/** Saved and ready to use. */
export const ACTIVE_STATUS_CODE = 'ACTIVE';

/** Saved but not in use yet — what "บันทึกฉบับร่าง" stores. */
export const DRAFT_STATUS_CODE = 'DRAFT';

/** Published previously but no longer selectable for new work. */
export const INACTIVE_STATUS_CODE = 'INACTIVE';

/** Hidden from normal lists while remaining recoverable. */
export const ARCHIVED_STATUS_CODE = 'ARCHIVED';

/** A form version published for use. */
export const PUBLISHED_STATUS_CODE = 'PUBLISHED';
