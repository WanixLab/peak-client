import type { StudentImportCatalog, StudentImportPlan, StudentImportRow } from '@/models/studentImport.model';

export const STUDENT_IMPORT_HEADERS = [
  'รหัสนักศึกษา *', 'ชื่อ-นามสกุล *', 'อีเมล *', 'ชื่อผู้ใช้ *', 'รหัสสาขา *',
  'ปีที่เข้าศึกษา (พ.ศ.) *', 'กลุ่มสิทธิ์ *', 'ทีม', 'บทบาทในทีม', 'ตำแหน่งในทีม',
];
/** ป้ายบทบาทในเทมเพลตใช้คำเดียวกับ dropdown ในหน้าแก้ไขทีม (StudentMembersPicker) */
export const STUDENT_IMPORT_ROLES = { 'ที่ปรึกษากลุ่ม': 'ADVISOR', 'หัวหน้ากลุ่ม': 'LEADER', 'สมาชิก': 'MEMBER' } as const;
export const STUDENT_IMPORT_ROLE_CODES = Object.values(STUDENT_IMPORT_ROLES);
/** แถวที่ 5 ของชีต “กรอกข้อมูล” เป็นตัวอย่าง จึงอ่านข้อมูลจริงจากแถวที่ 6 (index 5) */
const FIRST_DATA_INDEX = 5;
const normalize = (value: string) => value.trim().toLocaleLowerCase('th');
const split = (value: string) => [...new Set(value.split('|').map((item) => item.trim()).filter(Boolean))];
const toRoleCode = (value: string) => STUDENT_IMPORT_ROLES[value.trim() as keyof typeof STUDENT_IMPORT_ROLES] ?? value.trim().toUpperCase();

export function parseStudentWorkbook(rows: unknown[][]): StudentImportRow[] {
  if (STUDENT_IMPORT_HEADERS.some((header, index) => String(rows[3]?.[index] ?? '').trim() !== header)) {
    throw new Error('หัวคอลัมน์แถวที่ 4 ไม่ตรงกับเทมเพลต กรุณาใช้ไฟล์ที่ดาวน์โหลดจากหน้านักศึกษา');
  }
  const result: StudentImportRow[] = [];
  for (let index = FIRST_DATA_INDEX; index < rows.length; index++) {
    const cells = STUDENT_IMPORT_HEADERS.map((_, column) => String(rows[index]?.[column] ?? '').trim());
    if (!cells.some(Boolean)) continue;
    const [code, name, email, username, departmentId, enrollYear, permissionNames, teamNames, role, position] = cells;
    result.push({ rowNumber: index + 1, code, name, email, username, departmentId, enrollYear, permissionNames, teamNames, role: toRoleCode(role) || 'MEMBER', position });
  }
  if (!result.length) throw new Error('ไม่พบข้อมูล กรุณากรอกชีต “กรอกข้อมูล” ตั้งแต่แถวที่ 6');
  if (result.length > 500) throw new Error('นำเข้าได้ไม่เกิน 500 รายการต่อครั้ง');
  return result;
}

