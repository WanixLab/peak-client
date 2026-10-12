'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import { alert } from '@/components/alert/AlertProvider';
import { Stack } from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import PeopleIcon from '@mui/icons-material/People';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { DEPARTMENTS } from '@/data/academicData';
import {
  studentFormSchema,
  type StudentFormValues,
  type StudentInput,
} from '@/components/validate/studentForm';
import { FormDialogShell, RHFSelect, RHFText } from './formKit';

export type { StudentInput };

const DEPARTMENT_OPTIONS = DEPARTMENTS.map((department) => ({
  value: department.id,
  label: department.name,
}));

/** กล่องเพิ่ม/แก้ไขนักศึกษา — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial` */
export default function StudentFormDialog({
  open,
  initial,
  enrollYears,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: StudentInput;
  /** ปีที่เข้าศึกษาให้เลือก (พ.ศ.) */
  enrollYears: string[];
  onClose: () => void | Promise<void>;
  onSubmit: (input: StudentInput) => void | Promise<void>;
}) {
  const defaults: StudentFormValues = initial ?? {
    code: '',
    name: '',
    departmentId: DEPARTMENTS[0].id,
    enrollYear: enrollYears[0] ?? '2569',
  };
  const { control, handleSubmit, formState } = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema),
    defaultValues: defaults,
    mode: 'onTouched',
  });
  const { errors, isDirty, isSubmitting } = formState;

  const submit = handleSubmit(async (data) => {
    if (await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกข้อมูลใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' })) await onSubmit({ ...data, code: data.code.trim(), name: data.name.trim() });
  });

  return (
    <FormDialogShell
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={PeopleIcon}
      title={initial ? 'แก้ไขนักศึกษา' : 'เพิ่มนักศึกษา'}
      subtitle={
        initial
          ? 'ปรับปรุงข้อมูลประจำตัวและสาขาของนักศึกษา'
          : 'กรอกข้อมูลเพื่อเพิ่มนักศึกษาเข้าสู่ระบบ'
      }
      actions={(close) => (
        <>
          <Button variant="solid" color={ACCENT.red} disabled={isSubmitting} onClick={close} startIcon={CloseRoundedIcon}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} loading={isSubmitting} onClick={submit} startIcon={SaveOutlinedIcon}>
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
            label="รหัสนักศึกษา"
            required
            placeholder="เช่น 67010001"
            autoFocus
            errorMessage={errors.code?.message}
            helperText="รหัสประจำตัวนักศึกษา"
          />
          <RHFSelect
            control={control}
            name="enrollYear"
            label="ปีที่เข้าศึกษา"
            options={enrollYears.map((year) => ({ value: year, label: year }))}
            helperText="ปีการศึกษา พ.ศ."
            sx={{ maxWidth: { sm: 160 } }}
          />
        </Stack>
        <RHFText
          control={control}
          name="name"
          label="ชื่อ-นามสกุล"
          required
          placeholder="เช่น สมชาย ใจดี"
          errorMessage={errors.name?.message}
          helperText="ชื่อสำหรับแสดงในระบบ"
        />
        <RHFSelect
          control={control}
          name="departmentId"
          label="สาขา"
          options={DEPARTMENT_OPTIONS}
          helperText="เลือกสาขาที่นักศึกษาสังกัด"
        />
      </Stack>
    </FormDialogShell>
  );
}
