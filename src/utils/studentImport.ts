import type { StudentImportRequestRow, StudentImportRow, StudentImportTeamDto } from '@/models/studentImport.model';
import { STUDENT_GROUP_ROLES } from '@/components/academic-data/StudentMembersPicker';
import * as studentService from '@/services/studentService';
import { buildStudentImportTemplate } from '@/utils/studentImportTemplate';

/** แถวที่ server อ่านจากไฟล์ (POST /students/import/parse) → รูปแบบที่หน้าตรวจไฟล์ใช้ */
export const fromParsedImportRow = (row: StudentImportRequestRow): StudentImportRow => ({
  rowNumber: row.row_number,
  code: row.student_code ?? '',
  name: row.name ?? '',
  email: row.email ?? '',
  username: row.username ?? '',
  departmentCode: row.department_code ?? '',
  enrollYear: row.admission_year ?? '',
  courseCode: row.course_code ?? '',
  teamName: row.team_name ?? '',
  teamRole: row.team_role ?? '',
  teamPosition: row.team_position ?? '',
});

/** แถวสำหรับส่ง API — ห้ามมี key อื่น (backend ใช้ forbidNonWhitelisted) */
export const toStudentImportRequestRow = (row: StudentImportRow): StudentImportRequestRow => ({
  row_number: row.rowNumber,
  student_code: row.code,
  name: row.name,
  email: row.email,
  username: row.username,
  department_code: row.departmentCode,
  admission_year: row.enrollYear,
  // ส่งเฉพาะช่องที่กรอก (ค่าดิบ รวม | คั่นหลายทีม)
  ...(row.courseCode ? { course_code: row.courseCode } : {}),
  ...(row.teamName ? { team_name: row.teamName } : {}),
  ...(row.teamRole ? { team_role: row.teamRole } : {}),
  ...(row.teamPosition ? { team_position: row.teamPosition } : {}),
});

/** ทีมหนึ่งรายการสำหรับแสดงผล เช่น "NS301 ทีม A (หัวหน้ากลุ่ม), ทีมใหม่" */
export const describeImportTeam = (team: StudentImportTeamDto) =>
  `${team.course_code} ${team.name} (${STUDENT_GROUP_ROLES[team.role_code].label})`
  + (team.position ? `, ${team.position}` : '')
  + (team.is_new ? ', ทีมใหม่' : '');

/** บันทึกไฟล์ที่โหลดเป็น blob ลงเครื่อง */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** ดาวน์โหลดเทมเพลตจาก public/templates พร้อมเติมสาขา วิชา ทีมล่าสุดจากระบบ */
export async function downloadStudentTemplate(): Promise<void> {
  const data = await studentService.getImportTemplateData();
  saveBlob(await buildStudentImportTemplate(data), 'student-import-template.xlsx');
}
