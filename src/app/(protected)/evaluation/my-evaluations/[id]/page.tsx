'use client';

import { useParams } from 'next/navigation';
import { Alert } from '@mui/material';
import PageSkeleton from '@/components/common/PageSkeleton';
import Link from 'next/link';
import { usePagePermission } from '@/components/layout/PagePermission';
import EvaluationWorkspace from '@/components/evaluation/EvaluationWorkspace';
import { useMyEvaluations } from '@/components/evaluation/useMyEvaluations';
import { EVALUATIONS_PATH } from '@/data/myEvaluations';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';

export default function EvaluationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { canManage } = usePagePermission(EVALUATIONS_PATH);
  const { tasks, ready, now, error, save } = useMyEvaluations();
  useBreadcrumbLabel(id, tasks.find((item) => item.id === id)?.assignment.title);
  if (!ready) return <PageSkeleton variant="detail" />;
  const task = tasks.find((item) => item.id === id);
  if (!task) return <Alert severity={error ? 'error' : 'warning'}>{error || 'ไม่พบงานประเมินนี้'} <Link href={EVALUATIONS_PATH}>กลับไปที่รายการประเมิน</Link></Alert>;
  return <EvaluationWorkspace key={task.id} task={task} now={now} canManage={canManage} loadError={error} onSave={save} />;
}
