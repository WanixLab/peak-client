"use client";
import PageSkeleton from '@/components/common/PageSkeleton';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import type { DepartmentDto, StudentDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as studentService from '@/services/studentService';
import { listDepartments } from '@/services/organizationService';
import { useAppDispatch } from '@/redux/hooks';
import { createStudent, createStudentWithAccount, updateStudent } from '@/redux/slices/studentSlice';
import { toCeYear } from '@/components/validate/studentForm';
import StudentFormDialog, { type StudentInput } from './StudentFormDialog';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import LoadErrorState from '@/components/common/LoadErrorState';

const LIST_PATH = '/academic-data/students';
/** ย้อนหลังกี่ปีในตัวเลือกปีที่เข้าศึกษา */
const ENROLL_YEAR_SPAN = 10;

/** แปลงนักศึกษาจาก API เป็นค่าเริ่มต้นของฟอร์ม */
const toFormValues = (student: StudentDto): StudentInput => ({
  accountMode: 'existing',
  userId: student.user.id,
  username: '',
  email: '',
  password: '',
  code: student.student_code,
  name: student.name,
  departmentId: student.department.id,
  // ข้อมูลเก่าอาจบันทึกปีเป็น พ.ศ. — แปลงเป็น ค.ศ. ให้ (backend รับเฉพาะ ค.ศ.) กดบันทึกแล้ว DB จะถูกแก้ตามด้วย
  enrollYear: String(toCeYear(student.admission_year)),
});

/** ข้อความซ้ำจาก backend (409) → ภาษาไทย; ข้อความอื่นแสดงตามเดิม */
const toThaiSaveError = (message: string) => {
  if (/Student code already exists/i.test(message)) return 'รหัสนักศึกษานี้มีอยู่แล้ว';
  if (/already linked to a student/i.test(message)) return 'บัญชีผู้ใช้นี้ผูกกับนักศึกษาคนอื่นแล้ว';
  if (/not a student account/i.test(message)) return 'บัญชีที่เลือกไม่ใช่บัญชีประเภทนักศึกษา';
  if (/Username already exists/i.test(message)) return 'ชื่อผู้ใช้นี้มีอยู่แล้ว';
  if (/Email already exists/i.test(message)) return 'อีเมลนี้มีอยู่แล้ว';
  if (/Student user type not found/i.test(message)) return 'ยังไม่มีประเภทผู้ใช้ "นักศึกษา" (STUDENT) ในระบบ';
  if (/Unknown or inactive status code/i.test(message)) return 'สถานะบัญชีที่เลือกไม่มีอยู่หรือถูกปิดใช้งาน';
  return message;
};

/**
 * หน้าเพิ่ม/แก้ไขนักศึกษา — โหลดสาขา (และนักศึกษาเดิมตอนแก้ไข) จาก API ก่อนเปิดฟอร์ม
 * บัญชีที่เลือกได้โหลดตอนค้นหาใน StudentUserPicker
 */
export default function StudentEditorPage({ mode }: { mode: 'add' | 'edit' }) {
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
  const [student, setStudent] = React.useState<StudentDto>();
  useBreadcrumbLabel(id, student?.name);
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    const studentId = mode === 'edit' && id ? decodeURIComponent(id) : undefined;
    void Promise.all([
      listDepartments(),
      studentId ? studentService.get(studentId) : Promise.resolve(undefined),
    ])
      .then(([departmentRows, studentRow]) => {
        // เฉพาะสาขาในขอบเขตกลุ่มสิทธิ์
        setDepartments(departmentRows);
        setStudent(studentRow);
      })
      .catch((err: unknown) => setLoadError(err instanceof ApiError || err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ'))
      .finally(() => setLoaded(true));
  }, [mode, id]);

  const back = () => router.push(LIST_PATH);

  if (!loaded) return <PageSkeleton variant="form" />;
  if (loadError) {
    return <Stack spacing={2}>
      <LoadErrorState message={loadError} />
      <Button onClick={back} data-testid="student-form-back-button">กลับหน้ารายการ</Button>
    </Stack>;
  }

  const departmentOptions = departments.map((department) => ({
    value: department.id,
    label: `${department.name} (${department.faculty.name})`,
  }));
  // สาขาเดิมของนักศึกษาอาจถูกปิดใช้งานไปแล้ว — คงไว้ให้เลือกได้ในแถวของตัวเอง
  if (student && !departments.some((department) => department.id === student.department.id)) {
    departmentOptions.push({ value: student.department.id, label: student.department.name });
  }
  const currentYear = new Date().getFullYear();
  const enrollYears = Array.from(new Set([
    ...Array.from({ length: ENROLL_YEAR_SPAN + 1 }, (_, index) => String(currentYear - index)),
    ...(student ? [String(toCeYear(student.admission_year))] : []),
  ])).sort().reverse();

  const save = async (input: StudentInput) => {
    if (!canManage) return;
    // บัญชีผู้ใช้เลือกได้ตอนเพิ่มเท่านั้น — ตอนแก้ไขไม่ส่ง user_id เพื่อคงบัญชีเดิม
    const payload = {
      department_id: input.departmentId,
      student_code: input.code,
      name: input.name,
      admission_year: Number(input.enrollYear),
    };
    try {
      if (student) await pageLoading.run(() => dispatch(updateStudent({ id: student.id, input: payload })).unwrap(), PAGE_LOADING.save);
      else if (input.accountMode === 'new') {
        // ชื่อบัญชี/ประเภท/สถานะ/รูปโปรไฟล์ไม่ส่ง — backend ใช้ค่าเริ่มต้น (ชื่อนักศึกษา, STUDENT, ACTIVE, ไม่มีรูป)
        // และบังคับเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบเสมอ
        await pageLoading.run(() => dispatch(createStudentWithAccount({
          ...payload,
          username: input.username,
          email: input.email,
          password: input.password,
        })).unwrap(), PAGE_LOADING.create);
      } else await pageLoading.run(() => dispatch(createStudent({ ...payload, user_id: input.userId })).unwrap(), PAGE_LOADING.create);
    } catch (message) {
      await alert.error('บันทึกไม่สำเร็จ', toThaiSaveError(String(message)));
      return;
    }
    await alert.success('บันทึกสำเร็จ', `บันทึกนักศึกษา “${payload.name}” เรียบร้อยแล้ว`);
    back();
  };

  return (
    <StudentFormDialog
      key={student?.id ?? 'add'}
      open
      initial={student ? toFormValues(student) : undefined}
      departments={departmentOptions}
      enrollYears={enrollYears}
      yearNotice={student && toCeYear(student.admission_year) !== student.admission_year
        ? `ข้อมูลเดิมเป็น พ.ศ. ${student.admission_year} — แปลงเป็น ค.ศ. ${toCeYear(student.admission_year)} ให้แล้ว กดบันทึกเพื่อแก้ไข`
        : undefined}
      onClose={back}
      onSubmit={save}
    />
  );
}
