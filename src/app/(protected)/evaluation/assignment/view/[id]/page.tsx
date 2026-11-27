'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AssignmentIndIcon from '@mui/icons-material/AssignmentIndOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import { HeaderAction, HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import AssignmentDetail, { assignmentScoreState } from '@/components/assignment/AssignmentDetail';
import SeriesScoresDialog from '@/components/assignment/SeriesScoresDialog';
import AssignmentResultsDialog from '@/components/assignment/AssignmentResultsDialog';
import AssignmentLifecycleDialog from '@/components/assignment/AssignmentLifecycleDialog';
import { useAssignment } from '@/components/assignment/useAssignment';
import { usePagePermission } from '@/components/layout/PagePermission';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import type { EvaluatorAssignmentDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

export default function ViewAssignmentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { assignment, loading } = useAssignment(params.id);
  const { canManage } = usePagePermission('/evaluation/assignment');
  const [seriesId, setSeriesId] = React.useState<string | null>(null);
  const [resultsOf, setResultsOf] = React.useState<EvaluatorAssignmentDto | null>(null);
  const [manageOf, setManageOf] = React.useState<EvaluatorAssignmentDto | null>(null);
  useBreadcrumbLabel(params.id, assignment?.title);

  const back = () => router.push('/evaluation/assignment');

  if (loading && !assignment) return <PageSkeleton variant="detail" />;

  if (!assignment) {
    return (
      <Stack spacing={3}>
        <PageHeader eyebrow="การประเมิน" icon={AssignmentIndIcon} title="รายละเอียดการมอบหมายงานประเมิน" description="ข้อมูลงาน ความคืบหน้า ผู้ประเมิน และผู้ถูกประเมิน" />
        <Card sx={softCard}>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
            <Typography color="text.secondary" sx={{ mt: 1 }} data-testid="assignment-detail-not-found-message">
              ไม่พบการมอบหมายที่ต้องการดู
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Button variant="soft" color={ACCENT.violet} startIcon={ArrowBackIcon} data-testid="assignment-detail-back-button" onClick={back}>
                กลับไปหน้ารายการ
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    );
  }

  const { scoredTargets, scoredRounds } = assignmentScoreState(assignment);

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="assignment-detail"
        title="รายละเอียดการมอบหมายงานประเมิน"
        eyebrow="การประเมิน"
        icon={AssignmentIndIcon}
        gradientTo={ACCENT.blue}
        description="ข้อมูลงาน ความคืบหน้า ผู้ประเมิน และผู้ถูกประเมิน"
        actions={
          <HeaderActionGroup>
            <HeaderAction intent="preview" icon={InsightsOutlinedIcon} disabled={scoredTargets === 0} title={scoredTargets === 0 ? 'ยังไม่มีผลคะแนน' : undefined} testId="assignment-detail-results-button" onClick={() => setResultsOf(assignment)}>
              ดูผลคะแนน
            </HeaderAction>
            {assignment.series && (
              <HeaderAction intent="neutral" icon={TimelineOutlinedIcon} disabled={scoredRounds === 0} title={scoredRounds === 0 ? 'ชุดการประเมินนี้ยังไม่มีผลคะแนน' : undefined} testId="assignment-detail-series-button" onClick={() => setSeriesId(assignment.series!.id)}>
                คะแนนรวมทุกครั้ง
              </HeaderAction>
            )}
            <HeaderAction intent="publish" icon={FactCheckOutlinedIcon} testId="assignment-detail-manage-button" onClick={() => setManageOf(assignment)}>
              ติดตามและประกาศผล
            </HeaderAction>
            {canManage && (
              <HeaderAction intent="edit" icon={EditOutlinedIcon} testId="assignment-detail-edit-button" onClick={() => router.push(`/evaluation/assignment/edit/${encodeURIComponent(assignment.id)}`)}>
                แก้ไข
              </HeaderAction>
            )}
            <HeaderBackAction label="กลับหน้ารายการ" onClick={back} testId="assignment-detail-back-button" />
          </HeaderActionGroup>
        }
      />
      <AssignmentDetail a={assignment} />
      <AssignmentResultsDialog a={resultsOf} onClose={() => setResultsOf(null)} />
      <AssignmentLifecycleDialog a={manageOf} canManage={canManage} onClose={() => setManageOf(null)} />
      <SeriesScoresDialog seriesId={seriesId} onClose={() => setSeriesId(null)} />
    </Stack>
  );
}
