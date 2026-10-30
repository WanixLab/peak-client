'use client';

import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import EvaluationTaskBoard from '@/components/evaluation/EvaluationTaskBoard';
import { TEAM_EVALUATIONS_PATH } from '@/data/myEvaluations';

/** การประเมินทีม — งานชุดเดียวกับ "งานประเมินของฉัน" แต่เฉพาะเป้าหมายที่เป็นกลุ่ม พร้อมรายชื่อสมาชิก */
export default function TeamEvaluationsPage() {
  return (
    <EvaluationTaskBoard
      title="การประเมินทีม"
      eyebrow="TEAM EVALUATIONS"
      icon={GroupsOutlinedIcon}
      description="ประเมินทีมที่ได้รับมอบหมาย ดูรายชื่อสมาชิกของแต่ละทีม และตรวจสอบรายการที่ส่งแล้ว"
      groupOnly
      detailPath={TEAM_EVALUATIONS_PATH}
    />
  );
}
