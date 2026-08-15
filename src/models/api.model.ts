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
