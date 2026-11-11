'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Card, Stack, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import { ACCENT } from '@/theme/accents';
import { ResultCard, resultKey, type TargetResultView } from '@/components/score/MyResultCard';
import ScoreAppealPanel from '@/components/score/ScoreAppealPanel';
import { useScoreReport } from '@/components/score/useScoreReport';
import { fromReportAssignment, targetInAssignment, type EvaluationAssignmentReport } from '@/models/scoreReport.model';
import { softCard } from '@/theme/surfaces';

const viewsOf = (assignments: EvaluationAssignmentReport[]): TargetResultView[] => assignments.flatMap((assignment) => assignment.targets
  .filter((item) => targetInAssignment(assignment, item.entity_id))
  .map((item) => ({ assignment, target: item, result: assignment.results.find((result) => result.assignment_target_id === item.id) })));

/** One of the user's results on its own page — score overview, evaluators and answers (opened from score/my-scores). */
export default function MyScoreDetailPage() {
  const { id } = useParams<{ id: string }>();
  const key = decodeURIComponent(id);
  const router = useRouter();
  const { assignments, loading, error } = useScoreReport('mine');

  const view = React.useMemo(() => viewsOf(assignments.map(fromReportAssignment)).find((item) => resultKey(item) === key), [assignments, key]);

  // first load: page skeleton, like the other pages
  if (loading && !view) return <PageSkeleton variant="detail" />;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ผลการประเมิน"
        title="รายละเอียดผลการประเมิน"
        description="คะแนน ผู้ประเมิน และคำตอบรายข้อของงานประเมินนี้"
        icon={AssessmentOutlinedIcon}
        gradientTo={ACCENT.violet}
        actions={<Button variant="soft" color="#ffffff" startIcon={ArrowBackRoundedIcon} data-testid="my-score-detail-back-button" onClick={() => router.push('/score/my-scores')}>กลับหน้ารายการ</Button>}
      />
      {view ? (
        <>
          <ResultCard view={view} detail />
          <ScoreAppealPanel assignmentTargetId={view.target.id} released={view.assignment.results_released_at != null} />
        </>
      ) : (
        <>
          {error && <Alert severity="error">{error}</Alert>}
          <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, textAlign: 'center' })}>
            <Typography sx={{ fontWeight: 600 }}>ไม่พบผลการประเมินนี้</Typography>
            <Typography variant="body2" color="text.secondary">ลองกลับไปเลือกจากรายการอีกครั้ง</Typography>
          </Card>
        </>
      )}
    </Stack>
  );
}
