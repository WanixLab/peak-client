'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import { alert } from '@/components/alert/AlertProvider';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import {
  buildYearFormSchema,
  type YearFormValues,
} from '@/components/validate/academicTermForm';
import { FormDialogShell, RHFText } from './formKit';

export default function YearFormDialog({
  open,
  initial,
  existingYears,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: string;
  existingYears: string[];
  onClose: () => void | Promise<void>;
  onSubmit: (year: string) => void | Promise<void>;
}) {
  const schema = React.useMemo(
    () => buildYearFormSchema(existingYears, initial),
    [existingYears, initial],
  );
  const { control, handleSubmit, formState } = useForm<YearFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { year: initial ?? '' },
    mode: 'onTouched',
  });
  const { errors, isDirty, isSubmitting } = formState;

  const submit = handleSubmit(async (data) => {
    if (await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกข้อมูลใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' })) await onSubmit(data.year.trim());
  });

  return (
    <FormDialogShell
      sectionTitle="ข้อมูลปีการศึกษา"
      sectionDescription="ปีการศึกษา (พ.ศ.) ที่ภาคเรียนจะสังกัด"
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={SchoolIcon}
      maxWidth="xs"
      title={initial ? 'แก้ไขปีการศึกษา' : 'เพิ่มปีการศึกษา'}
      subtitle={
        initial ? 'ปรับปรุงข้อมูลปีการศึกษา' : 'สร้างปีการศึกษาสำหรับกำหนดภาคเรียน'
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
      <RHFText
        control={control}
        name="year"
        label="ปีการศึกษา (พ.ศ.)"
        required
        placeholder="เช่น 2570"
        autoFocus
        errorMessage={errors.year?.message}
        helperText="ระบุปีการศึกษาตามปฏิทิน พ.ศ."
        sx={{ mt: 1 }}
      />
    </FormDialogShell>
  );
}
