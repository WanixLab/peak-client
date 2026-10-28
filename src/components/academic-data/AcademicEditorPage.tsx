"use client";

import CourseEditorPage from './CourseEditorPage';
import StudentEditorPage from './StudentEditorPage';
import OrganizationEditorPage from './OrganizationEditorPage';
import AcademicPeriodEditorPage from './AcademicPeriodEditorPage';

type Section = 'courses' | 'students' | 'organization' | 'academic-period';
export default function AcademicEditorPage({ section, mode, semester = false }: {
  section: Section;
  mode: 'add' | 'edit';
  semester?: boolean;
}) {
  if (section === 'courses') return <CourseEditorPage mode={mode} />;
  if (section === 'students') return <StudentEditorPage mode={mode} />;
  if (section === 'organization') return <OrganizationEditorPage mode={mode} />;
  return <AcademicPeriodEditorPage mode={mode} semester={semester} />;
}
