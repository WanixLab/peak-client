/**
 * My-scores contracts — `/dashboard/my-scores`.
 *
 * Results where the signed-in user is evaluated individually, plus results of
 * every group they belong to (only assignments in that group's course).
 */

import type {
  AssignmentStatusCode,
  CourseRef,
  EvaluationAssignmentReport,
  EvaluationType,
  ReportTargetOption,
  TargetType,
} from './scoreReport.model';
import { ASSIGNMENT_STATUS_META } from './scoreReport.model';

export interface MyScoreTargetOptionDto {
  /** `students.id` or `groups.id` */
  entity_id: string;
  type: 'student' | 'group' | 'user';
  name: string;
  /** Student code, or the group's course code. */
  code: string;
}

/** Score of one rubric criterion — one evaluator's, or the average of all evaluators. */
export interface MyScoreCriterionScoreDto {
  /** `rubric_criteria.id` */
  criteria_id: string;
  raw: number;
  max: number;
  /** Criterion weight (%). */
  weight: number;
  /** raw / max x weight; null when max is 0. */
  weighted: number | null;
}

/** Rubric the form is scored with (form-management) — the one used when answers are submitted. */
export interface MyScoreRubricDto {
  id: string;
  name: string;
  formula_type: 'sum' | 'average' | 'weighted_sum' | 'weighted_average';
  pass_threshold: number | null;
  criteria: { id: string; label: string; weight: number; max_score: number | null }[];
}

export interface MyScoreValueDto {
  raw: number;
  max: number;
  percent: number;
  /** Against the rubric's pass mark; null when none is set. */
  is_passed: boolean | null;
  criteria: MyScoreCriterionScoreDto[];
  /** `stored` = scored on submit, `calculated` = old answer re-scored with the rubric. */
  source: 'stored' | 'calculated';
}

export interface MyScoreEvaluatorDto {
  /** `assignment_matches.id` */
  match_id: string;
  /** null when the assignment is anonymous. */
  name: string | null;
  task_status: { code: string; name: string } | null;
  submitted_at: string | null;
  score: MyScoreValueDto | null;
  /** Earlier and latest submissions, oldest first (sample data only; the API sends the latest). */
  attempts?: { attempt_no: number; submitted_at: string; score_percent: number | null }[];
}

export interface MyScoreItemDto {
  assignment: {
    id: string;
    title: string;
    description: string | null;
    evaluation_type: string;
    period: 'upcoming' | 'open' | 'closed';
    status: { code: string; name: string };
    course: { id: string; course_code: string; name: string };
    start_at: string;
    due_at: string;
    is_anonymous: boolean;
    can_resubmit: boolean;
    max_attempts: number;
    /** The form has a rubric with at least one criterion. */
    has_scoring: boolean;
    /** Pass mark (%) — same as `rubric.pass_threshold`. */
    pass_threshold: number | null;
    /** Round of an evaluation series (`/view-score/my` sends it too); null = stand-alone. */
    series?: import('./scoreReport.model').ReportSeriesDto | null;
    rubric: MyScoreRubricDto | null;
  };
  /** `id` is `assignment_targets.id`; `entity_id` is `students.id` / `groups.id`. */
  target: { id: string; entity_id: string; type: 'student' | 'group' | 'user' };
  /** null until an evaluator submits. */
  result: {
    final_score: number | null;
    max_score: number | null;
    score_percent: number | null;
    evaluator_count: number;
    is_passed: boolean | null;
    calculated_at: string | null;
    /** `result` = evaluation_results, `responses` = criteria averaged from submitted answers, then the rubric formula. */
    source: 'result' | 'responses';
    /** Per-criterion scores averaged over evaluators. */
    criteria: MyScoreCriterionScoreDto[];
  } | null;
  evaluators: MyScoreEvaluatorDto[];
}

export interface MyScoresDto {
  targets: MyScoreTargetOptionDto[];
  items: MyScoreItemDto[];
}

export interface MyScoreReport {
  targets: ReportTargetOption[];
  assignments: EvaluationAssignmentReport[];
}

const PERIOD_STATUS: Record<MyScoreItemDto['assignment']['period'], AssignmentStatusCode> = {
  upcoming: 'SCHEDULED',
  open: 'ACTIVE',
  closed: 'CLOSED',
};

