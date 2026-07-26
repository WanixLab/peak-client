import { z } from 'zod';

// --- ปีการศึกษา --------------------------------------------------------------

/**
 * Validation ของฟอร์มปีการศึกษา — `year` จำเป็นและต้องไม่ซ้ำกับปีที่มีอยู่แล้ว
 * (ยกเว้นค่าเดิมของตัวเอง เพื่อให้แก้ไขในที่เดิมได้)
 */
export const buildYearFormSchema = (existingYears: string[], initial?: string) =>
  z.object({
    year: z
      .string()
      .trim()
      .min(1, 'กรุณากรอกปีการศึกษา')
      .refine(
        (value) => value === initial || !existingYears.includes(value),
        'มีปีการศึกษานี้อยู่แล้ว',
      ),
  });

export type YearFormValues = { year: string };

// --- ภาคเรียน ----------------------------------------------------------------

/** Validation ของฟอร์มภาคเรียน — วันสิ้นสุดต้องไม่ก่อนวันเริ่ม */
export const semesterFormSchema = z
  .object({
    label: z.string().min(1, 'กรุณาเลือกภาคเรียน'),
    start: z.string().min(1, 'เลือกวันเริ่ม'),
    end: z.string().min(1, 'เลือกวันสิ้นสุด'),
  })
  .refine((data) => !data.start || !data.end || data.end >= data.start, {
    path: ['end'],
    message: 'ต้องไม่ก่อนวันเริ่ม',
  });

export type SemesterDraft = z.infer<typeof semesterFormSchema>;
