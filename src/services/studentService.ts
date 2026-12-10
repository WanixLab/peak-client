import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  CreateStudentInput,
  CreateStudentWithAccountInput,
  PagedResult,
  StudentDto,
  StudentUserRefDto,
  UpdateStudentInput,
} from '@/models';
import type {
  StudentImportRequestRow,
  StudentImportTemplateDataDto,
  StudentImportResultDto,
  StudentImportResultFileRow,
} from '@/models/studentImport.model';

/**
 * Student service — `/students`. Import as a namespace:
 * `import * as studentService from '@/services/studentService'`.
 */

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** GET /students — every active student, newest first, across all pages. */
export async function list(): Promise<StudentDto[]> {
  const students: StudentDto[] = [];
  for (let page = 0; ; page += 1) {
    const response = await apiClient.get<ApiEnvelope<PagedResult<StudentDto>>>('/students', {
      query: { page, page_size: MAX_PAGE_SIZE },
    });
    students.push(...response.data.items);
    if (students.length >= response.data.total_count || response.data.items.length === 0) return students;
  }
}

export interface StudentPageResult extends PagedResult<StudentDto> {
  summary: { total: number; departments: number; grouped: number; ungrouped: number };
  filter_options: { departments: { id: string; name: string }[]; admission_years: number[] };
}

/** GET /students — one page only (the students table). */
export async function listPage(query: {
  page: number;
  page_size: number;
  keyword?: string;
  department_id?: string;
  admission_year?: number;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}): Promise<StudentPageResult> {
  const response = await apiClient.get<ApiEnvelope<StudentPageResult>>('/students', { query: { ...query } });
  return response.data;
}

/** GET /students/:id */
export async function get(id: string): Promise<StudentDto> {
  const res = await apiClient.get<ApiEnvelope<StudentDto>>(`/students/${id}`);
  return res.data;
}

/**
 * GET /students/student-users — STUDENT-type accounts not yet linked to an active
 * student (max 50, by username). `keyword` searches username/name/email; pass
 * `studentId` when editing so that student's own account stays in the list.
 */
export async function studentUsers(keyword?: string, studentId?: string): Promise<StudentUserRefDto[]> {
  const res = await apiClient.get<ApiEnvelope<StudentUserRefDto[]>>('/students/student-users', {
    query: { ...(keyword ? { keyword } : {}), ...(studentId ? { student_id: studentId } : {}) },
  });
  return res.data;
}

/** POST /students — 409 when the account or student code is already taken. */
export async function create(input: CreateStudentInput): Promise<StudentDto> {
  const res = await apiClient.post<ApiEnvelope<StudentDto>>('/students', input);
  return res.data;
}

/**
 * POST /students/with-account — creates a STUDENT-type account and the student in
 * one transaction. 409 when the username, email or student code is taken.
 */
export async function createWithAccount(input: CreateStudentWithAccountInput): Promise<StudentDto> {
  const res = await apiClient.post<ApiEnvelope<StudentDto>>('/students/with-account', input);
  return res.data;
}

/**
 * POST /students/import/parse — the server reads the .xlsx (sheet "กรอกข้อมูล", headers on row 4,
 * data from row 6) and returns raw rows ready for /import/validate. 400 messages are Thai; 413 = over 5 MB.
 */
export async function parseImportFile(file: File): Promise<StudentImportRequestRow[]> {
  const form = new FormData();
  form.append('file', file);
  const res = await apiClient.post<ApiEnvelope<StudentImportRequestRow[]>>('/students/import/parse', form);
  return res.data;
}

/** POST /students/import/validate — dry run (writes nothing); per-row errors come back as `invalid` rows. */
export async function validateImport(rows: StudentImportRequestRow[]): Promise<StudentImportResultDto> {
  const res = await apiClient.post<ApiEnvelope<StudentImportResultDto>>('/students/import/validate', { rows });
  return res.data;
}

/**
 * POST /students/import — re-validates, then saves each valid row in its own transaction
 * (new STUDENT account + student). `temporary_password` comes back only here, once.
 */
export async function importStudents(rows: StudentImportRequestRow[]): Promise<StudentImportResultDto> {
  const res = await apiClient.post<ApiEnvelope<StudentImportResultDto>>('/students/import', { rows });
  return res.data;
}

/** POST /students/import/result-file — the server formats the result .xlsx (system colours); nothing is stored. */
export async function downloadImportResultFile(rows: StudentImportResultFileRow[]): Promise<Blob> {
  return apiClient.postBlob('/students/import/result-file', { rows });
}

/** GET /students/import/template-data — สาขา วิชา ทีม สำหรับเติมเทมเพลตใน public/templates */
export async function getImportTemplateData(): Promise<StudentImportTemplateDataDto> {
  const res = await apiClient.get<ApiEnvelope<StudentImportTemplateDataDto>>('/students/import/template-data');
  return res.data;
}

/** PUT /students/:id */
export async function update(id: string, input: UpdateStudentInput): Promise<StudentDto> {
  const res = await apiClient.put<ApiEnvelope<StudentDto>>(`/students/${id}`, input);
  return res.data;
}

/** DELETE /students/:id — soft delete; the user account is kept. */
export async function remove(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/students/${id}`);
}
