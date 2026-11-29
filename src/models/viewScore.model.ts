/**
 * View-scores contracts — `/view-score`.
 *
 * One row per evaluated student/group per assignment, the same item shape as
 * `/dashboard/my-scores` plus the target's name/code and the course's faculty.
 * Per-question answers are loaded separately for the detail dialog.
 */

import type {
  CourseRef,
  EvaluationAssignmentReport,
  ReportAnswer,
  ReportField,
} from './scoreReport.model';
import { toAssignmentReport, type MyScoreItemDto, type MyScoreValueDto } from './myScore.model';

export interface ViewScoreFacultyDto {
  id: string;
  code: string;
  name: string;
}

export interface ViewScoreItemDto extends Omit<MyScoreItemDto, 'assignment' | 'target'> {
  assignment: Omit<MyScoreItemDto['assignment'], 'course'> & {
    course: MyScoreItemDto['assignment']['course'] & { faculty: ViewScoreFacultyDto };
  };
  /** `code` is the student code; empty for groups. */
  target: MyScoreItemDto['target'] & { name: string; code: string };
}

export interface ViewScoresDto {
  items: ViewScoreItemDto[];
}

export interface ViewScoreFieldDto {
  id: string;
  label: string;
  /** Form-builder type: text, textarea, number, date, datetime, radio, checkbox, dropdown, yes_no. */
  field_type: string;
  options: { id: string; label: string }[];
}

export interface ViewScoreAnswerDto {
  field_id: string;
  value_text: string | null;
  value_number: number | null;
  value_boolean: boolean | null;
  option_ids: string[];
}

export interface ViewScoreResponseDto {
  /** `evaluation_responses.id` */
  id: string;
  /** `assignment_matches.id` */
  match_id: string;
  attempt_no: number;
  submitted_at: string;
  answers: ViewScoreAnswerDto[];
}

/** GET /view-score/:targetId — the form's questions and each evaluator's latest submitted answers. */
export interface ViewScoreDetailDto {
  /** `assignment_targets.id` */
  target_id: string;
  fields: ViewScoreFieldDto[];
  responses: ViewScoreResponseDto[];
}

/** GET /view-score/export — one row per evaluator of every evaluated target. */
export interface ScoreExportRowDto {
  /** `assignment_matches.id` */
  id: string;
  assignment_id: string;
  title: string;
  evaluation_type: string;
  course_code: string;
  course_name: string;
  /** `"<year> / <semester name>"` the assignment starts in; null when outside every semester. */
  term: string | null;
  /** `assignment_targets.id` */
  target_id: string;
  target_name: string;
  target_type: 'student' | 'group' | 'user';
  /** "ผู้ประเมินคนที่ n" when the assignment is anonymous. */
  evaluator_name: string;
  status: 'submitted' | 'pending';
  score: MyScoreValueDto | null;
  is_passed: boolean | null;
  submitted_at: string | null;
  /** `"question: answer"` lines joined by `\n`; empty while pending. */
  answers: string;
}

export interface ScoreExportDto {
  items: ScoreExportRowDto[];
}

/** GET /view-score/summary — same filters as the table; omitted = all. */
export interface ViewScoreSummaryQuery {
  search?: string;
  faculty_id?: string;
  course_id?: string;
  /** self | peer | advisor | committee */
  evaluation_type?: string;
  target_type?: 'student' | 'group';
  result_state?: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'PASSED' | 'FAILED';
}

export interface ScoreBandDto {
  /** e.g. `70–79` */
  label: string;
  min: number;
  max: number;
  count: number;
  /** 0–1 of the scored results. */
  share: number;
  /** Courses in this band, most results first. */
  courses: { course_code: string; course_name: string; count: number }[];
}

export interface CourseAverageDto {
  course_id: string;
  course_code: string;
  course_name: string;
  average: number;
  results: number;
}

/** KPIs and chart data computed by the server from the filtered rows. */
export interface ViewScoreSummaryDto {
  total: number;
  scored: number;
  average: number | null;
  pass_rate: number | null;
  pending: number;
  completion: number;
  distribution: ScoreBandDto[];
  top_band: ScoreBandDto | null;
  /** Highest average first. */
  course_averages: CourseAverageDto[];
}

/** Adapts `/view-score` to one single-target report per row. */
export function toViewScoreAssignments(dto: ViewScoresDto): EvaluationAssignmentReport[] {
  return dto.items.map((item) => {
    const { faculty, ...course } = item.assignment.course;
    // the page reads id / course_code / name and department.faculty (for the filter)
    const courseRef = { ...course, department: { faculty } } as CourseRef;
    return toAssignmentReport(item as MyScoreItemDto, item.target, courseRef);
  });
}

function toReportField(field: ViewScoreFieldDto): ReportField {
  const options = field.options.length ? field.options : undefined;
  if (options) return { id: field.id, label: field.label, type: field.field_type === 'checkbox' ? 'MULTIPLE_CHOICE' : 'CHOICE', options };
  if (field.field_type === 'number') return { id: field.id, label: field.label, type: 'NUMBER' };
  if (field.field_type === 'yes_no') return { id: field.id, label: field.label, type: 'BOOLEAN' };
  return { id: field.id, label: field.label, type: 'TEXT' };
}

function toReportAnswer(answer: ViewScoreAnswerDto, field: ReportField | undefined): ReportAnswer {
  if (field?.type === 'MULTIPLE_CHOICE') return { field_id: answer.field_id, value: answer.option_ids };
  if (field?.type === 'CHOICE') return { field_id: answer.field_id, value: answer.option_ids[0] ?? null };
  return { field_id: answer.field_id, value: answer.value_number ?? answer.value_boolean ?? answer.value_text };
}

/** Fills the questions and answers of a row once its detail has loaded. */
export function withViewScoreDetail(assignment: EvaluationAssignmentReport, detail: ViewScoreDetailDto): EvaluationAssignmentReport {
  const fields = detail.fields.map(toReportField);
  const fieldOf = new Map(fields.map((field) => [field.id, field]));
  const responseOf = new Map(detail.responses.map((response) => [response.match_id, response]));
  return {
    ...assignment,
    fields,
    matches: assignment.matches.map((match) => {
      const response = responseOf.get(match.id);
      const latest = match.task.latest_response;
      if (!response || !latest) return match;
      return {
        ...match,
        task: {
          ...match.task,
          latest_response: {
            ...latest,
            id: response.id,
            attempt_no: response.attempt_no,
            answers: response.answers.map((answer) => toReportAnswer(answer, fieldOf.get(answer.field_id))),
          },
        },
      };
    }),
  };
}
