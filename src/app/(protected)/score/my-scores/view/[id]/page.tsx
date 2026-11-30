'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { ACCENT } from '@/theme/accents';
import ScoreResultDetail from '@/components/score/ScoreResultDetail';
import { toRows } from '@/components/score/scoreResultRows';
import { useScoreReport } from '@/components/score/useScoreReport';
import { fromReportAssignment, targetInAssignment } from '@/models/scoreReport.model';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';

/** One of the user's results on its own page — same layout as score/view-scores/view. */
export default function MyScoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  // link id is `${assignment.id}__${target.id}` (see resultKey)
  const key = decodeURIComponent(id);
  const router = useRouter();
  const { assignments, loading, error, reload } = useScoreReport('mine');
  const retry = reload;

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
  if (loading && !row) return <PageSkeleton variant="detail" kpis={4} />;

  if (!row) {
    return (
      <Stack spacing={3}>
        {header}
        {error ? <LoadErrorState panel message={error} title="โหลดผลการประเมินไม่สำเร็จ" onRetry={retry} testId="my-score-detail-load-error" /> : <EmptyState panel testId="my-score-detail-not-found" icon={SearchOffRoundedIcon} title="ไม่พบผลการประเมินนี้" description="ลองกลับไปเลือกจากรายการอีกครั้ง" />}
      </Stack>
    );
  }

  return (
    <ScoreResultDetail
      row={row}
      header={header}
      testId="my-score-detail"
      scope="my"
    />
  );
}
