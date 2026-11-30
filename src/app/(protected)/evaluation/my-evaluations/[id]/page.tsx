'use client';

import { useParams } from 'next/navigation';
import { Stack } from '@mui/material';
import { useRouter } from 'next/navigation';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import LoadErrorState from '@/components/common/LoadErrorState';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import PageSkeleton from '@/components/common/PageSkeleton';
import { usePagePermission } from '@/components/layout/PagePermission';
import EvaluationWorkspace from '@/components/evaluation/EvaluationWorkspace';
import { useMyEvaluation } from '@/components/evaluation/useMyEvaluations';
import { EVALUATIONS_PATH } from '@/data/myEvaluations';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';

export default function EvaluationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { canManage } = usePagePermission(EVALUATIONS_PATH);
  // ดึงเฉพาะงานนี้ ไม่โหลดทั้งรายการ
  const { task, ready, now, error, save } = useMyEvaluation(id);
  useBreadcrumbLabel(id, task?.assignment.title);
  if (!ready) return <PageSkeleton variant="detail" />;
  if (!task) {
    return (
      <Stack spacing={3}>
        <PageHeader testId="evaluation-workspace" eyebrow="การประเมินของฉัน" icon={AssignmentTurnedInOutlinedIcon} title="รายละเอียดการประเมิน" description="ให้คะแนนตามเกณฑ์และส่งคำตอบ"
          actions={<HeaderActionGroup><HeaderBackAction label="กลับไปที่รายการประเมิน" onClick={() => router.push(EVALUATIONS_PATH)} testId="evaluation-workspace-back-button" /></HeaderActionGroup>} />
        {error
          ? <LoadErrorState panel message={error} title="โหลดงานประเมินไม่สำเร็จ" onRetry={() => window.location.reload()} testId="evaluation-workspace-load-error" />
          : <EmptyState panel icon={SearchOffRoundedIcon} title={<span data-testid="evaluation-workspace-not-found-message">ไม่พบงานประเมินนี้</span>} description="อาจถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง" />}
      </Stack>
    );
  }
  return <EvaluationWorkspace key={task.id} task={task} now={now} canManage={canManage} loadError={error} onSave={save} />;
}
