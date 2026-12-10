"use client";
import PageSkeleton from '@/components/common/PageSkeleton';

import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Stack } from '@mui/material';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  createDepartment,
  createFaculty,
  fetchFacultiesWithDepartments,
  selectDepartments,
  selectFaculties,
  selectOrganizationError,
  selectOrganizationStatus,
  updateDepartment,
  updateFaculty,
} from '@/redux/slices/organizationSlice';
import UnitEditorForm, { type UnitDraft } from './UnitEditorForm';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import LoadErrorState from '@/components/common/LoadErrorState';

/** เพิ่ม/แก้ไขคณะหรือภาควิชา — บันทึกลง `/faculties` และ `/departments` */
export default function OrganizationEditorPage({ mode }: { mode: 'add' | 'edit' }) {
  const { id } = useParams<{ id?: string }>();
  const router = useRouter();
  const presetFacultyId = useSearchParams().get('facultyId') ?? '';
  const dispatch = useAppDispatch();
  // route add/edit ถูกกันจากส่วนกลางแล้ว — เช็กซ้ำใน handler ก่อนยิง mutation อีกชั้น
  const { canManage, scope } = usePagePermission();
  const faculties = useAppSelector(selectFaculties);
  const departments = useAppSelector(selectDepartments);
  const status = useAppSelector(selectOrganizationStatus);
  const error = useAppSelector(selectOrganizationError);
  useBreadcrumbLabel(
    id,
    faculties.find((item) => item.id === id)?.name ?? departments.find((item) => item.id === id)?.name,
  );
  React.useEffect(() => {
    void dispatch(fetchFacultiesWithDepartments());
  }, [dispatch]);

  const back = () => router.push('/academic-data/organization');
  if (status === 'failed') {
    return <Stack spacing={2}>
      <LoadErrorState message={error} onRetry={() => void dispatch(fetchFacultiesWithDepartments())} />
      <Button onClick={back} data-testid="organization-form-back-button">กลับหน้ารายการ</Button>
    </Stack>;
  }
  if (status !== 'succeeded') return <PageSkeleton variant="form" />;

  const faculty = faculties.find((item) => item.id === id);
  const department = departments.find((item) => item.id === id);
  if (mode === 'edit' && !faculty && !department) {
    return <Stack spacing={2}>
      <Alert severity="warning" data-testid="organization-form-not-found-message">ไม่พบหน่วยงานที่ต้องการ</Alert>
      <Button onClick={back} data-testid="organization-form-back-button">กลับหน้ารายการ</Button>
    </Stack>;
  }
  const initial: UnitDraft = faculty
    ? { code: faculty.code, name: faculty.name, kind: 'faculty', parentId: '' }
    : department
      ? { code: department.code, name: department.name, kind: 'department', parentId: department.faculty.id }
      : faculties.some((item) => item.id === presetFacultyId)
        ? { code: '', name: '', kind: 'department', parentId: presetFacultyId }
        : { code: '', name: '', kind: 'faculty', parentId: '' };

  // คณะและการสร้างใหม่ต้องเห็นทุกสาขา — สาขาแก้ได้เฉพาะที่อยู่ในขอบเขตกลุ่มสิทธิ์
  const canSave = canManage && (department ? scope.hasDepartment(department.id) : scope.all);
  const save = async (input: UnitDraft) => {
    if (!canSave) {
      await alert.error('ไม่มีสิทธิ์', 'หน่วยงานนี้อยู่นอกขอบเขตสิทธิ์ของคุณ');
      return;
    }
    const body = { code: input.code, name: input.name };
    try {
      const payload = { ...body, faculty_id: input.parentId };
      if (faculty) await pageLoading.run(() => dispatch(updateFaculty({ id: faculty.id, input: body })).unwrap(), PAGE_LOADING.save);
      else if (department) await pageLoading.run(() => dispatch(updateDepartment({ id: department.id, input: payload })).unwrap(), PAGE_LOADING.save);
      else if (input.kind === 'faculty') await pageLoading.run(() => dispatch(createFaculty(body)).unwrap(), PAGE_LOADING.create);
      else await pageLoading.run(() => dispatch(createDepartment(payload)).unwrap(), PAGE_LOADING.create);
    } catch (reason) {
      await alert.error('บันทึกไม่สำเร็จ', typeof reason === 'string' ? reason : 'บันทึกข้อมูลไม่สำเร็จ');
      return;
    }
    await alert.success('บันทึกสำเร็จ', `บันทึก “${input.name}” เรียบร้อยแล้ว`);
    back();
  };

  return <UnitEditorForm key={id ?? 'add'} mode={mode} initial={initial} currentId={faculty?.id ?? department?.id}
    faculties={faculties} departments={departments} onClose={back} onSubmit={save}
    onAddDepartment={faculty && canManage && scope.all ? () => router.push(`/academic-data/organization/add?facultyId=${encodeURIComponent(faculty.id)}`) : undefined} />;
}
