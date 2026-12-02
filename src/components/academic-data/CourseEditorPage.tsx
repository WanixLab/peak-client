"use client";
import PageSkeleton from '@/components/common/PageSkeleton';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { ACTIVE_STATUS_CODE, DRAFT_STATUS_CODE, toCourseAssessmentType, type CourseDto, type DepartmentDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as courseService from '@/services/courseService';
import { listDepartments } from '@/services/organizationService';
import { useAppDispatch } from '@/redux/hooks';
import { createCourse, updateCourse } from '@/redux/slices/courseSlice';
import SubjectFormDialog, { type SubjectInput } from './SubjectFormDialog';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import LoadErrorState from '@/components/common/LoadErrorState';

const LIST_PATH = '/academic-data/courses';

/** แปลงรายวิชาจาก API เป็นค่าเริ่มต้นของฟอร์ม */
const toFormValues = (course: CourseDto): SubjectInput => ({
  // รหัสเก่าอาจมีอักขระที่ใช้ไม่ได้ติดมา (เช่น "์" จากการลืมเปลี่ยนภาษา) — ตัดออกให้ กดบันทึกแล้ว DB จะถูกแก้ตามด้วย
  code: course.course_code.replace(/[^A-Za-z0-9-]/g, ''),
  name: course.name,
  description: course.description ?? '',
  departmentId: course.department.id,
  status: course.status.code === DRAFT_STATUS_CODE ? 'draft' : 'published',
  evaluationMode: toCourseAssessmentType(course.assessment_type) ?? 'individual',
});

/** ข้อความซ้ำจาก backend (409) → ภาษาไทย; ข้อความอื่นแสดงตามเดิม */
const toThaiSaveError = (message: string) => {
  if (/Course code already exists/i.test(message)) return 'รหัสวิชานี้มีอยู่แล้ว (นับทั้งฉบับร่างและเผยแพร่)';
  if (/Course name already exists/i.test(message)) return 'ชื่อวิชานี้มีอยู่แล้วในสาขาเดียวกัน';
  return message;
};

/** หน้าเพิ่ม/แก้ไขรายวิชา — โหลดสาขา (และรายวิชาเดิมตอนแก้ไข) จาก API ก่อนเปิดฟอร์ม */
export default function CourseEditorPage({ mode }: { mode: 'add' | 'edit' }) {
  const { id } = useParams<{ id?: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();
  // route add/edit ถูกกันจากส่วนกลางแล้ว — เช็กซ้ำใน handler ก่อนยิง mutation อีกชั้น
  const { canManage, scope } = usePagePermission();
  const [allDepartments, setDepartments] = React.useState<DepartmentDto[]>([]);
  const departments = React.useMemo(
    () => scope.filterByDepartment(allDepartments, (department) => department.id),
    [allDepartments, scope],
  );
  const [course, setCourse] = React.useState<CourseDto>();
  useBreadcrumbLabel(id, course ? `${course.course_code} ${course.name}` : undefined);
  const [existingCodes, setExistingCodes] = React.useState<string[]>([]);
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    // โหลดรายวิชาทั้งหมดใหม่ทุกครั้งที่เปิด เพื่อให้เช็กรหัสวิชาซ้ำกับข้อมูลล่าสุด
    void Promise.all([
      listDepartments(),
      courseService.list(),
      mode === 'edit' && id ? courseService.get(decodeURIComponent(id)) : Promise.resolve(undefined),
    ])
      .then(([departmentRows, courseRows, courseRow]) => {
        // เฉพาะสาขาในขอบเขตกลุ่มสิทธิ์
        setDepartments(departmentRows);
        setExistingCodes(courseRows.map((row) => row.course_code));
        setCourse(courseRow);
      })
      .catch((err: unknown) => setLoadError(err instanceof ApiError || err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ'))
      .finally(() => setLoaded(true));
  }, [mode, id]);

  const back = () => router.push(LIST_PATH);

  if (!loaded) return <PageSkeleton variant="form" />;
  if (loadError) {
    return <Stack spacing={2}>
      <LoadErrorState message={loadError} testId="course-form-load-error" />
      <Button onClick={back} data-testid="course-form-back-button">กลับหน้ารายการ</Button>
    </Stack>;
  }

  const departmentOptions = departments.map((department) => ({
    value: department.id,
    label: `${department.name} (${department.faculty.name})`,
  }));
  // สาขาเดิมของรายวิชาอาจถูกปิดใช้งานไปแล้ว — คงไว้ให้เลือกได้ในแถวของตัวเอง
  if (course && !departments.some((department) => department.id === course.department.id)) {
    departmentOptions.push({ value: course.department.id, label: course.department.name });
  }

  const save = async (input: SubjectInput) => {
    if (!canManage) return;
    const payload = {
      department_id: input.departmentId,
      course_code: input.code,
      name: input.name,
      description: input.description.trim(),
      assessment_type: input.evaluationMode,
      status_code: input.status === 'draft' ? DRAFT_STATUS_CODE : ACTIVE_STATUS_CODE,
    };
    try {
      if (course) await pageLoading.run(() => dispatch(updateCourse({ id: course.id, input: payload })).unwrap(), PAGE_LOADING.save);
      else await pageLoading.run(() => dispatch(createCourse(payload)).unwrap(), PAGE_LOADING.create);
    } catch (message) {
      await alert.error('บันทึกไม่สำเร็จ', toThaiSaveError(String(message)));
      return;
    }
    await alert.success('บันทึกสำเร็จ', `บันทึกรายวิชา “${payload.course_code}” เรียบร้อยแล้ว`);
    back();
  };

  return (
    <SubjectFormDialog
      key={course?.id ?? 'add'}
      open
      initial={course ? toFormValues(course) : undefined}
      departments={departmentOptions}
      existingCodes={existingCodes}
      onClose={back}
      onSubmit={save}
    />
  );
}
