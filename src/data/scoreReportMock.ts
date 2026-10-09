import { ACCENT } from '@/theme/accents';


/**
 * Mock read model for Dashboard and My Scores.
 *
 * The shape deliberately follows the current Prisma relations:
 * evaluation_assignments -> assignment_matches -> evaluation_tasks
 * -> evaluation_responses, while per-target summaries come from
 * evaluation_results. Replace this module with report API DTOs later without
 * changing the presentation logic in either page.
 */

export type EvaluationType = 'SELF' | 'PEER' | 'ADVISOR' | 'COMMITTEE';
export type TargetType = 'STUDENT' | 'GROUP';
export type AssignmentStatusCode = 'SCHEDULED' | 'ACTIVE' | 'CLOSED';
export type TaskStatusCode = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export interface StatusRef {
  id: string;
  code: string;
  name: string;
}

export interface FacultyRef {
  id: string;
  code: string;
  name: string;
}

export interface CourseRef {
  id: string;
  status_id: string;
  department_id: string;
  course_code: string;
  name: string;
  assessment_type: 'INDIVIDUAL' | 'GROUP' | 'BOTH';
  department: {
    id: string;
    faculty_id: string;
    code: string;
    name: string;
    faculty: FacultyRef;
  };
}

export interface UserRef {
  id: string;
  username: string;
  name: string;
  profile_url: string | null;
}

export interface AssignmentTargetReport {
  /** assignment_targets.id */
  id: string;
  assignment_id: string;
  target_type: TargetType;
  student_id: string | null;
  group_id: string | null;
  /** Stable entity id used to find the same student/group across assignments. */
  entity_id: string;
  name: string;
  code: string;
  user_id: string | null;
  member_user_ids: string[];
}

export interface ReportField {
  id: string;
  label: string;
  type: 'TEXT' | 'NUMBER' | 'CHOICE' | 'MULTIPLE_CHOICE' | 'BOOLEAN' | 'DATE' | 'DATETIME';
  unit?: string;
  options?: { id: string; label: string }[];
}

/** Report DTO joining response values with field and option metadata. */
export interface ReportAnswer {
  field_id: string;
  value: string | number | boolean | string[] | null;
}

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

export function answerText(field: ReportField, value: ReportAnswer['value']): string {
  if (value == null) return 'ไม่ได้ตอบ';
  const label = (id: string) => field.options?.find((option) => option.id === id)?.label ?? id;
  if (Array.isArray(value)) return value.length ? value.map(label).join(', ') : 'ไม่ได้เลือก';
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่ใช่';
  if (field.type === 'CHOICE') return label(String(value));
  return String(value) + (field.unit ? ' ' + field.unit : '');
}

export interface EvaluationResponseReport {
  /** evaluation_responses.id */
  id: string;
  status: StatusRef;
  evaluation_task_id: string;
  attempt_no: number;
  answers: ReportAnswer[];
  started_at: string | null;
  submitted_at: string | null;
  total_score: number | null;
  max_score: number | null;
  score_percent: number | null;
  is_passed: boolean | null;
}

export interface AssignmentMatchReport {
  /** assignment_matches.id */
  id: string;
  assignment_id: string;
  assignment_evaluator_id: string;
  assignment_target_id: string;
  evaluator: {
    id: string;
    assignment_id: string;
    user_id: string;
    user: UserRef;
  };
  task: {
    /** evaluation_tasks.id */
    id: string;
    status: StatusRef;
    assignment_match_id: string;
    started_at: string | null;
    completed_at: string | null;
    latest_response: EvaluationResponseReport | null;
  };
}

export interface EvaluationResultReport {
  /** evaluation_results.id */
  id: string;
  assignment_id: string;
  assignment_target_id: string;
  final_score: number | null;
  max_score: number | null;
  score_percent: number | null;
  evaluator_count: number;
  is_passed: boolean | null;
  calculated_at: string | null;
}

