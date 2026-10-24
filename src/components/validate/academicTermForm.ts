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
        (value) => /^\d{4}$/.test(value) && Number(value) >= 2400 && Number(value) <= 2800,
        'กรุณากรอกปี พ.ศ. 4 หลัก (2400–2800)',
      )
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

/** A year and its semesters are validated and saved as one unit. */
export const buildAcademicPeriodSchema = (existingYears: string[], initial?: string) =>
  buildYearFormSchema(existingYears, initial)
    .extend({
      semesters: z.array(semesterFormSchema.safeExtend({ id: z.string() })),
    })
    .superRefine((data, context) => {
      const labels = new Set<string>();
      data.semesters.forEach((semester, index) => {
        if (labels.has(semester.label)) {
          context.addIssue({
            code: 'custom',
            path: ['semesters', index, 'label'],
            message: 'ภาคเรียนซ้ำในปีการศึกษานี้',
          });
        }
        labels.add(semester.label);
      });
    });

export type AcademicPeriodFormValues = z.infer<ReturnType<typeof buildAcademicPeriodSchema>>;