export function planStudentImport(rows: StudentImportRow[], catalog: StudentImportCatalog): StudentImportPlan[] {
  const departments = catalog.organization.flatMap((faculty) => faculty.children ?? []);
  return rows.map((row) => {
    const errors: string[] = [];
    if (![row.code, row.name, row.email, row.username, row.departmentId, row.enrollYear, row.permissionNames].every(Boolean)) errors.push('กรอกช่องที่มี * ให้ครบ');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) errors.push('อีเมลไม่ถูกต้อง');
    if (!/^\d{4}$/.test(row.enrollYear)) errors.push('ปีที่เข้าศึกษาต้องเป็น พ.ศ. 4 หลัก');
    if (!departments.some((department) => department.id === row.departmentId)) errors.push('ไม่พบรหัสสาขา');
    for (const key of ['code', 'username', 'email'] as const) {
      if (row[key] && rows.filter((other) => normalize(other[key]) === normalize(row[key])).length > 1) errors.push(`${({ code: 'รหัสนักศึกษา', username: 'ชื่อผู้ใช้', email: 'อีเมล' })[key]}ซ้ำในไฟล์`);
    }
    const student = catalog.students.find((item) => normalize(item.code) === normalize(row.code));
    const usernameAccount = catalog.accounts.find((item) => normalize(item.username) === normalize(row.username));
    const emailAccount = catalog.accounts.find((item) => normalize(item.email) === normalize(row.email));
    if ((usernameAccount || emailAccount) && usernameAccount?.id !== emailAccount?.id) errors.push('ชื่อผู้ใช้และอีเมลไม่ตรงกับบัญชีเดียวกัน');
    const account = usernameAccount?.id === emailAccount?.id ? usernameAccount : undefined;
    if (student?.userId && student.userId !== account?.id) errors.push('นักศึกษานี้ผูกกับบัญชีอื่นแล้ว');
    if (account && catalog.students.some((item) => item.userId === account.id && item.id !== student?.id)) errors.push('บัญชีนี้ผูกกับนักศึกษาอีกคนแล้ว');
    const permissionGroupIds = split(row.permissionNames).flatMap((name) => {
      const group = catalog.permissionGroups.find((item) => normalize(item.name) === normalize(name));
      if (!group) errors.push(`ไม่พบกลุ่มสิทธิ์ “${name}”`);
      return group ? [group.id] : [];
    });
    const groupIds = split(row.teamNames).flatMap((name) => {
      const matches = catalog.groups.filter((item) => normalize(item.name) === normalize(name));
      if (!matches.length) errors.push(`ไม่พบทีม “${name}”`);
      else if (matches.length > 1) errors.push(`ชื่อทีม “${name}” ซ้ำกันหลายรายวิชา กรุณาแก้ชื่อทีมให้ไม่ซ้ำก่อนนำเข้า`);
      else if (!catalog.subjects.some((subject) => subject.id === matches[0].subjectId)) errors.push(`ไม่พบรายวิชาของทีม “${name}”`);
      else return [matches[0].id];
      return [];
    });
    if (row.teamNames && !STUDENT_IMPORT_ROLE_CODES.some((code) => code === row.role)) errors.push('บทบาทในทีมต้องเป็น สมาชิก หัวหน้ากลุ่ม หรือ ที่ปรึกษากลุ่ม');
    if (!row.teamNames && row.position) errors.push('ระบุทีมก่อนกรอกตำแหน่งในทีม');
    return { ...row, errors, studentId: student?.id, accountId: account?.id, permissionGroupIds, groupIds, action: student ? 'update' : 'create' };
  });
}

/** Build the complete next state before committing, so invalid rows never partly apply. */
export function applyStudentImport(rows: StudentImportRow[], catalog: StudentImportCatalog, newId: () => string) {
  const plans = planStudentImport(rows, catalog);
  if (plans.some((row) => row.errors.length)) throw new Error('ข้อมูลมีข้อผิดพลาด กรุณาตรวจไฟล์ก่อนนำเข้า');
  let students = [...catalog.students];
  let accounts = [...catalog.accounts];
  let groups = [...catalog.groups];
  const imported: string[] = [];
  for (const row of plans) {
    const userId = row.accountId ?? `user-${newId()}`;
    const studentId = row.studentId ?? `st-${newId()}`;
    const existing = accounts.find((account) => account.id === userId);
    accounts = existing ? accounts.map((account) => account.id !== userId ? account : {
      ...account, permissionGroupIds: [...new Set([...account.permissionGroupIds, ...row.permissionGroupIds])],
    }) : [...accounts, { id: userId, name: row.name, email: row.email, username: row.username, profileUrl: '',
      permissionGroupIds: row.permissionGroupIds, status: 'ACTIVE' as const, mustChangePassword: true }];
    const student = { id: studentId, userId, code: row.code, name: row.name, departmentId: row.departmentId, enrollYear: row.enrollYear };
    students = row.studentId ? students.map((item) => item.id === studentId ? { ...item, ...student } : item) : [...students, student];
    groups = groups.map((group) => {
      if (!row.groupIds.includes(group.id)) return group;
      const details = group.memberDetails ?? group.memberIds.map((id, index) => ({ studentId: id, roleId: index === 0 ? 'LEADER' as const : 'MEMBER' as const, position: '' }));
      const member = { studentId, roleId: row.role as 'ADVISOR' | 'LEADER' | 'MEMBER', position: row.position };
      return { ...group, memberIds: [...new Set([...group.memberIds, studentId])],
        memberDetails: [...details.filter((item) => item.studentId !== studentId), member] };
    });
    imported.push(studentId);
  }
  return { students, accounts, groups, imported };
}

export function downloadStudentTemplate() {
  const link = document.createElement('a');
  link.href = '/templates/student-import-template.xlsx';
  link.download = 'student-import-template.xlsx';
  link.click();
}
