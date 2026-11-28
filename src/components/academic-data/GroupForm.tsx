'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';


import * as React from 'react';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import SectionHeader from '@/components/common/SectionHeader';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import type { MemberCandidate, StudentGroupMembership } from '@/components/academic-data/StudentMembersPicker';
import GroupMembersEditor from '@/components/academic-data/GroupMembersEditor';
import type { SystemUserDto } from '@/models';
import {
  groupFormSchema,
  type GroupFormValues,
} from '@/components/validate/groupForm';
import { RHFText } from './formKit';
import FormActionBar from '@/components/common/FormActionBar';

export type { GroupFormValues };

/** Shared page form for creating and editing a team. */
export default function GroupForm({
  subject,
  users,
  students,
  initial,
  onClose,
  onSubmit,
  courseField,
}: {
  subject: { code: string; name: string } | null;
  /** ช่องเลือกรายวิชา (หน้าเพิ่มกลุ่ม) — แสดงแทนชื่อรายวิชา */
  courseField?: React.ReactNode;
  /** ผู้ใช้ที่ใช้งานอยู่ทั้งหมด (ตัวเลือกสมาชิก) */
  users: SystemUserDto[];
  /** ชื่อ/รหัสของทุกคนที่อาจเป็นสมาชิก รวมสมาชิกเดิมที่บัญชีถูกปิด */
  students: MemberCandidate[];
  initial?: GroupFormValues;
  onClose: () => void;
  onSubmit: (input: GroupFormValues) => void;
}) {
  const { control, handleSubmit, setValue, getValues, formState } = useForm<GroupFormValues>({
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
      <SectionHeader icon={GroupsOutlinedIcon} title="ข้อมูลกลุ่ม" description="รายวิชาและชื่อของกลุ่ม" />
      <Box sx={{ mt: 2.5 }}>
        {courseField ?? <Typography color="text.secondary" sx={{ mb: 2 }} data-testid="group-form-course-name">{subject?.code} {subject?.name}</Typography>}
      </Box>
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
      </Stack>
      </CardContent>
      </Card>
      <Card sx={[softCard, { mt: 3 }]}>
      <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
      <Stack spacing={2}>
        <Box>
          <Box sx={{ mb: 2.5 }}>
            <SectionHeader
              icon={PeopleAltOutlinedIcon}
              title="สมาชิกและบทบาทในกลุ่ม"
              description="เลือกผู้ใช้เข้ากลุ่ม แล้วกำหนดบทบาทและตำแหน่ง 1 คนอยู่ได้หลายกลุ่ม"
            />
          </Box>
          <GroupMembersEditor
            users={users}
            people={students}
            memberships={memberships}
            getMemberships={() => getValues('memberships')}
            onChange={setMemberships}
          />
          {errors.memberships?.message && (
            <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }} data-testid="group-form-memberships-helper">
              {errors.memberships.message}
            </Typography>
          )}
        </Box>
      </Stack>
      </CardContent>
      </Card>
      <Box sx={{ mt: 3 }}>
      <FormActionBar>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} startIcon={CloseRoundedIcon} data-testid="group-form-cancel-button">ยกเลิก</Button>
        <Button type="submit" color={ACCENT.green} startIcon={SaveOutlinedIcon} data-testid="group-form-save-button">บันทึกกลุ่ม</Button>
      </FormActionBar>
      </Box>
    </Box>
  );
}
