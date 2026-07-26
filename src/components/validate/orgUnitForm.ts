import { z } from 'zod';
import type { OrgUnit } from '@/data/academicData';

export interface UnitDraft {
  name: string;
  kind: OrgUnit['kind'];
  /** '' = คณะระดับบน */
  parentId: string;
}

/** Validation ของฟอร์มหน่วยงาน (คณะ/ภาควิชา) */
export const unitFormSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อหน่วยงาน'),
  kind: z.enum(['faculty', 'department']),
  parentId: z.string(),
});
