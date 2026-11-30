'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import { useParams, useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import AssignmentEditorPage, { assignmentToDraft } from '@/components/assignment/AssignmentEditorPage';
import { useAssignment } from '@/components/assignment/useAssignment';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { ACCENT } from '@/theme/accents';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';

export default function EditAssignmentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { assignment, loading, error, reload } = useAssignment(params.id);
  useBreadcrumbLabel(params.id, assignment?.title);

  if (loading && !assignment) return <PageSkeleton variant="form" />;

  if (!assignment) {
    return (
      <Stack spacing={3}>
        <PageHeader eyebrow="การประเมิน" icon={AssignmentIndOutlinedIcon} title="แก้ไขการมอบหมายงานประเมิน" description="ไม่พบข้อมูลการมอบหมายรายการนี้" />
        {error ? (
          <LoadErrorState panel message={error} title="โหลดการมอบหมายไม่สำเร็จ" onRetry={reload} testId="assignment-form-load-error" />
        ) : (
        <EmptyState
            panel
            icon={SearchOffRoundedIcon}
            title={<span data-testid="assignment-form-not-found-message">ไม่พบการมอบหมายที่ต้องการแก้ไข</span>}
            description="อาจถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง"
            actions={
            <Button variant="soft" color={ACCENT.violet} startIcon={ArrowBackIcon} data-testid="assignment-form-back-button" onClick={() => router.push('/evaluation/assignment')}>
              กลับไปหน้ารายการ
            </Button>
            }
          />
        )}
      </Stack>
    );
  }

  return <AssignmentEditorPage key={assignment.id} mode="edit" assignment={assignment} initialDraft={assignmentToDraft(assignment)} />;
}
