export interface StudentAccount {
  id: string;
  username: string;
  email: string;
  name: string;
  profileUrl: string;
  permissionGroupIds: string[];
  status: 'ACTIVE' | 'INACTIVE';
  mustChangePassword: boolean;
}
export interface StudentPermissionGroup { id: string; name: string }

/** หนึ่งแถวจากชีต “กรอกข้อมูล” — ค่าดิบจากเซลล์ (backend เป็นคนตรวจ) */
export interface StudentImportRow {
  rowNumber: number;
  code: string;
  name: string;
  email: string;
  username: string;
  /** departments.code เช่น CMD — ไม่ใช่ id */
  departmentCode: string;
  enrollYear: string;
  /** คอลัมน์ทีม (G–J) — ค่าดิบจากเซลล์ รวม | คั่นหลายทีม; ไฟล์ที่ไม่มีคอลัมน์ทีมได้ '' */
  courseCode: string;
  teamName: string;
  teamRole: string;
  teamPosition: string;
}

/** แถวที่ส่งให้ POST /students/import(/validate) — ห้ามมี key อื่น (backend ใช้ forbidNonWhitelisted) */
export interface StudentImportRequestRow {
  row_number: number;
  student_code?: string;
  name?: string;
  email?: string;
  username?: string;
  department_code?: string;
  admission_year?: string;
  /** 'NS301|MT102' จับคู่ตามลำดับกับ team_name — วิชาเดียวใช้กับทุกทีม */
  course_code?: string;
  /** 'ทีม A|ทีม B' */
  team_name?: string;
  /**
   * สมาชิก / หัวหน้ากลุ่ม หรือรหัส — ใช้กับทุกทีมในแถว
   * คอลัมน์ทีมทั้ง 4 (วิชา/ทีม/บทบาท/ตำแหน่ง) ต้องกรอกครบหรือว่างทั้งหมด (server ตอบ TEAM_INCOMPLETE)
   */
  team_role?: string;
  team_position?: string;
}

/** ทีมของแถว — `is_new` = ยังไม่มีในรายวิชานั้น จะถูกสร้างตอนนำเข้า */
export interface StudentImportTeamDto {
  name: string;
  course_code: string;
  /** ผู้ที่นำเข้าเป็นนักศึกษาเสมอ — ที่ปรึกษากลุ่ม (ADVISOR) ตั้งได้จากหน้าแก้ไขกลุ่มเท่านั้น */
  role_code: 'LEADER' | 'MEMBER';
  position: string | null;
  is_new: boolean;
  /** มีหลังนำเข้าสำเร็จ */
  group_id?: string;
}

export interface StudentImportErrorDto {
  code: string;
  /** ข้อความภาษาไทย พร้อมแสดง */
  message: string;
}

export interface StudentImportResultRowDto {
  row_number: number;
  student_code: string;
  name: string;
  /** validate: valid | invalid — import: created | invalid | failed */
  status: 'valid' | 'invalid' | 'created' | 'failed';
  errors: StudentImportErrorDto[];
  student_id?: string;
  username?: string;
  /** ส่งมาครั้งเดียวเฉพาะแถวที่สร้างสำเร็จ */
  temporary_password?: string;
  teams: StudentImportTeamDto[];
}

/** หนึ่งแถวของ POST /students/import/result-file — server จัดรูปแบบไฟล์ ไม่เก็บข้อมูลไว้ */
export interface StudentImportResultFileRow {
  row_number: number;
  student_code: string;
  name: string;
  username?: string;
  email?: string;
  /** ข้อความพร้อมแสดง หลายทีมคั่นด้วย "\n" */
  teams?: string;
  temporary_password?: string;
  status: 'created' | 'invalid' | 'failed';
  /** ข้อความ error ภาษาไทยที่รวมแล้ว */
  detail?: string;
}

export interface StudentImportResultDto {
  total: number;
  succeeded: number;
  failed: number;
  rows: StudentImportResultRowDto[];
}

/** GET /students/import/template-data — ข้อมูลจากระบบสำหรับเติมเทมเพลตนำเข้า */
export interface StudentImportTemplateDataDto {
  departments: { code: string; name: string; faculty: string }[];
  /** วิชาที่ใช้ทีมได้ */
  courses: { code: string; name: string; department_code: string }[];
  teams: { name: string; course_code: string; members: number }[];
  year: number;
}
