'use client';

import { useParams } from 'next/navigation';
import { Alert } from '@mui/material';
import PageSkeleton from '@/components/common/PageSkeleton';
import Link from 'next/link';
import { usePagePermission } from '@/components/layout/PagePermission';
import EvaluationWorkspace from '@/components/evaluation/EvaluationWorkspace';
import { useMyEvaluation } from '@/components/evaluation/useMyEvaluations';
import { EVALUATIONS_PATH } from '@/data/myEvaluations';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';

export default function EvaluationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { canManage } = usePagePermission(EVALUATIONS_PATH);
  // ดึงเฉพาะงานนี้ ไม่โหลดทั้งรายการ
  const { task, ready, now, error, save } = useMyEvaluation(id);
  useBreadcrumbLabel(id, task?.assignment.title);
  if (!ready) return <PageSkeleton variant="detail" />;
  if (!task) return <Alert severity={error ? 'error' : 'warning'} data-testid="evaluation-workspace-not-found-message">{error || 'ไม่พบงานประเมินนี้'} <Link href={EVALUATIONS_PATH}>กลับไปที่รายการประเมิน</Link></Alert>;
  return <EvaluationWorkspace key={task.id} task={task} now={now} canManage={canManage} loadError={error} onSave={save} />;
}