export interface EvaluationAssignmentReport {
  /** evaluation_assignments fields */
  id: string;
  status: StatusRef;
  form_version_id: string;
  has_scoring: boolean;
  fields: ReportField[];
  course_id: string;
  title: string;
  description: string;
  evaluation_type: EvaluationType;
  start_at: string;
  due_at: string;
  is_anonymous: boolean;
  can_resubmit: boolean;
  max_attempts: number;
  course: CourseRef;
  targets: AssignmentTargetReport[];
  matches: AssignmentMatchReport[];
  results: EvaluationResultReport[];
}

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

export const ASSIGNMENT_STATUS_META: Record<AssignmentStatusCode, { label: string; color: string }> = {
  SCHEDULED: { label: 'ตั้งเวลาไว้', color: ACCENT.blue },
  ACTIVE: { label: 'กำลังดำเนินการ', color: ACCENT.green },
  CLOSED: { label: 'ปิดแล้ว', color: ACCENT.slate },
};

const STATUS = {
  assignment: {
    SCHEDULED: { id: 'status-assignment-scheduled', code: 'SCHEDULED', name: 'ตั้งเวลาไว้' },
    ACTIVE: { id: 'status-assignment-active', code: 'ACTIVE', name: 'กำลังดำเนินการ' },
    CLOSED: { id: 'status-assignment-closed', code: 'CLOSED', name: 'ปิดแล้ว' },
  },
  task: {
    PENDING: { id: 'status-task-pending', code: 'PENDING', name: 'รอดำเนินการ' },
    IN_PROGRESS: { id: 'status-task-in-progress', code: 'IN_PROGRESS', name: 'กำลังประเมิน' },
    COMPLETED: { id: 'status-task-completed', code: 'COMPLETED', name: 'เสร็จสิ้น' },
  },
  response: {
    DRAFT: { id: 'status-response-draft', code: 'DRAFT', name: 'ฉบับร่าง' },
    SUBMITTED: { id: 'status-response-submitted', code: 'SUBMITTED', name: 'ส่งแล้ว' },
  },
} as const;

const FACULTIES: Record<string, FacultyRef> = {
  eng: { id: 'fac-eng', code: 'ENG', name: 'คณะวิศวกรรมศาสตร์' },
  biz: { id: 'fac-biz', code: 'BUS', name: 'คณะบริหารธุรกิจ' },
  sci: { id: 'fac-sci', code: 'SCI', name: 'คณะวิทยาศาสตร์' },
};

const DEPARTMENTS = {
  cpe: { id: 'dep-cpe', faculty_id: FACULTIES.eng.id, code: 'CPE', name: 'วิศวกรรมคอมพิวเตอร์', faculty: FACULTIES.eng },
  marketing: { id: 'dep-mkt', faculty_id: FACULTIES.biz.id, code: 'MKT', name: 'การตลาด', faculty: FACULTIES.biz },
  physics: { id: 'dep-phy', faculty_id: FACULTIES.sci.id, code: 'PHY', name: 'ฟิสิกส์', faculty: FACULTIES.sci },
};

const COURSE_STATUS_ID = 'status-course-active';
const COURSES: Record<string, CourseRef> = {
  SE402: { id: 'course-se402', status_id: COURSE_STATUS_ID, department_id: DEPARTMENTS.cpe.id, course_code: 'SE402', name: 'โครงงานวิศวกรรมซอฟต์แวร์', assessment_type: 'GROUP', department: DEPARTMENTS.cpe },
  CS310: { id: 'course-cs310', status_id: COURSE_STATUS_ID, department_id: DEPARTMENTS.cpe.id, course_code: 'CS310', name: 'ระบบฐานข้อมูล', assessment_type: 'INDIVIDUAL', department: DEPARTMENTS.cpe },
  CS499: { id: 'course-cs499', status_id: COURSE_STATUS_ID, department_id: DEPARTMENTS.cpe.id, course_code: 'CS499', name: 'โครงงานพิเศษ', assessment_type: 'GROUP', department: DEPARTMENTS.cpe },
  MK310: { id: 'course-mk310', status_id: COURSE_STATUS_ID, department_id: DEPARTMENTS.marketing.id, course_code: 'MK310', name: 'การวิจัยการตลาด', assessment_type: 'BOTH', department: DEPARTMENTS.marketing },
  PH150: { id: 'course-ph150', status_id: COURSE_STATUS_ID, department_id: DEPARTMENTS.physics.id, course_code: 'PH150', name: 'ฟิสิกส์ทั่วไป', assessment_type: 'INDIVIDUAL', department: DEPARTMENTS.physics },
};

