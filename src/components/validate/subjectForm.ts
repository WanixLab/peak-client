import { z } from 'zod';
import type { Subject } from '@/data/academicData';

/** ข้อมูลรายวิชาที่ส่งกลับจากฟอร์ม (ยังไม่มี id) */
export type SubjectInput = Omit<Subject, 'id'>;

/** Validation ของฟอร์มรายวิชา — ใช้ร่วมกันทั้ง "บันทึก" และ "บันทึกฉบับร่าง" */
export const subjectFormSchema = z.object({
  code: z.string().trim().min(1, 'กรุณากรอกรหัสวิชา'),
  name: z.string().trim().min(1, 'กรุณากรอกชื่อวิชา'),
  description: z.string(),
  departmentId: z.string(),
  status: z.enum(['published', 'draft']),
  evaluationMode: z.enum(['individual', 'group', 'both']),
});

export type SubjectFormValues = z.infer<typeof subjectFormSchema>;
