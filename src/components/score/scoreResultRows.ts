import {
  isSubmitted,
  resultStateFor,
  type AssignmentMatchReport,
  type AssignmentTargetReport,
  type EvaluationAssignmentReport,
  type EvaluationResultReport,
} from '@/models/scoreReport.model';
import { CHIP_COLORS } from '@/config';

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
  PASSED: { label: 'ผ่านเกณฑ์', color: CHIP_COLORS.result.PASSED },
  FAILED: { label: 'ไม่ผ่านเกณฑ์', color: CHIP_COLORS.result.FAILED },
  COMPLETED: { label: 'ประเมินครบแล้ว', color: CHIP_COLORS.result.COMPLETED },
  PARTIAL: { label: 'ได้รับผลบางส่วน', color: CHIP_COLORS.result.PARTIAL },
  PENDING: { label: 'รอผล', color: CHIP_COLORS.result.PENDING },
};

/** Link to the detail page of a row (the target id is unique across assignments). */
export const resultDetailHref = (row: ScoreResultRow) => `/score/view-scores/view/${encodeURIComponent(row.target.id)}`;