const USERS: Record<string, UserRef> = {
  u01: { id: 'usr-66160237', username: '66160237', name: 'วนศาสตร์ เนียนทะศาสตร์', profile_url: null },
  u02: { id: 'usr-66160401', username: '66160401', name: 'ณัฐพงษ์ ศรีสาย', profile_url: null },
  u03: { id: 'usr-66160402', username: '66160402', name: 'พลอย ชัยพฤกษ์', profile_url: null },
  u04: { id: 'usr-66160403', username: '66160403', name: 'ธนกร ใจดี', profile_url: null },
  u05: { id: 'usr-66160404', username: '66160404', name: 'สุดา มีสุข', profile_url: null },
  teacher1: { id: 'usr-teacher-01', username: 'advisor01', name: 'อ.ดร.อนงค์ วัฒนา', profile_url: null },
  teacher2: { id: 'usr-teacher-02', username: 'committee01', name: 'ผศ.ดร.กิตติเศรษฐ์ เลาหง', profile_url: null },
  teacher3: { id: 'usr-teacher-03', username: 'committee02', name: 'อ.ประสิทธิ์ ทองดี', profile_url: null },
  teacher4: { id: 'usr-teacher-04', username: 'committee03', name: 'อ.มาลี สุขใจ', profile_url: null },
};

interface TargetSeed {
  entityId: string;
  type: TargetType;
  name: string;
  code: string;
  userId?: string;
  memberUserIds?: string[];
}

const TARGETS = {
  team5: { entityId: 'group-team-5', type: 'GROUP', name: 'ทีม T5 — Smart Campus', code: 'T5', memberUserIds: [USERS.u01.id, USERS.u03.id] },
  team3: { entityId: 'group-team-3', type: 'GROUP', name: 'ทีม T3 — Health Connect', code: 'T3', memberUserIds: [USERS.u02.id, USERS.u04.id] },
  team7: { entityId: 'group-team-7', type: 'GROUP', name: 'ทีม T7 — Green Logistics', code: 'T7', memberUserIds: [USERS.u05.id] },
  student1: { entityId: 'student-66160237', type: 'STUDENT', name: USERS.u01.name, code: '66160237', userId: USERS.u01.id },
  student2: { entityId: 'student-66160401', type: 'STUDENT', name: USERS.u02.name, code: '66160401', userId: USERS.u02.id },
  student3: { entityId: 'student-66160402', type: 'STUDENT', name: USERS.u03.name, code: '66160402', userId: USERS.u03.id },
  student4: { entityId: 'student-66160403', type: 'STUDENT', name: USERS.u04.name, code: '66160403', userId: USERS.u04.id },
  student5: { entityId: 'student-66160404', type: 'STUDENT', name: USERS.u05.name, code: '66160404', userId: USERS.u05.id },
} satisfies Record<string, TargetSeed>;

interface AssignmentSeed {
  id: string;
  status: AssignmentStatusCode;
  course: keyof typeof COURSES;
  title: string;
  description: string;
  evaluationType: EvaluationType;
  startAt: string;
  dueAt: string;
  anonymous?: boolean;
  qualitative?: boolean;
  submitted?: boolean[];
  evaluators: UserRef[];
  targets: TargetSeed[];
  /** Row-major scores; submission flags can independently represent unscored responses. */
  scores: Array<number | null>;
}

const isoAt = (date: string, hour = 9) => `${date}T${String(hour).padStart(2, '0')}:00:00+07:00`;

