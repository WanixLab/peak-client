import { z } from 'zod';

/** วิธีผูกบัญชีตอนเพิ่มนักศึกษา — เลือกบัญชีที่มีอยู่ หรือสร้างบัญชีใหม่พร้อมกัน */
export type StudentAccountMode = 'existing' | 'new';

/** รหัสผ่านขั้นต่ำของบัญชีใหม่ — ตรงกับ backend (CreateStudentWithAccountDto) */
export const STUDENT_PASSWORD_MIN_LENGTH = 8;

/** ปีที่เข้าศึกษา (ค.ศ.) ที่ backend รับ — ตั้งแต่ 2400 ขึ้นไปถือเป็น พ.ศ. */
export const ADMISSION_YEAR_MIN = 2000;
export const ADMISSION_YEAR_MAX = 2399;
/** ผลต่างระหว่าง พ.ศ. กับ ค.ศ. */
const BE_OFFSET = 543;

/** ปีที่เป็น พ.ศ. (ข้อมูลเก่า) → ค.ศ.; ปี ค.ศ. คืนค่าเดิม */
export const toCeYear = (year: number) => (year > ADMISSION_YEAR_MAX ? year - BE_OFFSET : year);
/** ปีที่เก็บ (ค.ศ. หรือ พ.ศ. ของข้อมูลเก่า) → พ.ศ. สำหรับแสดงผล */
export const toBeYear = (year: number) => toCeYear(year) + BE_OFFSET;

/** Validation ของฟอร์มนักศึกษา — ช่องบัญชีที่ต้องกรอกขึ้นกับ `accountMode` */
export const studentFormSchema = z
  .object({
    accountMode: z.enum(['existing', 'new']),
    userId: z.string(),
    username: z.string().trim(),
    email: z.string().trim(),
    password: z.string(),
    code: z.string().trim().min(1, 'กรุณากรอกรหัสนักศึกษา'),
    name: z.string().trim().min(1, 'กรุณากรอกชื่อ-นามสกุล'),
    departmentId: z.string().min(1, 'กรุณาเลือกสาขา'),
    /** ปี ค.ศ. ที่เข้าศึกษา */
    enrollYear: z.string().refine((value) => {
      const year = Number(value);
      return Number.isInteger(year) && year >= ADMISSION_YEAR_MIN && year <= ADMISSION_YEAR_MAX;
    }, `ปีที่เข้าศึกษาต้องเป็น ค.ศ. ระหว่าง ${ADMISSION_YEAR_MIN}–${ADMISSION_YEAR_MAX}`),
  })
  .superRefine((data, context) => {
    const issue = (path: string, message: string) => context.addIssue({ code: 'custom', path: [path], message });
    if (data.accountMode === 'existing') {
      if (!data.userId) issue('userId', 'กรุณาเลือกบัญชีผู้ใช้');
      return;
    }
    if (!data.username) issue('username', 'กรุณากรอกชื่อผู้ใช้');
    else if (!/^[A-Za-z0-9._-]+$/.test(data.username)) issue('username', 'ใช้ได้เฉพาะ a-z, 0-9, จุด (.), ขีด (-) และขีดล่าง (_)');
    if (!data.email) issue('email', 'กรุณากรอกอีเมล');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) issue('email', 'รูปแบบอีเมลไม่ถูกต้อง');
    if (data.password.length < STUDENT_PASSWORD_MIN_LENGTH) issue('password', `รหัสผ่านต้องมีอย่างน้อย ${STUDENT_PASSWORD_MIN_LENGTH} ตัวอักษร`);
  }, {
    // ตรวจช่องบัญชีพร้อมช่องอื่นเสมอ — กดบันทึกครั้งเดียว error ขึ้นครบ
    when: () => true,
  });

export type StudentFormValues = z.infer<typeof studentFormSchema>;

/** ข้อมูลนักศึกษาที่ส่งกลับจากฟอร์ม (ยังไม่มี id) */
export type StudentInput = StudentFormValues;
