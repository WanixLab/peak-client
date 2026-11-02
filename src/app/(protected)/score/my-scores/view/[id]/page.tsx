'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Box, Card, Stack, Typography } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Button from '@/components/common/Button';
import { ResultCard, resultKey, type TargetResultView } from '@/components/score/MyResultCard';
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

  return (
    <Stack spacing={2.5}>
      <Box><Button variant="ghost" startIcon={ArrowBackRoundedIcon} onClick={() => router.push('/score/my-scores')}>กลับไปหน้าผลการประเมินของฉัน</Button></Box>
      {view ? <ResultCard view={view} detail /> : (
        <>
          {error && <Alert severity="error">{error}</Alert>}
          <Card sx={(theme) => ({ ...softCard(theme), borderRadius: 2, py: 7, textAlign: 'center' })}>
            <Typography sx={{ fontWeight: 600 }}>{loading ? 'กำลังโหลดผลการประเมิน…' : 'ไม่พบผลการประเมินนี้'}</Typography>
            {!loading && <Typography variant="body2" color="text.secondary">ลองกลับไปเลือกจากรายการอีกครั้ง</Typography>}
          </Card>
        </>
      )}
    </Stack>
  );
}