function addDays(iso: string, days: number, hour = 14): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour - 7, 0, 0, 0);
  return date.toISOString();
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function buildAssignment(seed: AssignmentSeed): EvaluationAssignmentReport {
  const course = COURSES[seed.course];
  const startAt = isoAt(seed.startAt);
  const dueAt = isoAt(seed.dueAt, 23);
  const targets: AssignmentTargetReport[] = seed.targets.map((target) => ({
    id: `${seed.id}-target-${target.entityId}`,
    assignment_id: seed.id,
    target_type: target.type,
    student_id: target.type === 'STUDENT' ? target.entityId : null,
    group_id: target.type === 'GROUP' ? target.entityId : null,
    entity_id: target.entityId,
    name: target.name,
    code: target.code,
    user_id: target.userId ?? null,
    member_user_ids: target.memberUserIds ?? [],
  }));

  const matches: AssignmentMatchReport[] = [];
  let scoreIndex = 0;
  seed.evaluators.forEach((user, evaluatorIndex) => {
    targets.forEach((target, targetIndex) => {
      const score = seed.scores[scoreIndex] ?? null;
      const matchId = `${seed.id}-match-${evaluatorIndex + 1}-${targetIndex + 1}`;
      const taskId = `${seed.id}-task-${evaluatorIndex + 1}-${targetIndex + 1}`;
      const submitted = seed.submitted?.[scoreIndex] ?? score != null;
      const submittedAt = submitted ? addDays(startAt, 2 + scoreIndex * 3) : null;
      const inProgress = !submitted && scoreIndex % 3 === 0 && seed.status === 'ACTIVE';
      matches.push({
        id: matchId,
        assignment_id: seed.id,
        assignment_evaluator_id: `${seed.id}-evaluator-${evaluatorIndex + 1}`,
        assignment_target_id: target.id,
        evaluator: {
          id: `${seed.id}-evaluator-${evaluatorIndex + 1}`,
          assignment_id: seed.id,
          user_id: user.id,
          user,
        },
        task: {
          id: taskId,
          status: submitted ? STATUS.task.COMPLETED : inProgress ? STATUS.task.IN_PROGRESS : STATUS.task.PENDING,
          assignment_match_id: matchId,
          started_at: submitted || inProgress ? addDays(startAt, 1 + scoreIndex * 2, 10) : null,
          completed_at: submittedAt,
          latest_response: !submitted ? null : {
            id: `${taskId}-response-1`,
            status: STATUS.response.SUBMITTED,
            evaluation_task_id: taskId,
            attempt_no: 1,
            answers: [
              { field_id: 'feedback', value: evaluatorIndex % 2 ? 'ควรอธิบายขั้นตอนและเพิ่มหลักฐานประกอบให้ชัดเจน' : 'สื่อสารได้ชัดเจน และรับผิดชอบงานที่ได้รับมอบหมาย' },
              { field_id: 'strengths', value: evaluatorIndex % 2 ? ['teamwork'] : ['communication', 'teamwork'] },
              { field_id: 'hours', value: evaluatorIndex === 0 ? 0 : 6 },
            ],
            started_at: addDays(startAt, 1 + scoreIndex * 2, 10),
            submitted_at: submittedAt,
            total_score: score,
            max_score: seed.qualitative ? null : 100,
            score_percent: score,
            is_passed: score == null ? null : score >= 60,
          },
        },
      });
      scoreIndex += 1;
    });
  });

  const results: EvaluationResultReport[] = targets.flatMap((target) => {
    const targetMatches = matches.filter((match) => match.assignment_target_id === target.id);
    const submitted = targetMatches.flatMap((match) => {
      const score = match.task.latest_response?.score_percent;
      return score == null ? [] : [score];
    });
    const submittedCount = targetMatches.filter((match) => isSubmitted(match.task.latest_response)).length;
    if (submittedCount === 0) return [];
    const percent = submitted.length ? Math.round(mean(submitted) * 100) / 100 : null;
    const calculatedAt = targetMatches
      .map((match) => match.task.latest_response?.submitted_at)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? null;
    return [{
      id: `${seed.id}-result-${target.entity_id}`,
      assignment_id: seed.id,
      assignment_target_id: target.id,
      final_score: percent,
      max_score: seed.qualitative ? null : 100,
      score_percent: percent,
      evaluator_count: submittedCount,
      is_passed: percent == null ? null : percent >= 60,
      calculated_at: calculatedAt,
    }];
  });

  return {
    id: seed.id,
    status: STATUS.assignment[seed.status],
    form_version_id: `form-version-${seed.id}`,
    has_scoring: !seed.qualitative,
    fields: [
      { id: 'feedback', label: 'ข้อเสนอแนะ', type: 'TEXT' },
      { id: 'strengths', label: 'จุดเด่นที่พบ', type: 'MULTIPLE_CHOICE', options: [{ id: 'communication', label: 'การสื่อสาร' }, { id: 'teamwork', label: 'การทำงานร่วมกัน' }, { id: 'planning', label: 'การวางแผน' }] },
      { id: 'hours', label: 'เวลาที่ทำงานร่วมกัน', type: 'NUMBER', unit: 'ชั่วโมง' },
    ],
    course_id: course.id,
    title: seed.title,
    description: seed.description,
    evaluation_type: seed.evaluationType,
    start_at: startAt,
    due_at: dueAt,
    is_anonymous: seed.anonymous ?? false,
    can_resubmit: false,
    max_attempts: 1,
    course,
    targets,
    matches,
    results,
  };
}

