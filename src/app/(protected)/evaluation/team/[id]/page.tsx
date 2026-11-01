'use client';

import { useParams } from 'next/navigation';
import { Alert, Skeleton, Stack } from '@mui/material';
import Link from 'next/link';
import { usePagePermission } from '@/components/layout/PagePermission';
import EvaluationWorkspace from '@/components/evaluation/EvaluationWorkspace';
import { useMyEvaluations } from '@/components/evaluation/useMyEvaluations';
import { EVALUATIONS_PATH, TEAM_EVALUATIONS_PATH } from '@/data/myEvaluations';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';

/** ทำแบบประเมินทีม — หน้าเดียวกับ "งานประเมินของฉัน" แต่ปุ่มกลับพาไปหน้าประเมินทีม */
export default function TeamEvaluationDetailPage() {
  const { id } = useParams<{ id: string }>();
  // บันทึก/ส่งใช้ API ของ "งานประเมินของฉัน" จึงยึดสิทธิ์จัดการของเมนูนั้น
  const { canManage } = usePagePermission(EVALUATIONS_PATH);
  const { tasks, ready, now, error, save } = useMyEvaluations();
  useBreadcrumbLabel(id, tasks.find((item) => item.id === id)?.assignment.title);
  if (!ready) return <Stack spacing={3}><Skeleton variant="rounded" height={72} /><Skeleton variant="rounded" height={260} /><Skeleton variant="rounded" height={400} /></Stack>;
  const task = tasks.find((item) => item.id === id && item.target.type === 'group');
  if (!task) return <Alert severity={error ? 'error' : 'warning'}>{error || 'ไม่พบงานประเมินทีมนี้'} <Link href={TEAM_EVALUATIONS_PATH}>กลับไปที่การประเมินทีม</Link></Alert>;
  return <EvaluationWorkspace key={task.id} task={task} now={now} canManage={canManage} loadError={error} onSave={save} backPath={TEAM_EVALUATIONS_PATH} backLabel="กลับไปการประเมินทีม" />;
}
