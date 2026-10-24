import { z } from 'zod';
import type { DepartmentDto, FacultyDto } from '@/models';

// เทียบแบบตรงตัว (แยกตัวพิมพ์เล็ก/ใหญ่) ตัดช่องว่างหัวท้ายเพราะฟอร์ม trim ก่อนส่ง — ตรงกับการเช็กซ้ำฝั่ง backend
const same = (a: string, b: string) => a.trim() === b.trim();

// --- คณะ ---------------------------------------------------------------------

/** Validation ของฟอร์มเพิ่มคณะ — รหัสและชื่อต้องไม่ซ้ำกับคณะที่มีอยู่ */
export const buildFacultyFormSchema = (faculties: FacultyDto[]) =>
  z.object({
    code: z
      .string()
      .trim()
      .min(1, 'กรุณากรอกรหัสคณะ')
      .max(100, 'ไม่เกิน 100 ตัวอักษร')
      .refine((value) => !faculties.some((item) => same(item.code, value)), 'มีรหัสคณะนี้อยู่แล้ว'),
    name: z
      .string()
      .trim()
      .min(1, 'กรุณากรอกชื่อคณะ')
      .max(500, 'ไม่เกิน 500 ตัวอักษร')
      .refine((value) => !faculties.some((item) => same(item.name, value)), 'มีชื่อคณะนี้อยู่แล้ว'),
  });

export type FacultyFormValues = z.infer<ReturnType<typeof buildFacultyFormSchema>>;

// --- ภาควิชา -----------------------------------------------------------------

/** Validation ของฟอร์มเพิ่มภาควิชา — รหัสและชื่อต้องไม่ซ้ำกับภาควิชาในคณะเดียวกัน */
export const buildDepartmentFormSchema = (departments: DepartmentDto[]) =>
  z
    .object({
      faculty_id: z.string().min(1, 'กรุณาเลือกคณะ'),
      code: z.string().trim().min(1, 'กรุณากรอกรหัสภาควิชา').max(100, 'ไม่เกิน 100 ตัวอักษร'),
      name: z.string().trim().min(1, 'กรุณากรอกชื่อภาควิชา').max(500, 'ไม่เกิน 500 ตัวอักษร'),
    })
    .superRefine((data, context) => {
      const siblings = departments.filter((item) => item.faculty.id === data.faculty_id);
      if (siblings.some((item) => same(item.code, data.code))) {
        context.addIssue({ code: 'custom', path: ['code'], message: 'มีรหัสภาควิชานี้ในคณะแล้ว' });
      }
      if (siblings.some((item) => same(item.name, data.name))) {
        context.addIssue({ code: 'custom', path: ['name'], message: 'มีชื่อภาควิชานี้ในคณะแล้ว' });
      }
    });

export type DepartmentFormValues = z.infer<ReturnType<typeof buildDepartmentFormSchema>>;
