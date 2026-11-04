'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';


import * as React from 'react';
import { Box, Card, CardContent, FormLabel, Stack, Typography } from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import type { Student } from '@/data/academicData';
import StudentMembersPicker, {
  type StudentGroupMembership,
} from '@/components/academic-data/StudentMembersPicker';
import {
  groupFormSchema,
  type GroupFormValues,
} from '@/components/validate/groupForm';
import { labelSx, RHFText } from './formKit';

export type { GroupFormValues };

/** Shared page form for creating and editing a team. */
export default function GroupForm({
  subject,
  students,
  ineligibleIds,
  emptyStudentsText,
  initial,
  onClose,
  onSubmit,
  courseField,
}: {
  subject: { code: string; name: string } | null;
  /** ช่องเลือกรายวิชา (หน้าเพิ่มกลุ่ม) — แสดงแทนชื่อรายวิชา */
  courseField?: React.ReactNode;
  /** นักศึกษาที่เลือกเป็นสมาชิกได้ (รวมสมาชิกเดิมที่อยู่ใน ineligibleIds) */
  students: Student[];
  /** สมาชิกเดิมที่ไม่อยู่ในสาขาของรายวิชาแล้ว */
  ineligibleIds?: ReadonlySet<string>;
  emptyStudentsText?: string;
  initial?: GroupFormValues;
  onClose: () => void;
  onSubmit: (input: GroupFormValues) => void;
}) {
  const { control, handleSubmit, setValue, formState } = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: initial ?? { name: '', memberships: [] },
    mode: 'onTouched',
  });
  const { errors } = formState;
  const memberships = useWatch({ control, name: 'memberships' });

  const setMemberships = (next: StudentGroupMembership[]) =>
    setValue('memberships', next, { shouldDirty: true });

  const submit = handleSubmit((data) =>
    onSubmit({ ...data, name: data.name.trim() }),
  );

  return (
    <Box component="form" id="group-editor-form" onSubmit={submit}>
      <Card sx={softCard}>
      <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>ข้อมูลกลุ่ม</Typography>
      {courseField ?? <Typography color="text.secondary" sx={{ mb: 3 }}>{subject?.code} — {subject?.name}</Typography>}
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
            เลือกนักศึกษา กำหนดบทบาท และระบุตำแหน่งหน้าที่ของแต่ละคน
          </Typography>
          <StudentMembersPicker
            students={students}
            memberships={memberships}
            onChange={setMemberships}
            ineligibleIds={ineligibleIds}
            emptyText={emptyStudentsText}
          />
          {errors.memberships?.message && (
            <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
              {errors.memberships.message}
            </Typography>
          )}
        </Box>
      </Stack>
      </CardContent>
      </Card>
      <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'flex-end', mt: 3 }}>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} startIcon={CloseRoundedIcon}>ยกเลิก</Button>
        <Button type="submit" color={ACCENT.green} startIcon={SaveOutlinedIcon}>บันทึกกลุ่ม</Button>
      </Stack>
    </Box>
  );
}
