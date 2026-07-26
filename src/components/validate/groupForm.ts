import { z } from 'zod';

const membershipSchema = z.object({
  studentId: z.string(),
  roleId: z.enum(['ADVISOR', 'LEADER', 'MEMBER']),
  position: z.string(),
});

/** Validation ของฟอร์มกลุ่ม/ทีม */
export const groupFormSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อกลุ่ม'),
  memberships: z.array(membershipSchema),
});

export type GroupFormValues = z.infer<typeof groupFormSchema>;
