'use client';

import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import EvaluationTaskBoard from '@/components/evaluation/EvaluationTaskBoard';
import { EVALUATIONS_PATH } from '@/data/myEvaluations';

export default function MyEvaluationsPage() {
  return (
    <EvaluationTaskBoard
      title="งานประเมินของฉัน"
      eyebrow="การประเมินของฉัน"
      icon={AssignmentOutlinedIcon}
      description="ติดตามงานที่ได้รับมอบหมาย ประเมินตามเกณฑ์ และตรวจสอบรายการที่ส่งแล้ว"
      detailPath={EVALUATIONS_PATH}
    />
  );
}
