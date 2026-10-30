import { ACCENT } from '@/theme/accents';
import type {
  ReportAnswerDto,
  ReportAssignmentDto,
  ReportAssignmentStatusCode,
  ReportFacultyDto,
  ReportFieldDto,
  ReportMatchDto,
  ReportResponseDto,
  ReportResultDto,
  ReportTargetDto,
  ReportTargetType,
} from '@/models';

/**
 * Presentation helpers for the score report (My Scores, View Scores, Export,
 * Dashboard). Data comes from `useScoreReport` → `scoreReportService`.
 */

// Page-facing names for the report DTOs.
export type EvaluationAssignmentReport = ReportAssignmentDto;
export type AssignmentTargetReport = ReportTargetDto;
export type AssignmentMatchReport = ReportMatchDto;
export type EvaluationResponseReport = ReportResponseDto;
export type EvaluationResultReport = ReportResultDto;
export type ReportField = ReportFieldDto;
export type ReportAnswer = ReportAnswerDto;
export type AssignmentStatusCode = ReportAssignmentStatusCode;
export type TargetType = ReportTargetType;
export type EvaluationType = 'SELF' | 'PEER' | 'ADVISOR' | 'COMMITTEE';

export interface ReportTargetOption {
  entityId: string;
  type: TargetType;
  name: string;
  code: string;
  userId: string | null;
  memberUserIds: string[];
}

export const EVALUATION_TYPE_META: Record<EvaluationType, { label: string; color: string }> = {
  SELF: { label: 'ประเมินตนเอง', color: ACCENT.violet },
  PEER: { label: 'เพื่อนประเมิน', color: ACCENT.blue },
  ADVISOR: { label: 'อาจารย์ที่ปรึกษา', color: ACCENT.cyan },
  COMMITTEE: { label: 'คณะกรรมการ', color: ACCENT.green },
};

/** Label + colour for an evaluation type, with a neutral fallback for unknown codes. */
export function evaluationTypeMeta(type: string): { label: string; color: string } {
  return EVALUATION_TYPE_META[type as EvaluationType] ?? { label: type, color: ACCENT.slate };
}

export const ASSIGNMENT_STATUS_META: Record<AssignmentStatusCode, { label: string; color: string }> = {
  SCHEDULED: { label: 'ตั้งเวลาไว้', color: ACCENT.blue },
  ACTIVE: { label: 'กำลังดำเนินการ', color: ACCENT.green },
  CLOSED: { label: 'ปิดแล้ว', color: ACCENT.slate },
};

export const REPORT_EVALUATION_TYPES = Object.keys(EVALUATION_TYPE_META) as EvaluationType[];
export const REPORT_ASSIGNMENT_STATUSES = Object.keys(ASSIGNMENT_STATUS_META) as AssignmentStatusCode[];

export function isSubmitted(response: EvaluationResponseReport | null | undefined): response is EvaluationResponseReport {
  return response?.status.code === 'SUBMITTED';
}

export function resultStateFor(result: EvaluationResultReport | undefined, submitted: number, total: number) {
  if (result?.is_passed === true) return 'PASSED';
  if (result?.is_passed === false) return 'FAILED';
  if (submitted > 0 && submitted === total) return 'COMPLETED';
  if (submitted > 0) return 'PARTIAL';
  return 'PENDING';
}

/** Rich-text answers (textarea) arrive as HTML — show them as plain text. */
function plainText(value: string): string {
  if (!/<[a-z][\s\S]*>/i.test(value)) return value;
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

export function answerText(field: ReportField, value: ReportAnswer['value']): string {
  if (value == null || value === '') return 'ไม่ได้ตอบ';
  const label = (id: string) => field.options?.find((option) => option.id === id)?.label ?? id;
  if (Array.isArray(value)) return value.length ? value.map(label).join(', ') : 'ไม่ได้เลือก';
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่ใช่';
  if (field.type === 'CHOICE') return label(String(value));
  return plainText(String(value)) + (field.unit ? ' ' + field.unit : '');
}

/** Name to show for an evaluator — anonymous assignments never reveal who scored. */
export function evaluatorName(assignment: EvaluationAssignmentReport, match: AssignmentMatchReport, index: number): string {
  return assignment.is_anonymous || !match.evaluator.user.name ? `ผู้ประเมินคนที่ ${index + 1}` : match.evaluator.user.name;
}

/** "ปีการศึกษา / ภาค" label — "(โดยประมาณ)" when the nearest semester was used; "—" with no semesters. */
export function termLabel(assignment: EvaluationAssignmentReport): string {
  const term = assignment.term;
  if (!term) return '—';
  return `${term.academic_year} / ${term.semester}${term.is_estimated ? ' (โดยประมาณ)' : ''}`;
}

/** Distinct faculties of the assignments' courses, sorted by name. */
export function facultiesOf(assignments: EvaluationAssignmentReport[]): ReportFacultyDto[] {
  return Array.from(
    new Map(assignments.map((assignment) => [assignment.course.department.faculty.id, assignment.course.department.faculty])).values(),
  ).sort((a, b) => a.name.localeCompare(b.name, 'th'));
}

/** Distinct targets (a student or a group) across assignments. */
export function targetsOf(assignments: EvaluationAssignmentReport[]): ReportTargetOption[] {
  return Array.from(
    assignments.flatMap((assignment) => assignment.targets).reduce((map, target) => {
      if (!map.has(target.entity_id)) {
        map.set(target.entity_id, {
          entityId: target.entity_id,
          type: target.target_type,
          name: target.name,
          code: target.code,
          userId: target.user_id,
          memberUserIds: target.member_user_ids,
        });
      }
      return map;
    }, new Map<string, ReportTargetOption>()).values(),
  );
}

/**
 * Targets the signed-in user may see on My Scores: themselves and groups they
 * belong to. The API already scopes the data; this only orders it.
 */
export function targetsForUser(assignments: EvaluationAssignmentReport[], userId?: string): ReportTargetOption[] {
  return targetsOf(assignments)
    .filter((target) => !userId || target.userId === userId || target.memberUserIds.includes(userId))
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === 'STUDENT' ? -1 : 1;
      return a.name.localeCompare(b.name, 'th');
    });
}

export function assignmentsForTarget(assignments: EvaluationAssignmentReport[], entityId: string): EvaluationAssignmentReport[] {
  return assignments.filter((assignment) => assignment.targets.some((target) => target.entity_id === entityId));
}

export function targetInAssignment(assignment: EvaluationAssignmentReport, entityId: string): AssignmentTargetReport | undefined {
  return assignment.targets.find((target) => target.entity_id === entityId);
}
