import { z } from 'zod';

/** Validation ของฟอร์มรายวิชา — ใช้ร่วมกันทั้ง "บันทึก" และ "บันทึกฉบับร่าง" */
const baseSubjectFormSchema = z.object({
  // รับเฉพาะ A-Z, 0-9 และ - กันอักขระที่มองไม่เห็น (เช่น "์" ที่ติดมาตอนลืมเปลี่ยนภาษา) ทำให้เช็กซ้ำไม่เจอ
  code: z
    .string()
    .trim()
    .min(1, 'กรุณากรอกรหัสวิชา')
    .regex(/^[A-Za-z0-9-]+$/, 'รหัสวิชาใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ -'),
  name: z.string().trim().min(1, 'กรุณากรอกชื่อวิชา'),
  description: z.string(),
  departmentId: z.string().min(1, 'กรุณาเลือกสาขา'),
  status: z.enum(['published', 'draft']),
  evaluationMode: z.enum(['individual', 'group', 'both']),
});

/** รหัสวิชาเทียบแบบเดียวกับที่บันทึก (ตัดช่องว่าง + ตัวพิมพ์ใหญ่) */
const normalizeCode = (code: string) => code.trim().toUpperCase();

/**
 * รหัสวิชาห้ามซ้ำกับรายวิชาที่มีอยู่แล้ว (ยกเว้นรหัสเดิมของตัวเอง ตอนแก้ไข)
 * — backend เช็กซ้ำอีกชั้นตอนบันทึก
 */
export const buildSubjectFormSchema = (existingCodes: string[] = [], initialCode?: string) => {
  const taken = new Set(existingCodes.map(normalizeCode));
  if (initialCode) taken.delete(normalizeCode(initialCode));
  return baseSubjectFormSchema.refine((data) => !taken.has(normalizeCode(data.code)), {
    path: ['code'],
    message: 'รหัสวิชานี้มีอยู่แล้ว',
  });
};

export type SubjectFormValues = z.infer<typeof baseSubjectFormSchema>;

/** ข้อมูลรายวิชาที่ส่งกลับจากฟอร์ม (ยังไม่มี id) */
export type SubjectInput = SubjectFormValues;
