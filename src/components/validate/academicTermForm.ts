import { z } from 'zod';
import { toBE } from '@/utils/buddhistYear';

// --- ปีการศึกษา --------------------------------------------------------------

/**
 * Validation ของฟอร์มปีการศึกษา — ผู้ใช้กรอกเป็น พ.ศ. (`existingYears`/`initial` ต้องเป็น พ.ศ. ด้วย)
 * แล้วค่อยแปลงเป็น ค.ศ. ตอนบันทึก — `year` จำเป็นและต้องไม่ซ้ำกับปีที่มีอยู่แล้ว
 * (ยกเว้นค่าเดิมของตัวเอง เพื่อให้แก้ไขในที่เดิมได้)
 */
export const buildYearFormSchema = (existingYears: string[], initial?: string) =>
  z.object({
    year: z
      .string()
      .trim()
      .min(1, 'กรุณากรอกปีการศึกษา')
      .refine(
        (value) => /^\d{4}$/.test(value) && Number(value) >= 2443 && Number(value) <= 2843,
        'กรุณากรอกปี พ.ศ. 4 หลัก เช่น 2569',
      )
      .refine(
        (value) => value === initial || !existingYears.includes(value),
        'มีปีการศึกษานี้อยู่แล้ว',
      ),
  });

export type YearFormValues = { year: string };

// --- ภาคเรียน ----------------------------------------------------------------

/** Validation ของฟอร์มภาคเรียน — วันสิ้นสุดต้องหลังวันเริ่ม (ห้ามเป็นวันเดียวกัน) */
export const semesterFormSchema = z
  .object({
    label: z.string().min(1, 'กรุณาเลือกภาคเรียน'),
    start: z.string().min(1, 'เลือกวันเริ่ม'),
    end: z.string().min(1, 'เลือกวันสิ้นสุด'),
  })
  .refine((data) => !data.start || !data.end || data.end > data.start, {
    path: ['end'],
    message: 'วันสิ้นสุดต้องหลังวันเริ่ม',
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

      // ปีของวันเริ่ม/วันสิ้นสุด (ค.ศ. ในค่าวันที่) ต้องตรงกับปีการศึกษา (พ.ศ.) — เช็คเมื่อกรอกปีครบ 4 หลักแล้วเท่านั้น
      if (/^\d{4}$/.test(data.year)) {
        data.semesters.forEach((semester, index) => {
          (['start', 'end'] as const).forEach((field) => {
            const date = semester[field];
            if (date && String(toBE(date.slice(0, 4))) !== data.year) {
              context.addIssue({
                code: 'custom',
                path: ['semesters', index, field],
                message: `ปีต้องตรงกับปีการศึกษา พ.ศ. ${data.year}`,
              });
            }
          });
        });
      }

      // ช่วงวันที่ห้ามทับกัน (นับวันเริ่ม/วันสิ้นสุดรวมด้วย) — เทียบแต่ละแถวกับภาคเรียนที่กรอกไว้ก่อนหน้า
      // แจ้งที่ช่องของแถวหลังเท่านั้น และเช็คได้ทันทีแม้แถวนั้นจะกรอกวันที่ไว้เพียงช่องเดียว
      const message = 'วันที่ของภาคเรียนห้ามทับกัน';
      data.semesters.forEach((current, index) => {
        const previous = data.semesters
          .slice(0, index)
          .filter((term) => term.start && term.end && term.end > term.start);
        const within = (date: string) => !!date && previous.some((term) => date >= term.start && date <= term.end);
        const encloses = !!current.start && !!current.end
          && previous.some((term) => current.start < term.start && current.end > term.end);
        if (within(current.start) || encloses) {
          context.addIssue({ code: 'custom', path: ['semesters', index, 'start'], message });
        }
        if (within(current.end) || encloses) {
          context.addIssue({ code: 'custom', path: ['semesters', index, 'end'], message });
        }
      });
    });

export type AcademicPeriodFormValues = z.infer<ReturnType<typeof buildAcademicPeriodSchema>>;
