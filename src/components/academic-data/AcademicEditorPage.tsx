"use client";

import { useParams, useRouter } from 'next/navigation';
import { Alert, Stack } from '@mui/material';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { confirmLeave } from '@/utils/confirmLeave';
import { useAcademicData } from './AcademicDataProvider';
import SubjectFormDialog from './SubjectFormDialog';
import StudentFormDialog from './StudentFormDialog';
import OrganizationEditorPage from './OrganizationEditorPage';
import AcademicPeriodEditorPage from './AcademicPeriodEditorPage';

type Section = 'courses' | 'students' | 'organization' | 'academic-period';
export default function AcademicEditorPage({ section, mode, semester = false }: {
  section: Section;
  mode: 'add' | 'edit';
  semester?: boolean;
}) {
  const { id } = useParams<{ id?: string }>();
  const router = useRouter();
  const data = useAcademicData();
  const back = () => router.push(`/academic-data/${section}`);
  const done = async () => {
    await alert.success('บันทึกสำเร็จ', 'บันทึกข้อมูลเรียบร้อยแล้ว');
    back();
  };
  const missing = () => <Stack spacing={2}><Alert severity="warning">ไม่พบข้อมูลที่ต้องการ</Alert><Button onClick={async () => { if (await confirmLeave(false)) back(); }}>กลับหน้ารายการ</Button></Stack>;
  if (section === 'courses') {
    const current = data.subjects.find((item) => item.id === id);
    if (mode === 'edit' && !current) return missing();
    return <SubjectFormDialog key={id ?? 'add'} open initial={current} onClose={back} onSubmit={async (input) => {
      data.setSubjects((rows) => current ? rows.map((row) => row.id === current.id ? { ...row, ...input } : row) : [...rows, { ...input, id: `subj-${crypto.randomUUID()}` }]);
      await done();
    }} />;
  }
  if (section === 'students') {
    const current = data.students.find((item) => item.id === id);
    if (mode === 'edit' && !current) return missing();
    const enrollYears = Array.from(new Set([...data.students.map((student) => student.enrollYear), String(new Date().getFullYear() + 543)])).sort().reverse();
    return <StudentFormDialog key={id ?? 'add'} open initial={current} enrollYears={enrollYears} onClose={back} onSubmit={async (input) => {
      data.setStudents((rows) => current ? rows.map((row) => row.id === current.id ? { ...row, ...input } : row) : [...rows, { ...input, id: `st-${crypto.randomUUID()}` }]);
      await done();
    }} />;
  }
  if (section === 'organization') return <OrganizationEditorPage mode={mode} />;
  return <AcademicPeriodEditorPage mode={mode} semester={semester} />;
}
