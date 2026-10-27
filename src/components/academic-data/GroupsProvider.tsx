'use client';

import * as React from 'react';
import { toCourseAssessmentType, type CourseDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as courseService from '@/services/courseService';

/** ค่าตัวกรองรายวิชา "ทุกรายวิชา" — ค่าเริ่มต้นของหน้ารายการกลุ่ม */
export const ALL_COURSES = 'all';

/** รายวิชาที่ใช้กลุ่มได้ — ประเมินแบบกลุ่ม หรือได้ทั้งสองแบบ */
const isGroupable = (course: CourseDto) => toCourseAssessmentType(course.assessment_type) !== 'individual';

const GroupsContext = React.createContext<{
  /** รายวิชาที่ใช้กลุ่มได้ (จาก GET /courses) */
  courses: CourseDto[];
  coursesLoaded: boolean;
  coursesError?: string;
  /** รายวิชาที่เลือกอยู่ (หรือ ALL_COURSES) — จำไว้ข้ามหน้ารายการ/เพิ่ม/แก้ไข */
  subjectId: string;
  setSubjectId: React.Dispatch<React.SetStateAction<string>>;
} | null>(null);

export function GroupsProvider({ children }: { children: React.ReactNode }) {
  const [courses, setCourses] = React.useState<CourseDto[]>([]);
  const [coursesLoaded, setCoursesLoaded] = React.useState(false);
  const [coursesError, setCoursesError] = React.useState<string>();
  const [subjectId, setSubjectId] = React.useState(ALL_COURSES);

  React.useEffect(() => {
    void courseService.list()
      .then((rows) => {
        const groupable = rows.filter(isGroupable).sort((a, b) => a.course_code.localeCompare(b.course_code));
        setCourses(groupable);
      })
      .catch((err: unknown) => setCoursesError(err instanceof ApiError || err instanceof Error ? err.message : 'โหลดรายวิชาไม่สำเร็จ'))
      .finally(() => setCoursesLoaded(true));
  }, []);

  return (
    <GroupsContext.Provider value={{ courses, coursesLoaded, coursesError, subjectId, setSubjectId }}>
      {children}
    </GroupsContext.Provider>
  );
}

export function useGroups() {
  const context = React.useContext(GroupsContext);
  if (!context) throw new Error('useGroups requires GroupsProvider');
  return context;
}
