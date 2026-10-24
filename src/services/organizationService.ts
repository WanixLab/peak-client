import { apiClient } from './apiClient';
import type {
  ApiEnvelope,
  CreateDepartmentInput,
  CreateFacultyInput,
  DepartmentDto,
  FacultyDto,
  FacultyWithDepartmentsDto,
  OrganizationSummaryDto,
  PagedResult,
  UpdateDepartmentInput,
  UpdateFacultyInput,
} from '@/models';

/**
 * Organization service — `/faculties` and `/departments`.
 *
 * Both endpoints paginate. Pickers want the whole tree at once, so the
 * functions below ask for a single page at the backend's maximum size.
 */

/** Largest `page_size` the backend accepts (see `PaginationQueryDto`). */
const MAX_PAGE_SIZE = 200;

/** GET /faculties — one page at max size, which covers every real dataset. */
export async function listFaculties(): Promise<FacultyDto[]> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<FacultyDto>>>('/faculties', {
    query: { page: 0, page_size: MAX_PAGE_SIZE },
  });
  return res.data.items;
}

/** GET /departments — each row carries its faculty inline. */
export async function listDepartments(): Promise<DepartmentDto[]> {
  const res = await apiClient.get<ApiEnvelope<PagedResult<DepartmentDto>>>('/departments', {
    query: { page: 0, page_size: MAX_PAGE_SIZE },
  });
  return res.data.items;
}

/** POST /faculties — 409 when the code or name already belongs to an active faculty. */
export async function createFaculty(input: CreateFacultyInput): Promise<FacultyDto> {
  const res = await apiClient.post<ApiEnvelope<FacultyDto>>('/faculties', input);
  return res.data;
}

/** POST /departments — 409 when the code or name repeats within the same faculty. */
export async function createDepartment(input: CreateDepartmentInput): Promise<DepartmentDto> {
  const res = await apiClient.post<ApiEnvelope<DepartmentDto>>('/departments', input);
  return res.data;
}

/** GET /faculties/:id */
export async function getFaculty(id: string): Promise<FacultyDto> {
  const res = await apiClient.get<ApiEnvelope<FacultyDto>>(`/faculties/${id}`);
  return res.data;
}

/** PUT /faculties/:id — fields left out stay as they are. */
export async function updateFaculty(id: string, input: UpdateFacultyInput): Promise<FacultyDto> {
  const res = await apiClient.put<ApiEnvelope<FacultyDto>>(`/faculties/${id}`, input);
  return res.data;
}

/** DELETE /faculties/:id — soft delete. */
export async function removeFaculty(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/faculties/${id}`);
}

/** GET /departments/:id */
export async function getDepartment(id: string): Promise<DepartmentDto> {
  const res = await apiClient.get<ApiEnvelope<DepartmentDto>>(`/departments/${id}`);
  return res.data;
}

/** PUT /departments/:id — fields left out stay as they are; `faculty_id` moves it. */
export async function updateDepartment(id: string, input: UpdateDepartmentInput): Promise<DepartmentDto> {
  const res = await apiClient.put<ApiEnvelope<DepartmentDto>>(`/departments/${id}`, input);
  return res.data;
}

/** DELETE /departments/:id — soft delete. */
export async function removeDepartment(id: string): Promise<void> {
  await apiClient.delete<ApiEnvelope<null>>(`/departments/${id}`);
}

/** GET /faculties/with-departments — คณะทั้งหมดพร้อมภาควิชา/สาขาในเส้นเดียว (ไม่แบ่งหน้า) */
export async function listFacultiesWithDepartments(): Promise<FacultyWithDepartmentsDto[]> {
  const res = await apiClient.get<ApiEnvelope<FacultyWithDepartmentsDto[]>>('/faculties/with-departments');
  return res.data;
}

/** GET /faculties/with-departments/summary — ยอดรวมนักศึกษา/รายวิชา พร้อมยอดแยกรายภาควิชา */
export async function summary(): Promise<OrganizationSummaryDto> {
  const res = await apiClient.get<ApiEnvelope<OrganizationSummaryDto>>('/faculties/with-departments/summary');
  return res.data;
}
