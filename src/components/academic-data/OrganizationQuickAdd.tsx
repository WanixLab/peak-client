"use client";

import * as React from 'react';
import { Alert, Box, Card, CircularProgress, Divider, Stack, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import type { DepartmentDto, FacultyDto } from '@/models';
import { useAppDispatch } from '@/redux/hooks';
import { createDepartment, createFaculty } from '@/redux/slices/organizationSlice';
import {
  buildDepartmentFormSchema,
  buildFacultyFormSchema,
  type DepartmentFormValues,
  type FacultyFormValues,
} from '@/components/validate/organizationForm';
import { RHFSelect, RHFText } from './formKit';
import { OrganizationList, useOrganization } from './OrganizationOverview';

const ORGANIZATION_MENU = '/academic-data/organization';

const failure = (reason: unknown) => (typeof reason === 'string' ? reason : 'บันทึกข้อมูลไม่สำเร็จ');

/**
 * เพิ่มคณะ / ภาควิชาจากหน้าปีการศึกษา — แต่ละฟอร์มบันทึกลง DB ทันที
 * (แยกจากปุ่ม "บันทึกทั้งหมด" ของปีการศึกษา) และเช็กซ้ำก่อนส่งทุกครั้ง
 *
 * สิทธิ์อิงเมนูโครงสร้างองค์กร ไม่ใช่หน้าปีการศึกษาที่ฝังอยู่: ไม่มี VIEW องค์กร = ไม่แสดงเลย,
 * มี VIEW อย่างเดียว = เห็นรายการแต่ไม่มีฟอร์มเพิ่ม
 */
export default function OrganizationQuickAdd({ disabled = false }: { disabled?: boolean }) {
  const { canView, canManage } = usePagePermission(ORGANIZATION_MENU);
  // แยก component เพื่อไม่ให้โหลดข้อมูลองค์กรเมื่อไม่มีสิทธิ์ดู
  return canView ? <OrganizationQuickAddCard disabled={disabled} canManage={canManage} /> : null;
}

function OrganizationQuickAddCard({ disabled, canManage }: { disabled: boolean; canManage: boolean }) {
  const { items, faculties, departments, status, error, reload } = useOrganization();

  return (
    <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
      <Box sx={{ mb: 2.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>03 · คณะ / ภาควิชา</Typography>
          {status === 'succeeded' && <Chip size="sm" variant="plain" color={ACCENT.violet} label={`${faculties.length} คณะ · ${departments.length} ภาควิชา`} />}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {canManage ? 'เพิ่มคณะและภาควิชาใหม่ บันทึกลงระบบทันทีเมื่อกดบันทึกของแต่ละส่วน' : 'คณะและภาควิชาในระบบ (ดูอย่างเดียว)'}
        </Typography>
      </Box>
      <Divider sx={{ mb: 2.5 }} />
      {status === 'failed' && <Alert severity="error" sx={{ mb: 2 }} action={<Button size="sm" variant="ghost" onClick={reload}>ลองใหม่</Button>}>{error}</Alert>}
      {(status === 'idle' || status === 'loading') && <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={28} /></Box>}
      {status === 'succeeded' && (
        <Stack spacing={3}>
          {canManage && (
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <FacultyForm faculties={faculties} disabled={disabled} />
              <DepartmentForm faculties={faculties} departments={departments} disabled={disabled} />
            </Stack>
          )}
          <Stack spacing={1.5}>
            <Typography variant="subtitle2">คณะและภาควิชาในระบบ</Typography>
            <OrganizationList items={items} />
          </Stack>
        </Stack>
      )}
    </Card>
  );
}

function FacultyForm({ faculties, disabled }: { faculties: FacultyDto[]; disabled: boolean }) {
  const dispatch = useAppDispatch();
  const { canManage } = usePagePermission(ORGANIZATION_MENU);
  const schema = React.useMemo(() => buildFacultyFormSchema(faculties), [faculties]);
  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FacultyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: '', name: '' },
    mode: 'onTouched',
  });
  const submit = handleSubmit(async (input) => {
    if (!canManage) return;
    if (!(await alert.confirm('ยืนยันการเพิ่มคณะ?', `เพิ่มคณะ “${input.name}” (${input.code}) ใช่หรือไม่`, { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    try {
      await dispatch(createFaculty({ code: input.code, name: input.name })).unwrap();
    } catch (reason) {
      await alert.error('เพิ่มคณะไม่สำเร็จ', failure(reason));
      return;
    }
    reset();
    await alert.success('บันทึกสำเร็จ', `เพิ่มคณะ ${input.name} เรียบร้อยแล้ว`);
  });

  return (
    <Box component="form" onSubmit={submit} sx={{ flex: 1, border: 1, borderColor: 'divider', borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
      <Box component="fieldset" disabled={disabled || isSubmitting} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ mb: 2 }}>เพิ่มคณะ</Typography>
        <Stack spacing={2}>
          <RHFText control={control} name="code" label="รหัสคณะ" required placeholder="เช่น ENG" errorMessage={errors.code?.message} />
          <RHFText control={control} name="name" label="ชื่อคณะ" required placeholder="เช่น คณะวิศวกรรมศาสตร์" errorMessage={errors.name?.message} />
          <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
            <Button type="submit" variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={isSubmitting} disabled={disabled}>บันทึกคณะ</Button>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}

function DepartmentForm({ faculties, departments, disabled }: {
  faculties: FacultyDto[];
  departments: DepartmentDto[];
  disabled: boolean;
}) {
  const dispatch = useAppDispatch();
  const { canManage } = usePagePermission(ORGANIZATION_MENU);
  const schema = React.useMemo(() => buildDepartmentFormSchema(departments), [departments]);
  const { control, handleSubmit, reset, getValues, trigger, formState: { errors, isSubmitting, touchedFields } } = useForm<DepartmentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { faculty_id: '', code: '', name: '' },
    mode: 'onTouched',
  });
  const submit = handleSubmit(async (input) => {
    if (!canManage) return;
    const faculty = faculties.find((item) => item.id === input.faculty_id);
    if (!(await alert.confirm('ยืนยันการเพิ่มภาควิชา?', `เพิ่มภาควิชา “${input.name}” (${input.code}) ใน${faculty?.name ?? 'คณะที่เลือก'} ใช่หรือไม่`, { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    try {
      await dispatch(createDepartment({ faculty_id: input.faculty_id, code: input.code, name: input.name })).unwrap();
    } catch (reason) {
      await alert.error('เพิ่มภาควิชาไม่สำเร็จ', failure(reason));
      return;
    }
    // คงคณะที่เลือกไว้ เพื่อเพิ่มภาควิชาถัดไปในคณะเดิมได้ต่อเนื่อง
    reset({ faculty_id: getValues('faculty_id'), code: '', name: '' });
    await alert.success('บันทึกสำเร็จ', `เพิ่มภาควิชา ${input.name} เรียบร้อยแล้ว`);
  });
  // เปลี่ยนคณะ → เช็กซ้ำรหัส/ชื่อที่กรอกไว้กับคณะใหม่
  const revalidate = () => {
    const fields = (['code', 'name'] as const).filter((field) => touchedFields[field]);
    if (fields.length) void trigger(fields);
  };

  return (
    <Box component="form" onSubmit={submit} sx={{ flex: 1, border: 1, borderColor: 'divider', borderRadius: 2, p: { xs: 2, sm: 2.5 } }}>
      <Box component="fieldset" disabled={disabled || isSubmitting} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ mb: 2 }}>เพิ่มภาควิชา</Typography>
        <Stack spacing={2}>
          <RHFSelect control={control} name="faculty_id" label="คณะต้นสังกัด" required options={faculties.map((item) => ({ value: item.id, label: `${item.code} · ${item.name}` }))} errorMessage={errors.faculty_id?.message} helperText={faculties.length === 0 ? 'ยังไม่มีคณะ กรุณาเพิ่มคณะก่อน' : undefined} onValueChange={revalidate} />
          <RHFText control={control} name="code" label="รหัสภาควิชา" required placeholder="เช่น CPE" errorMessage={errors.code?.message} />
          <RHFText control={control} name="name" label="ชื่อภาควิชา" required placeholder="เช่น ภาควิชาวิศวกรรมคอมพิวเตอร์" errorMessage={errors.name?.message} />
          <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
            <Button type="submit" variant="solid" color={ACCENT.green} startIcon={SaveIcon} loading={isSubmitting} disabled={disabled || faculties.length === 0}>บันทึกภาควิชา</Button>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}
