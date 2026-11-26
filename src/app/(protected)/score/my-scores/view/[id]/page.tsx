'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Card, Stack, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { ACCENT } from '@/theme/accents';
import ScoreAppealPanel from '@/components/score/ScoreAppealPanel';
import ScoreResultDetail from '@/components/score/ScoreResultDetail';
import { toRows } from '@/components/score/scoreResultRows';
import { useScoreReport } from '@/components/score/useScoreReport';
import { fromReportAssignment, targetInAssignment } from '@/models/scoreReport.model';
import { softCard } from '@/theme/surfaces';

/** One of the user's results on its own page — same layout as score/view-scores/view, plus the appeal panel. */
export default function MyScoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  // link id is `${assignment.id}__${target.id}` (see resultKey)
  const key = decodeURIComponent(id);
  const router = useRouter();
  const { assignments, loading, error } = useScoreReport('mine');

  const row = React.useMemo(() => toRows(assignments.map(fromReportAssignment))
    .find((item) => targetInAssignment(item.assignment, item.target.entity_id) && `${item.assignment.id}__${item.target.id}` === key), [assignments, key]);

  useBreadcrumbLabel(id, row?.assignment.title);

  const header = (
    <PageHeader
      testId="my-score-detail-header"
      eyebrow="ผลการประเมิน"
      title="รายละเอียดผลการประเมิน"
      description="คะแนน ผู้ประเมิน และคำตอบรายข้อของงานประเมินนี้"
      icon={AssessmentOutlinedIcon}
      gradientTo={ACCENT.violet}
      actions={<Button variant="soft" color="#ffffff" startIcon={ArrowBackRoundedIcon} data-testid="my-score-detail-back-button" onClick={() => router.push('/score/my-scores')}>กลับหน้ารายการ</Button>}
    />
  );

  // first load: page skeleton, like the other pages
  if (loading && !row) return <PageSkeleton variant="detail" />;

  if (!row) {
    return (
      <Stack spacing={2.5}>
        {header}
        {error && <Alert severity="error" data-testid="my-score-detail-error-alert">{error}</Alert>}
        <Card data-testid="my-score-detail-not-found" sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, textAlign: 'center' })}>
          <Typography sx={{ fontWeight: 600 }}>ไม่พบผลการประเมินนี้</Typography>
          <Typography variant="body2" color="text.secondary">ลองกลับไปเลือกจากรายการอีกครั้ง</Typography>
        </Card>
      </Stack>
    );
  }

  return (
    <ScoreResultDetail
      row={row}
      header={header}
      testId="my-score-detail"
      scope="my"
      footer={<ScoreAppealPanel assignmentTargetId={row.target.id} released={row.assignment.results_released_at != null} />}
    />
  );
}
