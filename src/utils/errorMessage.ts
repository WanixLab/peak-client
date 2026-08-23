import { ApiError } from '@/services/apiClient';

/**
 * The message to show the user for a failed request.
 *
 * `ApiError` carries the backend's own wording (e.g. "System group cannot be
 * modified"), which is more useful than anything the page could invent, so it
 * wins whenever it is available. `fallback` covers the rest — a thrown string,
 * a network object, anything that is not an `Error`.
 *
 * @example
 * catch (error) {
 *   await alert.error('ลบไม่สำเร็จ', errorMessage(error, 'ลบผู้ใช้งานไม่สำเร็จ'));
 * }
 */
export function errorMessage(error: unknown, fallback = 'ดำเนินการไม่สำเร็จ'): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return fallback;
}
