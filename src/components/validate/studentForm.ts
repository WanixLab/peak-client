import { z } from 'zod';
import type { Student } from '@/data/academicData';

/** ข้อมูลนักศึกษาที่ส่งกลับจากฟอร์ม (ยังไม่มี id) */
export type StudentInput = Omit<Student, 'id'>;

/** Validation ของฟอร์มนักศึกษา */
export const studentFormSchema = z.object({
  code: z.string().trim().min(1, 'กรุณากรอกรหัสนักศึกษา'),
  name: z.string().trim().min(1, 'กรุณากรอกชื่อ-นามสกุล'),
  departmentId: z.string(),
  enrollYear: z.string(),
});

export type StudentFormValues = z.infer<typeof studentFormSchema>;
