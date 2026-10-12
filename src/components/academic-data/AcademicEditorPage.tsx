"use client";

import { useParams, useRouter } from 'next/navigation';
import { Alert, Stack } from '@mui/material';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { confirmLeave } from '@/utils/confirmLeave';
import { flattenOrg } from '@/data/academicData';
import { useAcademicData } from './AcademicDataProvider';
import SubjectFormDialog from './SubjectFormDialog';
import StudentFormDialog from './StudentFormDialog';
import UnitEditorForm from './UnitEditorForm';
import AcademicPeriodEditorPage from './AcademicPeriodEditorPage';
import { insertNode, updateNode, moveDepartment } from './orgMutations';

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
  if (section === 'organization') {
    const current = flattenOrg(data.organization).find((item) => item.id === id);
    if (mode === 'edit' && !current) return missing();
    const parent = data.organization.find((item) => item.children?.some((child) => child.id === id));
    return <UnitEditorForm key={id ?? 'add'} mode={mode} initial={current ? { name: current.name, kind: current.kind, parentId: parent?.id ?? '' } : { name: '', kind: 'faculty', parentId: '' }} faculties={data.organization.filter((item) => item.kind === 'faculty')} onClose={back} onSubmit={async (input) => {
      data.setOrganization((rows) => current ? (current.kind === 'department' ? moveDepartment(rows, current.id, input.parentId, input.name) : updateNode(rows, current.id, { name: input.name })) : insertNode(rows, { id: `org-${crypto.randomUUID()}`, name: input.name, kind: input.kind, ...(input.kind === 'faculty' ? { children: [] } : {}) }, input.kind === 'department' ? input.parentId : undefined));
      await done();
    }} />;
  }
  return <AcademicPeriodEditorPage mode={mode} semester={semester} />;
}
