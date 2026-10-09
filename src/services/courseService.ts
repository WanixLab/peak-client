import { apiClient } from './apiClient';
import type { ApiEnvelope, PagedResult } from '@/models';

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
