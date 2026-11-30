import { apiClient } from './apiClient';
import type { ApiEnvelope, CreateGroupInput, GroupDto, UpdateGroupInput } from '@/models';

/**
 * Group service — `/groups`, always scoped to one course. Import as a
 * namespace: `import * as groupService from '@/services/groupService'`.
 */

/** GET /groups/by-course/:courseId — every group of the course with its members. */
export async function listByCourse(courseId: string): Promise<GroupDto[]> {
  const res = await apiClient.get<ApiEnvelope<GroupDto[]>>(`/groups/by-course/${courseId}`);
  return res.data;
}

/** 1 แถวของหน้ากลุ่ม/ทีม — เฉพาะที่ตารางแสดง (members คือ avatar ไม่เกิน 6 คน) */
export interface CourseGroupRowDto {
  id: string;
  name: string;
  course: { id: string; code: string; name: string };
  member_count: number;
  role_counts: Record<string, number>;
  members: MemberPreviewDto[];
}

export interface CourseGroupsPage {
  items: CourseGroupRowDto[];
  total_count: number;
  summary: { total_groups: number; members_grouped: number; avg_size: number };
}

/** GET /groups/course-groups — one page of the groups page (no course_id = every groupable course). */
export async function listCourseGroups(query: { page: number; page_size: number; course_id?: string; keyword?: string }): Promise<CourseGroupsPage> {
  const res = await apiClient.get<ApiEnvelope<CourseGroupsPage>>('/groups/course-groups', { query: { ...query } });
  return res.data;
}

/** POST /groups — 409 when the name already exists in the course. */
export async function create(input: CreateGroupInput): Promise<GroupDto> {
  const res = await apiClient.post<ApiEnvelope<GroupDto>>('/groups', input);
  return res.data;
}

/** PUT /groups/:id */
export async function update(id: string, input: UpdateGroupInput): Promise<GroupDto> {
  const res = await apiClient.put<ApiEnvelope<GroupDto>>(`/groups/${id}`, input);
  return res.data;
}

/** DELETE /groups/:id — removes the group from this course only (soft delete). */
export async function remove(id: string, courseId: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/groups/${id}`, { query: { course_id: courseId } });
}

/** สมาชิกแบบย่อสำหรับแสดง avatar */
export interface MemberPreviewDto {
  id: string;
  user: { id: string; username: string; name: string; profile_url: string | null };
  student: { student_code: string; name: string } | null;
  role: { code: string };
}

export interface GroupMemberPreviewDto {
  group_id: string;
  course_id: string;
  member_count: number;
  role_counts: Record<string, number>;
  members: MemberPreviewDto[];
}

/** GET /groups/member-previews — avatar สมาชิกไม่กี่คนพร้อมจำนวนรวม ของหลายกลุ่มในคำขอเดียว */
export async function memberPreviews(pairs: { groupId: string; courseId: string }[], limit = 6): Promise<GroupMemberPreviewDto[]> {
  if (!pairs.length) return [];
  const res = await apiClient.get<ApiEnvelope<GroupMemberPreviewDto[]>>('/groups/member-previews', {
    query: { pairs: pairs.map((p) => `${p.groupId}:${p.courseId}`).join(','), limit },
  });
  return res.data;
}
