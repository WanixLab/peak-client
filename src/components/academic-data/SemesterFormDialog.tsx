'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import { Stack } from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import DateRangeIcon from '@mui/icons-material/DateRangeOutlined';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import {
  semesterFormSchema,
  type SemesterDraft,
} from '@/components/validate/academicTermForm';
import { FormDialogShell, RHFSelect, RHFText } from './formKit';

export type { SemesterDraft };

const EMPTY: SemesterDraft = { label: 'ภาคเรียนที่ 1', start: '', end: '' };

const LABEL_OPTIONS = [
  { value: 'ภาคเรียนที่ 1', label: 'ภาคเรียนที่ 1' },
  { value: 'ภาคเรียนที่ 2', label: 'ภาคเรียนที่ 2' },
  { value: 'ภาคฤดูร้อน', label: 'ภาคฤดูร้อน' },
];

export default function SemesterFormDialog({
  open,
  year,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  year: string;
  initial?: SemesterDraft;
  onClose: () => void;
  onSubmit: (draft: SemesterDraft) => void;
}) {
  const { control, handleSubmit, formState } = useForm<SemesterDraft>({
    resolver: zodResolver(semesterFormSchema),
    defaultValues: initial ?? EMPTY,
    mode: 'onTouched',
  });
  const { errors, isDirty } = formState;

  const submit = handleSubmit((data) => onSubmit(data));

  return (
    <FormDialogShell
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={DateRangeIcon}
      iconColor={ACCENT.green}
      title={initial ? 'แก้ไขภาคเรียน' : 'เพิ่มภาคเรียน'}
      subtitle={`กำหนดช่วงเวลาของปีการศึกษา ${year}`}
      actions={(close) => (
        <>
          <Button variant="solid" color={ACCENT.red} onClick={close} startIcon={CloseRoundedIcon}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} onClick={submit} startIcon={SaveOutlinedIcon}>
            บันทึก
          </Button>
        </>
      )}
    >
      <Stack spacing={2} sx={{ mt: 1 }}>
        <RHFSelect
          control={control}
          name="label"
          label="ภาคเรียน"
          required
          options={LABEL_OPTIONS}
          errorMessage={errors.label?.message}
          helperText="เลือกช่วงภาคเรียน"
        />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <RHFText
            control={control}
            name="start"
            label="วันเริ่ม"
            required
            type="date"
            errorMessage={errors.start?.message}
            helperText="รูปแบบ YYYY-MM-DD"
          />
          <RHFText
            control={control}
            name="end"
            label="วันสิ้นสุด"
            required
            type="date"
            errorMessage={errors.end?.message}
            helperText="รูปแบบ YYYY-MM-DD"
          />
        </Stack>
      </Stack>
    </FormDialogShell>
  );
}
