/**
 * แปลงข้อความ error ของ ValidationPipe (class-validator, ภาษาอังกฤษ) เป็นภาษาไทย
 *
 * backend ตอบ `{ message: 'Validation failed', data: { errors: string[] } }` เมื่อข้อมูลที่ส่งไปไม่ผ่าน DTO
 * — แต่ละข้อความขึ้นต้นด้วยชื่อ field เช่น "email must be an email", "rows.2.admission_year must be ..."
 * ข้อความที่ไม่รู้จักแสดงตามเดิม
 */

/** ชื่อ field ใน request → ชื่อที่ผู้ใช้เห็น */
const FIELD_LABELS: Record<string, string> = {
  student_code: 'รหัสนักศึกษา',
  name: 'ชื่อ',
  user_name: 'ชื่อบัญชี',
  email: 'อีเมล',
  username: 'ชื่อผู้ใช้',
  password: 'รหัสผ่าน',
  user_id: 'บัญชีผู้ใช้',
  user_type_id: 'ประเภทผู้ใช้งาน',
  department_id: 'สาขา',
  department_code: 'รหัสสาขา',
  faculty_id: 'คณะ',
  admission_year: 'ปีที่เข้าศึกษา',
  course_id: 'รายวิชา',
  course_code: 'รหัสวิชา',
  assessment_type: 'รูปแบบการประเมิน',
  team_name: 'ทีม',
  team_role: 'บทบาทในทีม',
  team_position: 'ตำแหน่งในทีม',
  members: 'สมาชิก',
  role_code: 'บทบาท',
  position: 'ตำแหน่ง',
  status_code: 'สถานะ',
  user_status_code: 'สถานะบัญชี',
  profile_url: 'URL รูปโปรไฟล์',
  description: 'คำอธิบาย',
  code: 'รหัส',
  year: 'ปีการศึกษา',
  semesters: 'ภาคเรียน',
  start: 'วันเริ่ม',
  end: 'วันสิ้นสุด',
  rows: 'รายการ',
  row_number: 'ลำดับแถว',
  keyword: 'คำค้นหา',
  page: 'หน้า',
  page_size: 'จำนวนต่อหน้า',
};

const labelOf = (field: string) => FIELD_LABELS[field] ?? field;

/** "rows.2.admission_year" → { prefix: 'รายการที่ 3 · ', field: 'admission_year' } */
function splitPath(path: string) {
  const parts = path.split('.');
  const field = parts.pop() ?? path;
  const prefix = parts
    .map((part, index) => (/^\d+$/.test(part) ? `${labelOf(parts[index - 1] ?? '')}ที่ ${Number(part) + 1}` : null))
    .filter(Boolean)
    .join(' · ');
  return { prefix: prefix ? `${prefix} · ` : '', field };
}

/** แบบข้อความของ class-validator → ภาษาไทย (`$f` = ชื่อ field, `$1`.. = ค่าที่จับได้) */
const RULES: [RegExp, (label: string, ...groups: string[]) => string][] = [
  [/^property (\S+) should not exist$/, (label) => `ไม่รองรับข้อมูล “${label}”`],
  [/^(\S+) should not be empty$/, (label) => `กรุณากรอก${label}`],
  [/^(\S+) must be an email$/, (label) => `${label}ต้องเป็นอีเมลที่ถูกต้อง`],
  [/^(\S+) must be a UUID$/, (label) => `${label}ไม่ถูกต้อง`],
  [/^(\S+) must be a string$/, (label) => `${label}ต้องเป็นข้อความ`],
  [/^(\S+) must be a boolean value$/, (label) => `${label}ต้องเป็นค่าใช่/ไม่ใช่`],
  [/^(\S+) must be an integer number$/, (label) => `${label}ต้องเป็นจำนวนเต็ม`],
  [/^(\S+) must be a number conforming to the specified constraints$/, (label) => `${label}ต้องเป็นตัวเลข`],
  [/^(\S+) must be an array$/, (label) => `${label}ต้องเป็นรายการ`],
  [/^(\S+) must be a valid ISO 8601 date string$/, (label) => `${label}ต้องเป็นวันที่ที่ถูกต้อง`],
  [/^(\S+) must be longer than or equal to (\d+) characters$/, (label, min) => `${label}ต้องมีอย่างน้อย ${min} ตัวอักษร`],
  [/^(\S+) must be shorter than or equal to (\d+) characters$/, (label, max) => `${label}ต้องไม่เกิน ${max} ตัวอักษร`],
  [/^(\S+) must not be less than (\S+)$/, (label, min) => `${label}ต้องไม่น้อยกว่า ${min}`],
  [/^(\S+) must not be greater than (\S+)$/, (label, max) => `${label}ต้องไม่มากกว่า ${max}`],
  [/^(\S+) must contain at least (\d+) elements$/, (label, min) => `${label}ต้องมีอย่างน้อย ${min} รายการ`],
  [/^(\S+) must contain no more than (\d+) elements$/, (label, max) => `${label}ต้องไม่เกิน ${max} รายการ`],
  [/^(\S+) must be one of the following values: (.+)$/, (label, values) => `${label}ต้องเป็นค่าใดค่าหนึ่งต่อไปนี้: ${values}`],
  [/^(\S+) must match .+ regular expression$/, (label) => `รูปแบบ${label}ไม่ถูกต้อง`],
];

/** แปลงข้อความ error หนึ่งข้อ — ไม่ตรงแบบไหนเลย คืนข้อความเดิม */
export function toThaiValidationError(message: string): string {
  for (const [pattern, format] of RULES) {
    const match = pattern.exec(message.trim());
    if (!match) continue;
    const [, path, ...groups] = match;
    const { prefix, field } = splitPath(path);
    return prefix + format(labelOf(field), ...groups);
  }
  return message;
}

/** รวมรายการ error เป็นข้อความเดียว (ตัดข้อความซ้ำ) */
export function toThaiValidationMessage(errors: unknown[]): string {
  const messages = [...new Set(errors.map((error) => toThaiValidationError(String(error))))];
  return messages.length ? `ข้อมูลไม่ถูกต้อง: ${messages.join(' / ')}` : 'ข้อมูลไม่ถูกต้อง';
}
