'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import { Box, FormLabel, Stack, Typography } from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import GroupsIcon from '@mui/icons-material/Groups';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { STUDENTS, type Subject } from '@/data/academicData';
import StudentMembersPicker, {
  type StudentGroupMembership,
} from '@/components/academic-data/StudentMembersPicker';
import {
  groupFormSchema,
  type GroupFormValues,
} from '@/components/validate/groupForm';
import { FormDialogShell, labelSx, RHFText } from './formKit';

export type { GroupFormValues };

/** กล่องเพิ่ม/แก้ไขกลุ่ม — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial` */
export default function GroupFormDialog({
  open,
  subject,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  subject: Subject | null;
  initial?: GroupFormValues;
  onClose: () => void;
  onSubmit: (input: GroupFormValues) => void;
}) {
  const { control, handleSubmit, setValue, formState } = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: initial ?? { name: '', memberships: [] },
    mode: 'onTouched',
  });
  const { errors, isDirty } = formState;
  const memberships = useWatch({ control, name: 'memberships' });

  const setMemberships = (next: StudentGroupMembership[]) =>
    setValue('memberships', next, { shouldDirty: true });

  const submit = handleSubmit((data) =>
    onSubmit({ ...data, name: data.name.trim() }),
  );

  return (
    <FormDialogShell
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={GroupsIcon}
      maxWidth="md"
      title={initial ? 'แก้ไขกลุ่ม' : 'เพิ่มกลุ่ม'}
      subtitle={
        subject ? `วิชา ${subject.code} — ${subject.name}` : 'กำหนดชื่อและสมาชิกของกลุ่ม'
      }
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
        <RHFText
          control={control}
          name="name"
          label="ชื่อกลุ่ม / หัวข้อโปรเจกต์"
          required
          placeholder="เช่น ทีมพัฒนาเว็บแอปพลิเคชัน"
          autoFocus
          errorMessage={errors.name?.message}
          helperText="ชื่อที่จะแสดงบนการ์ดกลุ่ม"
        />
        <Box>
          <FormLabel sx={labelSx}>สมาชิกและบทบาทในกลุ่ม</FormLabel>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mb: 1.25 }}
          >
            Role ควบคุมสิทธิ์ในกลุ่ม ส่วนตำแหน่งเป็นชื่อเรียกอิสระและไม่มีผลต่อสิทธิ์
          </Typography>
          <StudentMembersPicker
            students={STUDENTS}
            memberships={memberships}
            onChange={setMemberships}
          />
        </Box>
      </Stack>
    </FormDialogShell>
  );
}
