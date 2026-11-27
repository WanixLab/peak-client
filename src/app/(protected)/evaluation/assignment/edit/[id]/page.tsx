'use client';

import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import { useParams, useRouter } from 'next/navigation';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import AssignmentEditorPage, { assignmentToDraft } from '@/components/assignment/AssignmentEditorPage';
import { useAssignment } from '@/components/assignment/useAssignment';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

export default function EditAssignmentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { assignment, loading } = useAssignment(params.id);
  useBreadcrumbLabel(params.id, assignment?.title);

  if (loading && !assignment) return <PageSkeleton variant="form" />;

  if (!assignment) {
    return (
      <Stack spacing={3}>
        <PageHeader eyebrow="การประเมิน" icon={AssignmentIndOutlinedIcon} title="แก้ไขการมอบหมายงานประเมิน" description="ไม่พบข้อมูลการมอบหมายรายการนี้" />
        <Card sx={softCard}>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
            <Typography color="text.secondary" sx={{ mt: 1 }} data-testid="assignment-form-not-found-message">
              ไม่พบการมอบหมายที่ต้องการแก้ไข
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Button variant="soft" color={ACCENT.violet} startIcon={ArrowBackIcon} data-testid="assignment-form-back-button" onClick={() => router.push('/evaluation/assignment')}>
                กลับไปหน้ารายการ
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    );
  }

  return <AssignmentEditorPage key={assignment.id} mode="edit" assignment={assignment} initialDraft={assignmentToDraft(assignment)} />;
}
