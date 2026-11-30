/**
 * Evaluation-series contracts — `/evaluation-series`.
 *
 * A series groups the assignments that are rounds of one evaluation in a
 * course (e.g. team evaluation, rounds 1–4) so their scores can be summed.
 * Assignments outside any series are not counted.
 */

import type { RefDto } from './api.model';

/** How the rounds are combined into one total. */
export type SeriesScoreMethod = 'SUM' | 'AVERAGE' | 'WEIGHTED_SUM' | 'WEIGHTED';

export interface EvaluationSeriesDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  /** Planned number of rounds; `null` = open-ended. */
  total_rounds: number | null;
  score_method: SeriesScoreMethod;
  course: RefDto;
  semester: RefDto | null;
  status: RefDto;
  /** Active assignments linked to the series. */
  round_count: number;
  latest_round_no: number | null;
  created_by: string;
  created_at: string;
  updated_by: string | null;
  updated_at: string | null;
}

export interface EvaluationSeriesRoundDto {
  round_no: number;
  assignment_id: string;
  title: string;
  weight: number | null;
  evaluation_type: string;
  start_at: string;
  due_at: string;
  form: RefDto & { version_no: number };
}

export interface EvaluationSeriesDetailDto extends EvaluationSeriesDto {
  rounds: EvaluationSeriesRoundDto[];
}

export interface CreateEvaluationSeriesInput {
  course_id: string;
  semester_id?: string;
  code: string;
  name: string;
  description?: string;
  total_rounds?: number;
  score_method?: SeriesScoreMethod;
}

export interface SeriesRoundScoreDto {
  round_no: number;
  assignment_id: string;
  assignment_title: string;
  weight: number | null;
  /** `null` = no result for this round yet. */
  score: number | null;
  max_score: number | null;
  score_percent: number | null;
  is_passed: boolean | null;
}

/** One evaluated student or group, with every round of the series. */
export interface SeriesTargetScoreDto {
  target_type: 'student' | 'group' | 'user';
  /** `students.id` or `groups.id` */
  target_id: string;
  /** Student code; `null` for groups. */
  target_code: string | null;
  target_name: string | null;
  score_method: SeriesScoreMethod;
  total_rounds: number;
  graded_rounds: number;
  total_score: number | null;
  total_max_score: number | null;
  /** Combined percent according to `score_method`. */
  total_percent: number | null;
  rounds: SeriesRoundScoreDto[];
}
