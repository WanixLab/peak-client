'use client';

import { createContext, useContext, useState, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import { SUBJECTS, type Group } from '@/data/academicData';
import { useAcademicData } from './AcademicDataProvider';

const GroupsContext = createContext<{
  groups: Group[];
  setGroups: Dispatch<SetStateAction<Group[]>>;
  subjectId: string;
  setSubjectId: Dispatch<SetStateAction<string>>;
} | null>(null);

export function GroupsProvider({ children }: { children: ReactNode }) {
  const { groups, setGroups } = useAcademicData();
  const [subjectId, setSubjectId] = useState(SUBJECTS[0]?.id ?? '');
  return <GroupsContext.Provider value={{ groups, setGroups, subjectId, setSubjectId }}>{children}</GroupsContext.Provider>;
}

export function useGroups() {
  const context = useContext(GroupsContext);
  if (!context) throw new Error('useGroups requires GroupsProvider');
  return context;
}
