import { apiClient } from './apiClient';
import type { ApiEnvelope, CourseDto, CreateCourseInput, PagedResult, UpdateCourseInput } from '@/models';

/**
 * Course service — `/courses`.
 *
 * `listCourses` is the lightweight picker used by assignments; the rest are the
 * CRUD calls of the courses page (import as a namespace for those).
 */

export interface CourseOption {
  id: string;
  course_code: string;
  name: string;
}

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** Read all active courses; the backend uses zero-based pagination. */
export async function listCourses(): Promise<CourseOption[]> {
  return list();
}

/** GET /courses — every active course, newest first, across all pages. */
export async function list(): Promise<CourseDto[]> {
  const courses: CourseDto[] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<ApiEnvelope<PagedResult<CourseDto>>>('/courses', {
      query: { page, page_size: MAX_PAGE_SIZE },
    });
    courses.push(...response.data.items);
    if (courses.length >= response.data.total_count || response.data.items.length === 0) return courses;
  }
}

export interface CourseSummary {
  total: number;
  published: number;
  group_mode: number;
  drafts: number;
}
export interface CoursePageQuery {
  page: number;
  page_size: number;
  keyword?: string;
  department_id?: string;
  status_code?: string;
  assessment_type?: string;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}

/** GET /courses — one page only (the courses table); `summary` counts every active course. */
export async function listPage(query: CoursePageQuery): Promise<PagedResult<CourseDto> & { summary: CourseSummary }> {
  const response = await apiClient.get<ApiEnvelope<PagedResult<CourseDto> & { summary: CourseSummary }>>('/courses', { query: { ...query } });
  return response.data;
}

/** GET /courses/:id */
export async function get(id: string): Promise<CourseDto> {
  const res = await apiClient.get<ApiEnvelope<CourseDto>>(`/courses/${id}`);
  return res.data;
}

/** POST /courses */
export async function create(input: CreateCourseInput): Promise<CourseDto> {
  const res = await apiClient.post<ApiEnvelope<CourseDto>>('/courses', input);
  return res.data;
}

/** PUT /courses/:id */
export async function update(id: string, input: UpdateCourseInput): Promise<CourseDto> {
  const res = await apiClient.put<ApiEnvelope<CourseDto>>(`/courses/${id}`, input);
  return res.data;
}

/** DELETE /courses/:id — soft delete. */
export async function remove(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/courses/${id}`);
}
