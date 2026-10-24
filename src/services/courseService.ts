import { apiClient } from './apiClient';
import type { ApiEnvelope, CourseDto, CourseListQuery, CourseSummaryDto, PagedResult } from '@/models';

/**
 * Course service — `/courses` (read-only on the backend).
 *
 * Import as a namespace: `import * as courseService from '…'`.
 */

export interface CourseOption {
  id: string;
  course_code: string;
  name: string;
}

/** Read all active courses; the backend uses zero-based pagination. */
export async function listCourses(): Promise<CourseOption[]> {
  const courses: CourseOption[] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<ApiEnvelope<PagedResult<CourseOption>>>('/courses', {
      query: { page, page_size: 200 },
    });
    courses.push(...response.data.items);
    if (courses.length >= response.data.total_count || response.data.items.length === 0) return courses;
  }
}

/** GET /courses — paginated; `keyword` searches code and name. */
export async function list(query: CourseListQuery = {}): Promise<PagedResult<CourseDto>> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<CourseDto>>>('/courses', { query: { ...query } });
  return res.data;
}

/** GET /courses/:id */
export async function get(id: string): Promise<CourseDto> {
  const res = await apiClient.get<ApiEnvelope<CourseDto>>(`/courses/${id}`);
  return res.data;
}

/** GET /courses/summary — ยอดรวมนักศึกษา/รายวิชา พร้อมยอดแยกรายภาควิชา */
export async function summary(): Promise<CourseSummaryDto> {
  const res = await apiClient.get<ApiEnvelope<CourseSummaryDto>>('/courses/summary');
  return res.data;
}
