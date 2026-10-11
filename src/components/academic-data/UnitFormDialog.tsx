'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import { Stack } from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import BusinessIcon from '@mui/icons-material/Business';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import type { OrgUnit } from '@/data/academicData';
import { unitFormSchema, type UnitDraft } from '@/components/validate/orgUnitForm';
import { FormDialogShell, RHFSelect, RHFText } from './formKit';

export type { UnitDraft };

export default function UnitFormDialog({
  open,
  mode,
  initial,
  faculties,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: 'add' | 'edit';
  initial: UnitDraft;
  /** คณะที่เลือกเป็นสังกัดได้ (ตอนเพิ่มสาขา) */
  faculties: OrgUnit[];
  onClose: () => void;
  onSubmit: (draft: UnitDraft) => void | Promise<void>;
}) {
  const { control, handleSubmit, setValue, formState } = useForm<UnitDraft>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: initial,
    mode: 'onTouched',
  });
  const { errors, isDirty } = formState;
  const kind = useWatch({ control, name: 'kind' });
  const isDepartment = kind === 'department';

  // คณะไม่มีสังกัด, สาขาต้องเลือกคณะ — เซ็ตค่าตั้งต้นเมื่อสลับประเภท
  const onKindChange = (value: string) =>
    setValue(
      'parentId',
      value === 'department' ? faculties[0]?.id ?? '' : '',
      { shouldDirty: true },
    );

  const submit = handleSubmit((data) => onSubmit({ ...data, name: data.name.trim() }));

  return (
    <FormDialogShell
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={isDepartment ? AccountTreeIcon : BusinessIcon}
      title={`${mode === 'edit' ? 'แก้ไข' : 'เพิ่ม'}${isDepartment ? 'ภาควิชา' : 'คณะ'}`}
      subtitle={
        isDepartment
          ? 'ระบุคณะต้นสังกัดและชื่อภาควิชา'
          : 'สร้างคณะสำหรับใช้เป็นต้นสังกัดของภาควิชา'
      }
      actions={(close) => (
        <>
          <Button variant="solid" color={ACCENT.red} onClick={close} startIcon={CloseRoundedIcon}>
            ยกเลิก
          </Button>
          <Button variant="solid" onClick={submit} startIcon={SaveOutlinedIcon}>
            บันทึก
          </Button>
        </>
      )}
    >
      <Stack spacing={2.25}>
        {mode === 'add' && (
          <RHFSelect
            control={control}
            name="kind"
            label="ประเภทหน่วยงาน"
            options={[
              { value: 'faculty', label: 'คณะ' },
              { value: 'department', label: 'ภาควิชา', disabled: faculties.length === 0 },
            ]}
            onValueChange={onKindChange}
            helperText="เลือกประเภทที่ต้องการเพิ่ม"
          />
        )}

        {mode === 'add' && isDepartment && (
          <RHFSelect
            control={control}
            name="parentId"
            label="สังกัดคณะ"
            required
            options={faculties.map((faculty) => ({
              value: faculty.id,
              label: faculty.name,
            }))}
            helperText="ภาควิชาต้องสังกัดคณะหนึ่งแห่ง"
          />
        )}

        <RHFText
          control={control}
          name="name"
          label={isDepartment ? 'ชื่อภาควิชา' : 'ชื่อคณะ'}
          required
          placeholder={
            isDepartment ? 'เช่น ภาควิชาวิศวกรรมคอมพิวเตอร์' : 'เช่น คณะวิศวกรรมศาสตร์'
          }
          autoFocus
          errorMessage={errors.name?.message}
          helperText="ชื่อที่จะแสดงในโครงสร้างองค์กร"
        />
      </Stack>
    </FormDialogShell>
  );
}
