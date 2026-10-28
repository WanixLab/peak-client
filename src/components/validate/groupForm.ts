import { z } from 'zod';

const membershipSchema = z.object({
  studentId: z.string(),
  roleId: z.enum(['ADVISOR', 'LEADER', 'MEMBER']),
  position: z.string(),
});

/** Validation ของฟอร์มกลุ่ม/ทีม */
export const groupFormSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อกลุ่ม'),
  // กลุ่มผูกกับรายวิชาผ่านสมาชิก จึงต้องมีอย่างน้อย 1 คน
  memberships: z.array(membershipSchema).min(1, 'กรุณาเลือกสมาชิกอย่างน้อย 1 คน'),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;
