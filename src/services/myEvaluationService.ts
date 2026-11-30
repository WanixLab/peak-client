import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  MyEvaluationsDto,
  MyEvaluationTaskDto,
  SaveMyEvaluationResponseInput,
} from '@/models';

/** My-evaluations service — `/evaluation/my-tasks`. */

export interface MyEvaluationsPageQuery {
  page: number;
  page_size: number;
  keyword?: string;
  evaluation_type?: string;
  course_id?: string;
  target_type?: 'group' | 'student';
  status?: 'pending' | 'draft' | 'submitted';
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
  /** mine = เฉพาะงานที่ตัวเองเป็นผู้ประเมิน (ค่าเริ่มต้น), all = ทุกคน (เฉพาะผู้ดูแลระบบ) */
  scope?: 'mine' | 'all';
}

export interface MyEvaluationsPageDto extends MyEvaluationsDto {
  total_count: number;
  /** นับจากทุกงานของผู้ใช้ ไม่ขึ้นกับตัวกรอง */
  summary: { all: number; pending: number; draft: number; submitted: number };
  filter_options: { evaluation_types: string[]; courses: { id: string; label: string }[] };
  /** ผู้ใช้ขอดูงานของทุกคนได้ (ADMIN / SYSTEM_MANAGER) */
  can_see_all: boolean;
}

/** GET /evaluation/my-tasks — one page of the signed-in user's tasks (admins may pass `scope: 'all'`) with their form schemas. */
export async function listMinePage(query: MyEvaluationsPageQuery): Promise<MyEvaluationsPageDto> {
  const res = await apiClient.get<ApiEnvelope<MyEvaluationsPageDto>>('/evaluation/my-tasks', { query: { ...query } });
  return res.data;
}

/**
 * Every task of the user — only for the home dashboard, which summarises them all.
 * List pages use `listMinePage`.
 */
export async function listMine(): Promise<MyEvaluationsDto> {
  const tasks: MyEvaluationTaskDto[] = [];
  const versions = new Map<string, MyEvaluationsDto['form_versions'][number]>();
  for (let page = 0; ; page += 1) {
    const data = await listMinePage({ page, page_size: 200 });
    tasks.push(...data.tasks);
    data.form_versions.forEach((version) => versions.set(version.id, version));
    if (tasks.length >= data.total_count || data.tasks.length === 0) break;
  }
  return { tasks, form_versions: [...versions.values()] };
}

/** GET /evaluation/my-tasks/:id — one task with its form schema (the evaluation page). */
export async function getMine(id: string): Promise<MyEvaluationsDto> {
  const res = await apiClient.get<ApiEnvelope<MyEvaluationsDto>>(`/evaluation/my-tasks/${id}`);
  return res.data;
}

/** PUT /evaluation/my-tasks/:id/response — save a draft or submit (own tasks only). */
export async function saveResponse(id: string, input: SaveMyEvaluationResponseInput): Promise<MyEvaluationTaskDto> {
  const res = await apiClient.put<ApiEnvelope<MyEvaluationTaskDto>>(`/evaluation/my-tasks/${id}/response`, input);
  return res.data;
}