export const REPORT_NOW = new Date('2026-08-24T14:30:00+07:00');

export const REPORT_ASSIGNMENTS: EvaluationAssignmentReport[] = [
  buildAssignment({
    id: 'assignment-feedback', status: 'ACTIVE', course: 'CS310', title: 'สะท้อนผลการทำงานร่วมกัน (ไม่มีคะแนน)',
    description: 'รวบรวมข้อเสนอแนะและจุดเด่นโดยไม่คิดคะแนน', evaluationType: 'PEER', anonymous: true, qualitative: true,
    startAt: '2026-08-01', dueAt: '2026-08-30', evaluators: [USERS.u03, USERS.u04],
    targets: [TARGETS.student1, TARGETS.student2], scores: [null, null, null, null], submitted: [true, true, true, false],
  }),
  buildAssignment({
    id: 'assignment-se402-final', status: 'CLOSED', course: 'SE402', title: 'นำเสนอความก้าวหน้าโครงงาน รอบปลายภาค',
    description: 'คณะกรรมการประเมินผลงาน การนำเสนอ และการตอบคำถาม', evaluationType: 'COMMITTEE',
    startAt: '2026-06-02', dueAt: '2026-06-28', evaluators: [USERS.teacher1, USERS.teacher2, USERS.teacher3],
    targets: [TARGETS.team5, TARGETS.team3], scores: [88, 74, 84, 78, 91, 81],
  }),
  buildAssignment({
    id: 'assignment-cs310-peer', status: 'ACTIVE', course: 'CS310', title: 'เพื่อนประเมินการออกแบบฐานข้อมูล',
    description: 'ประเมินการออกแบบ ER Diagram และความถูกต้องของ normalization', evaluationType: 'PEER', anonymous: true,
    startAt: '2026-07-15', dueAt: '2026-08-30', evaluators: [USERS.u02, USERS.u03, USERS.u04, USERS.u05],
    targets: [TARGETS.student1, TARGETS.student2], scores: [82, 76, 79, null, 88, 72, null, 80],
  }),
  buildAssignment({
    id: 'assignment-cs499-advisor', status: 'ACTIVE', course: 'CS499', title: 'ติดตามความก้าวหน้าโครงงานพิเศษ',
    description: 'อาจารย์ที่ปรึกษาประเมินความก้าวหน้าและการบริหารความเสี่ยง', evaluationType: 'ADVISOR',
    startAt: '2026-08-01', dueAt: '2026-08-20', evaluators: [USERS.teacher1, USERS.teacher2],
    targets: [TARGETS.team5, TARGETS.team7], scores: [72, 68, null, 75],
  }),
  buildAssignment({
    id: 'assignment-mk310-self', status: 'ACTIVE', course: 'MK310', title: 'สะท้อนผลการทำงานรายบุคคล',
    description: 'ผู้เรียนประเมินตนเองจากบทบาทและหลักฐานการทำงานในโครงการ', evaluationType: 'SELF',
    startAt: '2026-08-18', dueAt: '2026-09-05', evaluators: [USERS.u03, USERS.u05],
    targets: [TARGETS.student3, TARGETS.student5], scores: [null, 86, null, null],
  }),
  buildAssignment({
    id: 'assignment-ph150-lab', status: 'ACTIVE', course: 'PH150', title: 'ประเมินทักษะปฏิบัติการทดลอง',
    description: 'ประเมินการเตรียมอุปกรณ์ การเก็บข้อมูล และความปลอดภัยในห้องทดลอง', evaluationType: 'COMMITTEE',
    startAt: '2026-08-10', dueAt: '2026-08-26', evaluators: [USERS.teacher3, USERS.teacher4],
    targets: [TARGETS.student4, TARGETS.student5], scores: [71, null, 77, null],
  }),
  buildAssignment({
    id: 'assignment-se402-peer', status: 'SCHEDULED', course: 'SE402', title: 'ประเมินการทำงานร่วมกันภายในทีม',
    description: 'สมาชิกสะท้อนการสื่อสาร ความรับผิดชอบ และการสนับสนุนทีม', evaluationType: 'PEER', anonymous: true,
    startAt: '2026-09-01', dueAt: '2026-09-15', evaluators: [USERS.u01, USERS.u03, USERS.u04],
    targets: [TARGETS.student1, TARGETS.student3, TARGETS.student4], scores: [null, null, null, null, null, null, null, null, null],
  }),
];

