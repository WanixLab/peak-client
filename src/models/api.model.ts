/**
 * Shared API contracts.
 *
 * Every backend endpoint answers with the same envelope (server-side
 * `ServiceResponse`), for both success and error responses.
 */
export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  timestamp: string;
  data: T;
}

/** Payload shape of every paginated endpoint (`page` / `page_size` query). */
export interface PagedResult<T> {
  items: T[];
  /** Total rows matching the filter — not just the current page. */
  total_count: number;
}

/** Query params every paginated endpoint accepts. */
export interface PaginationQuery {
  page?: number;
  page_size?: number;
  keyword?: string;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}

/** A relation joined into a response in short form (`{ id, code, name }`). */
export interface RefDto {
  id: string;
  code: string | null;
  name: string;
}
