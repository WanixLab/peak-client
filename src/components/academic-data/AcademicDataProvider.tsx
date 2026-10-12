"use client";
import * as React from 'react';
import { SUBJECTS, STUDENTS, ORGANIZATION, ACADEMIC_YEARS, GROUPS } from '@/data/academicData';
import { STUDENT_ACCOUNTS, STUDENT_PERMISSION_GROUPS } from '@/data/studentImportDemo';
function useData() {
  const [subjects, setSubjects] = React.useState(SUBJECTS);
  const [students, setStudents] = React.useState(STUDENTS);
  const [organization, setOrganization] = React.useState(ORGANIZATION);
  const [years, setYears] = React.useState(ACADEMIC_YEARS);
  const [groups, setGroups] = React.useState(GROUPS);
  const [accounts, setAccounts] = React.useState(STUDENT_ACCOUNTS);
  const permissionGroups = STUDENT_PERMISSION_GROUPS;
  return { groups, setGroups, accounts, setAccounts, permissionGroups, subjects, setSubjects, students, setStudents, organization, setOrganization, years, setYears };
}
const Context = React.createContext<ReturnType<typeof useData> | null>(null);
export function AcademicDataProvider({ children }: { children: React.ReactNode }) {
  const value = useData();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAcademicData() {
  const value = React.useContext(Context);
  if (!value) throw new Error('AcademicDataProvider is required');
  return value;
}
