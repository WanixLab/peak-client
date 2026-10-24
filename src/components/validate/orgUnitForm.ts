import { z } from 'zod';
import type { OrgUnit } from '@/data/academicData';
import type { DepartmentDto, FacultyDto } from '@/models';

export interface UnitDraft {
  code: string;
  name: string;
  kind: OrgUnit['kind'];
  /** '' = คณะระดับบน */
  parentId: string;
}

// เทียบแบบตรงตัว (แยกตัวพิมพ์เล็ก/ใหญ่) ตัดช่องว่างหัวท้ายเพราะฟอร์ม trim ก่อนส่ง — ตรงกับการเช็กซ้ำฝั่ง backend
const same = (a: string, b: string) => a.trim() === b.trim();

/**
 * Validation ของฟอร์มหน่วยงาน (คณะ/ภาควิชา)
 * - คณะ: รหัสและชื่อต้องไม่ซ้ำกับคณะอื่น
 * - ภาควิชา: รหัสและชื่อต้องไม่ซ้ำกับภาควิชาอื่นในคณะเดียวกัน
 * `currentId` = หน่วยงานที่กำลังแก้ไข (ไม่นับว่าซ้ำกับตัวเอง)
 */
export const buildUnitFormSchema = (faculties: FacultyDto[], departments: DepartmentDto[], currentId?: string) =>
  z.object({
    code: z.string().trim().min(1, 'กรุณากรอกรหัสหน่วยงาน').max(100, 'ไม่เกิน 100 ตัวอักษร'),
    name: z.string().trim().min(1, 'กรุณากรอกชื่อหน่วยงาน').max(500, 'ไม่เกิน 500 ตัวอักษร'),
    kind: z.enum(['faculty', 'department']),
    parentId: z.string(),
  }).superRefine((data, context) => {
    if (data.kind === 'department' && !data.parentId.trim()) {
      context.addIssue({ code: 'custom', path: ['parentId'], message: 'กรุณาเลือกคณะต้นสังกัด' });
      return;
    }
    const others: { code: string; name: string }[] = data.kind === 'faculty'
      ? faculties.filter((item) => item.id !== currentId)
      : departments.filter((item) => item.id !== currentId && item.faculty.id === data.parentId);
    const scope = data.kind === 'faculty' ? 'คณะ' : 'ภาควิชาในคณะนี้';
    if (others.some((item) => same(item.code, data.code))) {
      context.addIssue({ code: 'custom', path: ['code'], message: `มีรหัส${scope}นี้อยู่แล้ว` });
    }
    if (others.some((item) => same(item.name, data.name))) {
      context.addIssue({ code: 'custom', path: ['name'], message: `มีชื่อ${scope}นี้อยู่แล้ว` });
    }
  });
