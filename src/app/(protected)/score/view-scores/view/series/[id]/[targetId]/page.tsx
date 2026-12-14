'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import TimelineOutlinedIcon from '@mui/icons-material/TimelineOutlined';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import LoadErrorState from '@/components/common/LoadErrorState';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import SeriesTargetDetail from '@/components/score/SeriesTargetDetail';
import type { SeriesTargetReportDto, SeriesTargetScoreDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import { getTargetScore } from '@/services/evaluationSeriesService';
import { getSeriesTarget } from '@/services/viewScoreService';
import { ACCENT } from '@/theme/accents';
import { errorMessage } from '@/utils/errorMessage';

interface Loaded {
  key: string;
  score?: SeriesTargetScoreDto;
  report?: SeriesTargetReportDto;
  error: string;
}

/** ผู้ถูกประเมินหนึ่งรายในชุดการประเมิน เทียบคะแนนแต่ละรอบ เปิดจากแถวของตาราง "คะแนนแต่ละรอบ" */
export default function SeriesTargetPage() {
  const { id, targetId } = useParams<{ id: string; targetId: string }>();
  const router = useRouter();
  const key = `${id}:${targetId}`;
  const [loaded, setLoaded] = React.useState<Loaded | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    Promise.all([getTargetScore(id, targetId), getSeriesTarget(id, targetId)])
      .then(([score, report]) => { if (active) setLoaded({ key, score, report, error: '' }); })
      // 404 = ไม่อยู่ในชุดนี้ หรืออยู่นอกขอบเขตของผู้ใช้
      .catch((err: unknown) => { if (active) setLoaded({ key, error: err instanceof ApiError && err.status === 404 ? '' : errorMessage(err, 'โหลดคะแนนแต่ละรอบไม่สำเร็จ') }); });
    return () => { active = false; };
  }, [id, targetId, key, attempt]);

  const current = loaded?.key === key ? loaded : null;
  const seriesName = current?.report?.assignments[0]?.series?.name;
  useBreadcrumbLabel(id, seriesName);
  useBreadcrumbLabel(targetId, current?.score?.target_name);

  if (!current) return <PageSkeleton variant="comparison" />;

  const header = (
    <PageHeader
      testId="series-target-header"
      eyebrow="วิเคราะห์คะแนน"
      title="เปรียบเทียบคะแนนแต่ละรอบ"
      description="คะแนนของผู้ถูกประเมินในทุกรอบของชุด เทียบรายหัวข้อ และเปิดดูผลของแต่ละรอบได้"
      icon={TimelineOutlinedIcon}
      gradientTo={ACCENT.violet}
      actions={<Button variant="solid" color="#ffffff" startIcon={ArrowBackRoundedIcon} onClick={() => router.push(`/score/view-scores?tab=series&series=${encodeURIComponent(id)}`)} data-testid="series-target-back-button">กลับหน้ารายการ</Button>}
    />
  );

  if (!current.score || !current.report) {
    return (
      <Stack spacing={3}>
        {header}
        {current.error
          ? <LoadErrorState panel message={current.error} title="โหลดคะแนนแต่ละรอบไม่สำเร็จ" onRetry={() => { setLoaded(null); setAttempt((n) => n + 1); }} testId="series-target-load-error" />
          : <EmptyState panel testId="series-target-not-found" icon={SearchOffRoundedIcon} title="ไม่พบผู้ถูกประเมินในชุดนี้" description="อาจถูกนำออกจากชุดแล้ว ลองกลับไปเลือกจากตารางอีกครั้ง" />}
      </Stack>
    );
  }

  return <SeriesTargetDetail score={current.score} report={current.report} header={header} />;
}