export const REPORT_FACULTIES = Object.values(FACULTIES);
export const REPORT_EVALUATION_TYPES = Object.keys(EVALUATION_TYPE_META) as EvaluationType[];
export const REPORT_ASSIGNMENT_STATUSES = Object.keys(ASSIGNMENT_STATUS_META) as AssignmentStatusCode[];

export const REPORT_TARGETS: ReportTargetOption[] = Array.from(
  REPORT_ASSIGNMENTS.flatMap((assignment) => assignment.targets).reduce((map, target) => {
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
).sort((a, b) => a.name.localeCompare(b.name, 'th'));

export const MOCK_SIGNED_IN_USER_ID = 'usr-66160237';

/**
 * Targets visible on the personal score page. In production the API must apply
 * the same rule server-side; hiding options in the UI is not an authorization
 * boundary. The fallback identity keeps this static mock useful when the
 * authenticated seed user is not part of the report fixture.
 */
export function targetsForUser(userId?: string): ReportTargetOption[] {
  const scopedUserId = REPORT_TARGETS.some(
    (target) => target.userId === userId || (userId != null && target.memberUserIds.includes(userId)),
  )
    ? userId
    : MOCK_SIGNED_IN_USER_ID;

  return REPORT_TARGETS.filter(
    (target) => target.userId === scopedUserId || (scopedUserId != null && target.memberUserIds.includes(scopedUserId)),
  ).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'STUDENT' ? -1 : 1;
    return a.name.localeCompare(b.name, 'th');
  });
}

export function targetForUser(userId?: string): ReportTargetOption | undefined {
  return targetsForUser(userId)[0];
}

export function assignmentsForTarget(entityId: string): EvaluationAssignmentReport[] {
  return REPORT_ASSIGNMENTS.filter((assignment) => assignment.targets.some((target) => target.entity_id === entityId));
}

export function targetInAssignment(assignment: EvaluationAssignmentReport, entityId: string): AssignmentTargetReport | undefined {
  return assignment.targets.find((target) => target.entity_id === entityId);
}