const toTargetType = (type: 'student' | 'group' | 'user'): TargetType => (type === 'group' ? 'GROUP' : 'STUDENT');

/**
 * Adapts one API item to the report shape the score pages render, so the
 * presentation logic stays the same as with the mock. Fields the API does not
 * send (per-question answers, user ids) are left empty.
 */
export function toAssignmentReport(
  item: MyScoreItemDto,
  target: { name: string; code: string },
  course: CourseRef,
): EvaluationAssignmentReport {
  const { assignment, result } = item;
  const statusCode = PERIOD_STATUS[assignment.period];
  return {
    id: assignment.id,
    status: { id: statusCode, code: statusCode, name: ASSIGNMENT_STATUS_META[statusCode].label },
    form_version_id: '',
    has_scoring: assignment.has_scoring,
    pass_threshold: assignment.pass_threshold ?? null,
    series: assignment.series ?? null,
    fields: [],
    course_id: assignment.course.id,
    title: assignment.title,
    description: assignment.description ?? '',
    evaluation_type: assignment.evaluation_type.toUpperCase() as EvaluationType,
    start_at: assignment.start_at,
    due_at: assignment.due_at,
    is_anonymous: assignment.is_anonymous,
    can_resubmit: assignment.can_resubmit,
    max_attempts: assignment.max_attempts,
    course,
    targets: [{
      id: item.target.id,
      assignment_id: assignment.id,
      target_type: toTargetType(item.target.type),
      student_id: item.target.type === 'student' ? item.target.entity_id : null,
      group_id: item.target.type === 'group' ? item.target.entity_id : null,
      entity_id: item.target.entity_id,
      name: target.name,
      code: target.code,
      user_id: item.target.type === 'user' ? item.target.entity_id : null,
      member_user_ids: [],
    }],
    matches: item.evaluators.map((evaluator, index) => ({
      id: evaluator.match_id,
      assignment_id: assignment.id,
      assignment_evaluator_id: '',
      assignment_target_id: item.target.id,
      evaluator: {
        id: '',
        assignment_id: assignment.id,
        user_id: '',
        user: { id: '', username: '', name: evaluator.name ?? `ผู้ประเมินคนที่ ${index + 1}`, profile_url: null },
      },
      task: {
        id: '',
        status: { id: '', code: evaluator.task_status?.code ?? 'PENDING', name: evaluator.task_status?.name ?? 'รอดำเนินการ' },
        assignment_match_id: evaluator.match_id,
        started_at: null,
        completed_at: evaluator.submitted_at,
        attempts: evaluator.attempts,
        latest_response: evaluator.submitted_at ? {
          id: evaluator.match_id,
          status: { id: '', code: 'SUBMITTED', name: 'ส่งแล้ว' },
          evaluation_task_id: '',
          attempt_no: evaluator.attempts?.length || 1,
          answers: [],
          started_at: null,
          submitted_at: evaluator.submitted_at,
          total_score: evaluator.score?.raw ?? null,
          max_score: evaluator.score?.max ?? null,
          score_percent: evaluator.score?.percent ?? null,
          is_passed: evaluator.score?.is_passed ?? null,
        } : null,
      },
    })),
    results: result ? [{
      id: item.target.id,
      assignment_id: assignment.id,
      assignment_target_id: item.target.id,
      final_score: result.final_score,
      max_score: result.max_score,
      score_percent: result.score_percent,
      evaluator_count: result.evaluator_count,
      is_passed: result.is_passed,
      calculated_at: result.calculated_at,
    }] : [],
  };
}

/** Adapts `/dashboard/my-scores` to the report the My Scores page renders. */
export function toMyScoreReport(dto: MyScoresDto): MyScoreReport {
  const optionOf = new Map(dto.targets.map((t) => [t.entity_id, t]));

  return {
    targets: dto.targets.map((t) => ({
      entityId: t.entity_id,
      type: toTargetType(t.type),
      name: t.name,
      code: t.code,
      userId: null,
      memberUserIds: [],
    })),
    assignments: dto.items.map((item) => {
      const option = optionOf.get(item.target.entity_id);
      // the page only reads id / course_code / name
      return toAssignmentReport(item, { name: option?.name ?? '', code: option?.code ?? '' }, item.assignment.course as CourseRef);
    }),
  };
}
