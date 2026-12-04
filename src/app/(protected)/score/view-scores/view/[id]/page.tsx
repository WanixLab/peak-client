'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import { ApiError } from '@/services/apiClient';
import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import AnalyticsOutlinedIcon from '@mui/icons-material/AnalyticsOutlined';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import ScoreResultDetail from '@/components/score/ScoreResultDetail';
import { toRows } from '@/components/score/scoreResultRows';
import * as viewScoreService from '@/services/viewScoreService';
import { errorMessage } from '@/utils/errorMessage';
import type { ReportAssignmentDto } from '@/models';
import { fromReportAssignment } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';

/** One evaluated student or group in one assignment — opened from a row of score/view-scores. */
export default function ScoreResultDetailPage() {
  const { id } = useParams<{ id: string }>();
  const targetId = decodeURIComponent(id);
  const router = useRouter();
  // ดึงเฉพาะผู้ถูกประเมินรายการนี้ ไม่โหลดรายงานทั้งหมด
  const [loaded, setLoaded] = React.useState<{ id: string; assignments: ReportAssignmentDto[]; error: string } | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  React.useEffect(() => {
    let active = true;
    viewScoreService.getReportOf(targetId)
      .then((data) => { if (active) setLoaded({ id: targetId, assignments: data.assignments, error: '' }); })
      // 404 = ผลถูกลบ / อยู่นอกขอบเขตของผู้ใช้ → แสดง "ไม่พบผลการประเมินนี้" แทนกล่องโหลดไม่สำเร็จ
      .catch((err: unknown) => { if (active) setLoaded({ id: targetId, assignments: [], error: err instanceof ApiError && err.status === 404 ? '' : errorMessage(err, 'โหลดผลการประเมินไม่สำเร็จ') }); });
    return () => { active = false; };
  }, [targetId, attempt]);
  const current = loaded?.id === targetId ? loaded : null;
  const reportAssignments = React.useMemo(() => current?.assignments ?? [], [current]);
  const loading = current === null;
  const error = current?.error ?? '';

  const assignments = React.useMemo(() => reportAssignments.map(fromReportAssignment), [reportAssignments]);
  const row = React.useMemo(() => toRows(assignments).find((item) => item.target.id === targetId), [assignments, targetId]);

  useBreadcrumbLabel(id, row ? `${row.target.name} ${row.assignment.title}` : undefined);

  const back = () => router.push('/score/view-scores');
  // same header as the other detail pages — title, then "กลับหน้ารายการ" on the right
  const header = (
    <PageHeader
      testId="view-score-detail-header"
      eyebrow="วิเคราะห์คะแนน"
      title="รายละเอียดผลการประเมิน"
      description="คะแนน ความคืบหน้าผู้ประเมิน และคำตอบรายข้อของผู้ถูกประเมินในงานนี้"
      icon={AnalyticsOutlinedIcon}
      gradientTo={ACCENT.violet}
      actions={<Button variant="solid" color="#ffffff" startIcon={ArrowBackRoundedIcon} onClick={back} data-testid="view-score-detail-back-button">กลับหน้ารายการ</Button>}
    />
  );

  // first load: page skeleton, like the other pages
  if (loading && !row) return <PageSkeleton variant="detail" kpis={4} />;

  if (!row) {
    return (
      <Stack spacing={3}>
        {header}
        {error ? <LoadErrorState panel message={error} title="โหลดผลการประเมินไม่สำเร็จ" onRetry={() => { setLoaded(null); setAttempt((n) => n + 1); }} testId="view-score-detail-load-error" /> : <EmptyState panel testId="view-score-detail-not-found" icon={SearchOffRoundedIcon} title="ไม่พบผลการประเมินนี้" description="อาจถูกลบไปแล้ว ลองกลับไปเลือกจากตารางอีกครั้ง" />}
      </Stack>
    );
  }

  return <ScoreResultDetail row={row} header={header} testId="view-score-detail" />;
}
