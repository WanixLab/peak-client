'use client';

import { useSearchParams } from 'next/navigation';
import AssignmentEditorPage, { EMPTY_ASSIGNMENT_DRAFT } from '@/components/assignment/AssignmentEditorPage';

export default function AddAssignmentPage() {
  // กลับมาจากการสร้างแบบฟอร์มใหม่ (?formId=) — เลือกแบบฟอร์มนั้นไว้ให้
  const returnedFormId = useSearchParams().get('formId');
  return <AssignmentEditorPage mode="add" initialDraft={EMPTY_ASSIGNMENT_DRAFT} returnedFormId={returnedFormId} />;
}
