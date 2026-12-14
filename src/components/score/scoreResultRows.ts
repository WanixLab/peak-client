import {
  isSubmitted,
  resultStateFor,
  type AssignmentMatchReport,
  type AssignmentTargetReport,
  type EvaluationAssignmentReport,
  type EvaluationResultReport,
} from '@/models/scoreReport.model';
import { STATUS_META } from '@/config';

/** One evaluated student or group in one assignment — a row of score/view-scores. */
export interface ScoreResultRow {
  /** `${assignment.id}:${target.id}` */
  id: string;
  assignment: EvaluationAssignmentReport;
  target: AssignmentTargetReport;
  result?: EvaluationResultReport;
  matches: AssignmentMatchReport[];
  submittedCount: number;
  evaluatorCount: number;
  score: number | null;
  resultState: ReturnType<typeof resultStateFor>;
}

export const toRows = (assignments: EvaluationAssignmentReport[]): ScoreResultRow[] => assignments.flatMap((assignment) => assignment.targets.map((target) => {
  const matches = assignment.matches.filter((match) => match.assignment_target_id === target.id);
  const result = assignment.results.find((item) => item.assignment_target_id === target.id);
  const submittedCount = matches.filter((match) => isSubmitted(match.task.latest_response)).length;
  return {
    id: `${assignment.id}:${target.id}`,
    assignment,
    target,
    result,
    matches,
    submittedCount,
    evaluatorCount: matches.length,
    score: result?.score_percent ?? null,
    resultState: resultStateFor(result, submittedCount, matches.length),
  };
}));

/** One violet tone for data; green / red / amber only where the state means pass / fail / waiting. */
export const RESULT_STATE_META = {
  PASSED: { label: 'ผ่านเกณฑ์', color: STATUS_META.result.PASSED.color, icon: STATUS_META.result.PASSED.icon },
  FAILED: { label: 'ไม่ผ่านเกณฑ์', color: STATUS_META.result.FAILED.color, icon: STATUS_META.result.FAILED.icon },
  COMPLETED: { label: 'ประเมินครบแล้ว', color: STATUS_META.result.COMPLETED.color, icon: STATUS_META.result.COMPLETED.icon },
  PARTIAL: { label: 'ได้รับผลบางส่วน', color: STATUS_META.result.PARTIAL.color, icon: STATUS_META.result.PARTIAL.icon },
  PENDING: { label: 'รอผล', color: STATUS_META.result.PENDING.color, icon: STATUS_META.result.PENDING.icon },
};

/** Link to the detail page of a row (the target id is unique across assignments). */
export const resultDetailHref = (row: ScoreResultRow) => `/score/view-scores/view/${encodeURIComponent(row.target.id)}`;
