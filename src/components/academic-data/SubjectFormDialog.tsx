'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import { Stack } from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import {
  EVAL_MODE_META,
  type EvaluationMode,
} from '@/data/academicData';
import {
  buildSubjectFormSchema,
  type SubjectFormValues,
  type SubjectInput,
} from '@/components/validate/subjectForm';
import { FormDialogShell, RHFSelect, RHFText } from './formKit';

export type { SubjectInput };

const emptyValues = (): SubjectFormValues => ({
  code: '',
  name: '',
  description: '',
  departmentId: '',
  status: 'published',
  evaluationMode: 'individual',
});

const EVAL_MODE_OPTIONS = (Object.keys(EVAL_MODE_META) as EvaluationMode[]).map((mode) => ({
  value: mode,
  label: EVAL_MODE_META[mode].label,
}));

/** กล่องเพิ่ม/แก้ไขวิชา — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial` */
export default function SubjectFormDialog({
  open,
  initial,
  departments,
  existingCodes,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: SubjectInput;
  /** สาขาที่เลือกได้ (จาก GET /departments) */
  departments: { value: string; label: string }[];
  /** รหัสวิชาที่มีอยู่แล้วทั้งหมด — ใช้เช็กรหัสซ้ำ */
  existingCodes?: string[];
  onClose: () => void | Promise<void>;
  onSubmit: (input: SubjectInput) => void | Promise<void>;
}) {
  const schema = React.useMemo(
    () => buildSubjectFormSchema(existingCodes, initial?.code),
    [existingCodes, initial?.code],
  );
  const { control, handleSubmit, trigger, formState } = useForm<SubjectFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial ? { ...emptyValues(), ...initial } : emptyValues(),
    mode: 'onTouched',
  });
  const { errors, isDirty, isSubmitting } = formState;
  const evaluationMode = useWatch({ control, name: 'evaluationMode' });
  // รหัสวิชาห้ามซ้ำกับวิชาที่มีอยู่ (ทั้งเผยแพร่และฉบับร่าง ยกเว้นที่ลบแล้ว) — validate ทันทีระหว่างพิมพ์ ไม่ต้องรอออกจากช่อง
  const code = useWatch({ control, name: 'code' });
  const previousCode = React.useRef(code);
  React.useEffect(() => {
    // เช็คเฉพาะตอนค่าเปลี่ยน — ตอนเปิดฟอร์มจึงไม่ขึ้น "กรุณากรอกรหัสวิชา" ก่อนผู้ใช้เริ่มพิมพ์
    if (previousCode.current === code) return;
    previousCode.current = code;
    void trigger('code');
  }, [code, trigger]);

  const normalize = (data: SubjectFormValues): SubjectInput => ({
    ...data,
    code: data.code.trim().toUpperCase(),
    name: data.name.trim(),
  });

  const submit = handleSubmit(async (data) => {
    if (await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกข้อมูลใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' })) await onSubmit({ ...normalize(data), status: 'published' });
  });

  // Save draft still runs zod validation, then forces status = "draft".
  const saveDraft = handleSubmit(async (data) => {
    const input = { ...normalize(data), status: 'draft' as const };
    const confirmed = await alert.confirm(
      'ยืนยันการบันทึกฉบับร่าง?',
      `เก็บ “${input.name}” เป็นฉบับร่างใช่หรือไม่`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    );
    if (confirmed) await onSubmit(input);
  });

  return (
    <FormDialogShell
      sectionTitle="ข้อมูลรายวิชา"
      sectionDescription="รหัส ชื่อวิชา ภาควิชา และรูปแบบการประเมิน"
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={MenuBookIcon}
      testId="course-form"
      title={initial ? 'แก้ไขวิชา' : 'เพิ่มวิชา'}
      subtitle={
        initial ? 'ปรับปรุงรายละเอียดและการตั้งค่ารายวิชา' : 'กรอกรายละเอียดเพื่อสร้างรายวิชาใหม่'
      }
      actions={(close) => (
        <>
          <Button variant="solid" color={ACCENT.red} disabled={isSubmitting} onClick={close} startIcon={CloseRoundedIcon} data-testid="course-form-cancel-button">
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.slate} disabled={isSubmitting} onClick={saveDraft} startIcon={SaveOutlinedIcon} data-testid="course-form-save-draft-button">
            บันทึกฉบับร่าง
          </Button>
          <Button variant="solid" color={ACCENT.green} loading={isSubmitting} onClick={submit} startIcon={SaveOutlinedIcon} data-testid="course-form-save-button">
            บันทึก
          </Button>
        </>
      )}
    >
      <Stack spacing={2} sx={{ mt: 1 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <RHFText
            control={control}
            name="code"
            label="รหัสวิชา"
            required
            placeholder="เช่น CS101"
            autoFocus
            errorMessage={errors.code?.message}
            helperText="เช่น CS101"
            sx={{ maxWidth: { sm: 160 } }}
          />
          <RHFSelect
            control={control}
            name="evaluationMode"
            label="ประเภทการประเมิน"
            options={EVAL_MODE_OPTIONS}
            helperText={EVAL_MODE_META[evaluationMode].description}
            sx={{ minWidth: { sm: 190 } }}
          />
        </Stack>
        <RHFText
          control={control}
          name="name"
          label="ชื่อวิชา"
          required
          placeholder="เช่น การเขียนโปรแกรมคอมพิวเตอร์"
          errorMessage={errors.name?.message}
          helperText="ชื่อเต็มของรายวิชา"
        />
        <RHFText
          control={control}
          name="description"
          label="รายละเอียด"
          optional
          multiline
          minRows={2}
          placeholder="เช่น พื้นฐานการออกแบบและพัฒนาโปรแกรมคอมพิวเตอร์"
          helperText="คำอธิบายรายวิชา (ถ้ามี)"
        />
        <RHFSelect
          control={control}
          name="departmentId"
          label="สาขา"
          required
          options={departments}
          errorMessage={errors.departmentId?.message}
          helperText="เลือกสาขาที่รับผิดชอบรายวิชานี้"
        />
      </Stack>
    </FormDialogShell>
  );
}
