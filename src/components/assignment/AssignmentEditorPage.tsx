'use client';

import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Box,
  ButtonBase,
  Card,
  CardContent,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import DatePickerField from '@/components/common/DatePickerField';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import RuleIcon from '@mui/icons-material/Rule';
import GroupsIcon from '@mui/icons-material/Groups';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import LinkIcon from '@mui/icons-material/Link';
import PageHeader from '@/components/common/PageHeader';
import SectionHeader from '@/components/common/SectionHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import FormActionBar from '@/components/common/FormActionBar';
import InlineAlert from '@/components/common/InlineAlert';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import { confirmLeave } from '@/utils/confirmLeave';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard, RADIUS } from '@/theme/surfaces';
import {
  EVAL_TYPE_META,
  type EvalType,
  type EvaluatorSplit,
} from '@/data/formManagement';
import { fieldHelperSx, fieldLabelSx, formulaLabelOf, serverDate, thaiLongDate } from '@/components/assignment/formKit';
import { EditorSummary } from '@/components/assignment/EditorSideNav';
import BuilderWorkflowGuide from '@/components/form-management/builder/BuilderWorkflowGuide';
import { TYPE_ICON } from '@/components/assignment/AssignmentCard';
import { STEP_META } from '@/components/assignment/AssignmentStepper';
import WizardNotice from '@/components/assignment/WizardNotice';
import AssignmentPeoplePicker, { type PeoplePickerQuery, type PeoplePickerRow } from '@/components/assignment/AssignmentPeoplePicker';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';

import AssignmentSettings, { DEFAULT_ASSIGNMENT_SETTINGS, validAssignmentSettings, type AssignmentSettingsValue } from '@/components/assignment/AssignmentSettings';

import CoursePicker from '@/components/assignment/CoursePicker';
import SeriesPicker, { EMPTY_SERIES_LINK, seriesLinkFromAssignment, seriesLinkPayload, useCourseSeries, validSeriesLink, type SeriesLinkValue } from '@/components/assignment/SeriesPicker';
import { useAssignmentCourses } from '@/components/assignment/useAssignmentCourses';
import { useAssignmentForms } from '@/components/assignment/useAssignmentForms';
import { listEvaluatorCandidates, listTargetCandidates } from '@/services/evaluatorAssignmentService';
import { create as createAssignment, update as updateAssignment } from '@/services/evaluatorAssignmentService';
import type { AssignmentTargetType, CreateEvaluatorAssignmentInput, EvaluatorAssignmentDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { SCORING_MODE_META } from '@/components/form-management/rubric/rubricConfig';
import { CATEGORY_COLORS } from '@/config';
import UserAvatar from '@/components/common/UserAvatar';

export interface AssignmentDraft extends AssignmentSettingsValue {
  description: string;
  type: EvalType;
  course_id: string | null;
  title: string;
  formId: string;
  rubricId: string;
  /** users.id ของผู้ประเมิน */
  evaluators: string[];
  /** ผู้ถูกประเมินในรูป `student:<id>` หรือ `group:<id>` */
  targets: string[];
  /** เปิดใช้เมื่อผู้ประเมินแบ่งหัวข้อกัน (แต่ละคนดูแลหัวข้อของตัวเอง ไม่ทับกัน) */
  splitByTopic: boolean;
  /** map จาก id ของหัวข้อ (เกณฑ์) → users.id ของผู้ประเมินที่ดูแลหัวข้อนั้น (ใช้ id เพราะหลายหัวข้ออาจชื่อซ้ำกัน) */
  topicOwner: Record<string, string>;
  /** การแบ่งหัวข้อที่โหลดจากเซิร์ฟเวอร์ (ชื่อหัวข้อ → ผู้ประเมินตามลำดับ) จับคู่กับ id เมื่อรูบริกโหลดแล้ว */
  topicOwnerByLabel?: Record<string, string[]>;
  assignedDate: Date | null;
  dueDate: Date | null;
  /** ชุดการประเมินหลายครั้งที่งานนี้สังกัด */
  series: SeriesLinkValue;
}

/** ค่าเริ่มต้นของฟอร์มเมื่อสร้างการมอบหมายใหม่ */
export const EMPTY_ASSIGNMENT_DRAFT: AssignmentDraft = {
  ...DEFAULT_ASSIGNMENT_SETTINGS,
  description: '',
  type: 'committee',
  course_id: '',
  title: '',
  formId: '',
  rubricId: '',
  evaluators: [],
  targets: [],
  splitByTopic: false,
  topicOwner: {},
  assignedDate: null,
  dueDate: null,
  series: EMPTY_SERIES_LINK,
};

/** แปลงการมอบหมายจาก API → ค่าเริ่มต้นของฟอร์ม */
export function assignmentToDraft(a: EvaluatorAssignmentDto): AssignmentDraft {
  return {
    is_anonymous: a.is_anonymous,
    can_resubmit: a.can_resubmit,
    max_attempts: a.can_resubmit ? a.max_attempts : 1,
    description: a.description ?? '',
    type: a.evaluation_type,
    course_id: a.course.id,
    series: seriesLinkFromAssignment(a),
    title: a.title,
    formId: a.form.id,
    rubricId: a.rubric?.id ?? '',
    evaluators: a.evaluators.map((e) => e.id),
    targets: a.targets.map((t) => `${t.type}:${t.id}`),
    splitByTopic: a.topic_split.length > 0,
    topicOwner: {},
    topicOwnerByLabel: a.topic_split.reduce<Record<string, string[]>>((acc, split) => {
      split.topics.forEach((topic) => {
        (acc[topic] ??= []).push(split.evaluator_user_id);
      });
      return acc;
    }, {}),
    assignedDate: serverDate(a.start_at),
    dueDate: serverDate(a.due_at),
  };
}

export type AssignmentEditorPageProps =
  | { mode: 'add'; initialDraft: AssignmentDraft; returnedFormId?: string | null }
  | { mode: 'edit'; initialDraft: AssignmentDraft; assignment: EvaluatorAssignmentDto };

/**
 * ฟอร์มมอบหมายงานประเมิน (wizard) ที่ใช้ร่วมกันระหว่างหน้าเพิ่มและหน้าแก้ไข
 * หน้า add/edit ส่งแค่โหมดและค่าเริ่มต้นเข้ามา
 */
export default function AssignmentEditorPage(props: AssignmentEditorPageProps) {
  const { mode, initialDraft } = props;
  const assignment = props.mode === 'edit' ? props.assignment : null;
  // กลับมาจากการสร้างแบบฟอร์มใหม่ (?formId=) — เลือกแบบฟอร์มนั้นไว้ให้
  const returnedFormId = props.mode === 'add' ? props.returnedFormId ?? null : null;
  const router = useRouter();
  const back = () => router.push('/evaluation/assignment');

  const leave = async () => {
    if (await confirmLeave(dirty)) back();
  };

  const save = async (input: CreateEvaluatorAssignmentInput) => {
    const confirmed = assignment
      ? await alert.confirm(
        'ยืนยันการแก้ไข?',
        assignment.submitted_count > 0
          ? `มีผู้ประเมินส่งแล้ว ${assignment.submitted_count} งาน ระบบจะคิดผลคะแนนใหม่ตามผู้ประเมิน ผู้ถูกประเมิน และหัวข้อที่แก้ไข คะแนนของผู้ที่ถูกนำออกหรือหัวข้อที่ย้ายออกจะไม่ถูกนับ บันทึก “${input.title}” ใช่หรือไม่`
          : `บันทึกการเปลี่ยนแปลงของ “${input.title}” ใช่หรือไม่`,
        { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: assignment.submitted_count > 0 ? 'warning' : 'success' },
      )
      : await alert.confirm(
        'ยืนยันการมอบหมาย?',
        `สร้างการมอบหมาย “${input.title}” จำนวน ${input.evaluator_user_ids.length * input.targets.length} งาน ใช่หรือไม่`,
        { confirmText: 'สร้าง', cancelText: 'ยกเลิก', icon: 'success' },
      );
    if (!confirmed) return;

    // ล็อกหน้าจอด้วย overlay กลางระหว่างส่งข้อมูล (ปิดเองก่อนแสดงผลลัพธ์)
    setSaving(true);
    let failure: unknown = null;
    try {
      if (assignment) await pageLoading.run(() => updateAssignment(assignment.id, input), PAGE_LOADING.save);
      else await pageLoading.run(() => createAssignment(input), PAGE_LOADING.create);
    } catch (error) {
      failure = error;
    } finally {
      setSaving(false);
    }

    if (failure) {
      if (assignment) await alert.error('แก้ไขไม่สำเร็จ', errorMessage(failure, 'แก้ไขการมอบหมายไม่สำเร็จ'));
      else await alert.error('สร้างการมอบหมายไม่สำเร็จ', errorMessage(failure, 'สร้างการมอบหมายไม่สำเร็จ'));
      return;
    }
    if (assignment) await alert.success('แก้ไขสำเร็จ', `บันทึกการเปลี่ยนแปลง “${input.title}” เรียบร้อยแล้ว`);
    else await alert.success('สร้างการมอบหมายสำเร็จ', `เพิ่ม “${input.title}” เรียบร้อยแล้ว`);
    back();
  };

  const [step, setStepState] = React.useState(0);
  // ขั้นที่เคยเปิดแล้ว — ขั้นที่ยังไม่เคยเปิดจะไม่ขึ้นว่ากรอกครบ แม้ค่าเริ่มต้นจะผ่านเงื่อนไข (หน้าแก้ไขถือว่าเปิดครบแล้ว)
  const [visited, setVisited] = React.useState<number[]>(() => (props.mode === 'edit' ? [0, 1, 2, 3] : [0]));
  const setStep = (next: number | ((current: number) => number)) => {
    const value = typeof next === 'function' ? next(step) : next;
    setStepState(value);
    setVisited((list) => (list.includes(value) ? list : [...list, value]));
  };
  const [saving, setSaving] = React.useState(false);

  // กติกาการแก้ไขหลังปล่อยงาน (ตรงกับที่ server ตรวจใน update)
  const [openedAt] = React.useState(() => Date.now());
  const startedAlready = Boolean(assignment && serverDate(assignment.start_at).getTime() <= openedAt);
  const lockStructure = Boolean(assignment && assignment.submitted_count > 0);
  const LOCK_HINT = 'แก้ไขไม่ได้ เพราะมีผู้ประเมินส่งงานแล้ว';
  const submittedOf = (kind: 'evaluators' | 'targets', key: string) =>
    kind === 'evaluators'
      ? assignment?.evaluators.find((e) => e.id === key)?.submitted_count ?? 0
      : assignment?.targets.find((t) => `${t.type}:${t.id}` === key)?.submitted_count ?? 0;

  // เอาคนที่ส่งงานแล้วออก -> ยืนยันก่อน เพราะคะแนนของคนนั้นจะไม่ถูกนับ
  const changePeople = async (kind: 'evaluators' | 'targets', next: string[]) => {
    const removed = draft[kind].filter((key) => !next.includes(key) && submittedOf(kind, key) > 0);
    if (removed.length) {
      const ok = await alert.confirm(
        kind === 'evaluators' ? 'นำผู้ประเมินที่ส่งงานแล้วออก?' : 'นำผู้ถูกประเมินที่มีผลแล้วออก?',
        kind === 'evaluators'
          ? 'ผู้ประเมินคนนี้ส่งงานแล้ว เมื่อบันทึก คะแนนที่ให้ไว้จะไม่ถูกนับในผลรวม'
          : 'ผู้ถูกประเมินนี้มีงานที่ส่งแล้ว เมื่อบันทึก ผลคะแนนของรายนี้จะถูกปิด',
        { confirmText: 'นำออก', cancelText: 'ยกเลิก', danger: true, icon: 'warning' },
      );
      if (!ok) return;
    }
    set(kind, next);
  };
  const [draft, setDraft] = React.useState<AssignmentDraft>(initialDraft);
  // มีการแก้ไขที่ยังไม่บันทึก ใช้เลือกข้อความยืนยันตอนออกจากหน้า
  const dirty = JSON.stringify(draft) !== JSON.stringify(initialDraft);
  const initialSeries = React.useMemo(() => (assignment ? seriesLinkFromAssignment(assignment) : undefined), [assignment]);

  const set = <K extends keyof AssignmentDraft>(key: K, value: AssignmentDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const { courses, loading: coursesLoading, error: coursesError, retry: retryCourses } = useAssignmentCourses();
  const { forms, loading: formsLoading } = useAssignmentForms();
  const selectedCourse = courses.find((course) => course.id === draft.course_id);
  const { series: courseSeries, loading: seriesLoading, reload: reloadSeries } = useCourseSeries(draft.course_id || null);
  const selectedSeries = courseSeries.find((item) => item.id === draft.series.seriesId);
  const form = forms.find((f) => f.id === draft.formId);
  const rubricOptions = form?.rubrics ?? [];
  const rubric = rubricOptions.find((r) => r.id === draft.rubricId);
  const mappedCriteria = rubric ? rubric.criteria.filter((c) => c.field_id).length : 0;
  const generated = draft.evaluators.length * draft.targets.length;
  const activeStepMeta = STEP_META[step];
  // แสดงข้อผิดพลาดเฉพาะเมื่อกรอกครบทั้งสองช่องแล้วแต่ลำดับผิด ช่องว่างรอให้ผู้ใช้กรอกเอง
  const orderInvalid = Boolean(draft.assignedDate && draft.dueDate && draft.dueDate.getTime() <= draft.assignedDate.getTime());
  const scheduleValid =
    draft.assignedDate != null &&
    draft.dueDate != null &&
    draft.dueDate.getTime() > draft.assignedDate.getTime();

  // ตัวเลือกผู้ประเมิน / ผู้ถูกประเมินของรายวิชาที่เลือก
  // ชื่อของคนที่เคยเห็นในตาราง (ตารางโหลดทีละหน้า) ตั้งต้นจากการมอบหมายเดิมตอนแก้ไข
  const [seenNames, setSeenNames] = React.useState<Record<string, string>>({});
  const rememberNames = React.useCallback((rows: PeoplePickerRow[]) => {
    setSeenNames((current) => (rows.every((row) => current[row.key] === row.name)
      ? current
      : { ...current, ...Object.fromEntries(rows.map((row) => [row.key, row.name])) }));
  }, []);
  const evaluatorName = (id: string) =>
    seenNames[id] ?? assignment?.evaluators.find((e) => e.id === id)?.name ?? id;
  const courseId = draft.course_id ?? '';
  const fetchEvaluators = async (query: PeoplePickerQuery) => {
    const page = await listEvaluatorCandidates({ course_id: courseId, ...query });
    return { total_count: page.total_count, items: page.items.map((user) => ({ key: user.id, name: user.name, profileUrl: user.profile_url, typeCode: user.user_type?.code, typeLabel: user.user_type?.name })) };
  };
  const fetchTargets = async ({ kind, ...query }: PeoplePickerQuery) => {
    const page = await listTargetCandidates({ course_id: courseId, ...query, ...(kind ? { type: kind as AssignmentTargetType } : {}) });
    return {
      total_count: page.total_count,
      items: page.items.map((target) => ({
        key: `${target.type}:${target.id}`,
        name: target.name,
        profileUrl: target.profile_url,
        sub: target.code,
        kind: target.type === 'group' ? 'กลุ่ม' : target.type === 'user' ? 'บุคคล' : 'นักศึกษา',
        typeCode: target.user_type?.code,
        typeLabel: target.user_type?.name,
        color: target.type === 'group' ? CATEGORY_COLORS.group : undefined,
      })),
    };
  };

  // หัวข้อให้คะแนน = เกณฑ์ในรูบริกที่เลือก
  const criteria = rubric?.criteria ?? [];
  // ชื่อหัวข้อสำหรับแสดงผล ใส่ลำดับนำหน้าเพราะหลายหัวข้ออาจชื่อซ้ำกัน
  const topicLabel = (id: string) => {
    const index = criteria.findIndex((c) => c.id === id);
    return index < 0 ? id : `${index + 1}. ${criteria[index].label}`;
  };
  // ผู้รับผิดชอบแต่ละหัวข้อ (key = id) ตอนแก้ไขเซิร์ฟเวอร์ส่งมาเป็นชื่อหัวข้อ จึงจับคู่ตามลำดับหัวข้อที่ชื่อซ้ำกัน
  const topicOwner: Record<string, string> = {};
  const labelQueues = new Map(Object.entries(draft.topicOwnerByLabel ?? {}).map(([label, owners]) => [label, [...owners]]));
  criteria.forEach((c) => {
    const owner = labelQueues.get(c.label)?.shift();
    if (owner) topicOwner[c.id] = owner;
  });
  Object.assign(topicOwner, draft.topicOwner);
  // ทุกหัวข้อถูกมอบให้ผู้ประเมินที่ยังอยู่ในรายชื่อครบหรือยัง
  const allTopicsOwned =
    criteria.length > 0 &&
    criteria.every((c) => topicOwner[c.id] && draft.evaluators.includes(topicOwner[c.id]));
  // สรุปการแบ่งตามผู้ประเมิน (ไม่ทับกัน) — ตัดผู้ที่ไม่ได้หัวข้อออก
  const splitPreview: EvaluatorSplit[] = draft.evaluators
    .map((ev) => ({
      evaluator: ev,
      topics: criteria.filter((c) => topicOwner[c.id] === ev).map((c) => c.id),
    }))
    .filter((s) => s.topics.length > 0);

  const stepValid = [
    Boolean(draft.formId && draft.rubricId && draft.title.trim() && selectedCourse && !coursesLoading && !coursesError) && validSeriesLink(draft.series, selectedSeries),
    draft.evaluators.length > 0 && draft.targets.length > 0,
    lockStructure || !draft.splitByTopic || allTopicsOwned,
    scheduleValid && validAssignmentSettings(draft),
  ];

  // เมื่อเปลี่ยนรายวิชา รายชื่อผู้ประเมิน / ผู้ถูกประเมินเปลี่ยนตาม จึงล้างที่เลือกไว้
  const chooseCourse = (courseId: string) =>
    setDraft((d) => ({ ...d, course_id: courseId, evaluators: [], targets: [], topicOwner: {}, topicOwnerByLabel: undefined, series: EMPTY_SERIES_LINK }));

  // เมื่อเปลี่ยนแบบฟอร์ม ให้เลือกเกณฑ์แรกของแบบฟอร์มนั้นเป็นค่าเริ่มต้น และล้างการแบ่งหัวข้อเดิม
  const chooseForm = (formId: string) => {
    const rubrics = forms.find((f) => f.id === formId)?.rubrics ?? [];
    setDraft((d) => ({ ...d, formId, rubricId: rubrics[0]?.id ?? '', topicOwner: {}, topicOwnerByLabel: undefined }));
  };

  const pickedReturnedForm = React.useRef(false);
  React.useEffect(() => {
    if (pickedReturnedForm.current || !returnedFormId || !forms.some((f) => f.id === returnedFormId)) return;
    pickedReturnedForm.current = true;
    const rubrics = forms.find((f) => f.id === returnedFormId)?.rubrics ?? [];
    setDraft((d) => ({ ...d, formId: returnedFormId, rubricId: rubrics[0]?.id ?? '', topicOwner: {}, topicOwnerByLabel: undefined }));
  }, [forms, returnedFormId]);

  // มอบหัวข้อให้ผู้ประเมินแบบวนรอบให้เท่า ๆ กัน
  const autoDistribute = () => {
    if (draft.evaluators.length === 0) return;
    const map: Record<string, string> = {};
    criteria.forEach((c, i) => {
      map[c.id] = draft.evaluators[i % draft.evaluators.length];
    });
    setDraft((d) => ({ ...d, topicOwner: map, topicOwnerByLabel: undefined }));
  };

  const setTopicOwner = (criterionId: string, evaluator: string) =>
    setDraft((d) => ({ ...d, topicOwner: { ...topicOwner, ...d.topicOwner, [criterionId]: evaluator }, topicOwnerByLabel: undefined }));

  // ขั้นแบ่งหัวข้อ: ผู้ประเมินที่ไม่ได้รับหัวข้อจะให้คะแนนได้ทุกหัวข้อ — เตือนก่อน แต่ไปต่อได้
  const goNext = async () => {
    if (step === 2 && draft.splitByTopic && !lockStructure) {
      const unassigned = draft.evaluators.filter((ev) => !splitPreview.some((s) => s.evaluator === ev));
      if (unassigned.length > 0) {
        const names = unassigned.map(evaluatorName).join(', ');
        const proceed = await alert.confirm(
          criteria.length < draft.evaluators.length
            ? 'หัวข้อการประเมินน้อยกว่าผู้ประเมิน'
            : 'ยังมีผู้ประเมินที่ไม่ได้รับหัวข้อ',
          criteria.length < draft.evaluators.length
            ? `มีหัวข้อการประเมิน ${criteria.length} หัวข้อ แต่มีผู้ประเมิน ${draft.evaluators.length} คน ผู้ประเมินที่ไม่ได้รับหัวข้อ (${names}) จะให้คะแนนได้ทุกหัวข้อ ส่วนผู้ที่ได้รับหัวข้อจะเห็นเฉพาะหัวข้อของตัวเอง ต้องการไปต่อหรือไม่`
            : `ผู้ประเมินที่ยังไม่ได้รับหัวข้อ (${names}) จะให้คะแนนได้ทุกหัวข้อ ส่วนผู้ที่ได้รับหัวข้อจะเห็นเฉพาะหัวข้อของตัวเอง ต้องการไปต่อหรือไม่`,
          { confirmText: 'ไปต่อ', cancelText: 'กลับไปแก้ไข', icon: 'warning' },
        );
        if (!proceed) return;
      }
    }
    setStep((s) => s + 1);
  };

  const handleSave = async () => {
    if (!stepValid.every(Boolean) || generated === 0 || !selectedCourse || !form || !rubric) return;
    await save({
      title: draft.title.trim(),
      description: draft.description.trim(),
      is_anonymous: draft.is_anonymous,
      can_resubmit: draft.can_resubmit,
      max_attempts: draft.can_resubmit ? draft.max_attempts : 1,
      form_version_id: form.form_version_id,
      rubric_id: rubric.id,
      evaluation_type: draft.type,
      course_id: selectedCourse.id,
      ...seriesLinkPayload(draft.series),
      evaluator_user_ids: draft.evaluators,
      targets: draft.targets.map((key) => {
        const [type, id] = key.split(':');
        return { type: type as AssignmentTargetType, id };
      }),
      start_at: draft.assignedDate?.toISOString() ?? '',
      due_at: draft.dueDate?.toISOString() ?? '',
      topic_split: draft.splitByTopic && splitPreview.length > 0
        ? splitPreview.map((s) => ({
          evaluator_user_id: s.evaluator,
          rubric_criteria_ids: s.topics,
        }))
        : undefined,
    });
  };

  if ((coursesLoading || formsLoading) && courses.length === 0) return <PageSkeleton variant="form" />;

  const summaryRows = [
    { label: 'ชื่อการมอบหมาย', value: draft.title.trim() || 'ยังไม่ได้ตั้งชื่อ', muted: !draft.title.trim() },
    { label: 'รายวิชา', value: selectedCourse ? `${selectedCourse.course_code} ${selectedCourse.name}` : 'ยังไม่ได้เลือก', muted: !selectedCourse },
    { label: 'แบบฟอร์ม', value: form?.name ?? 'ยังไม่ได้เลือก', muted: !form },
    { label: 'เกณฑ์ให้คะแนน', value: rubric?.name ?? 'ยังไม่ได้เลือก', muted: !rubric },
    { label: 'ผู้ประเมิน / ผู้ถูกประเมิน', value: `${draft.evaluators.length} คน / ${draft.targets.length} ราย` },
    {
      label: 'ช่วงเวลา',
      value: draft.assignedDate && draft.dueDate
        ? `${thaiLongDate(draft.assignedDate)} ถึง ${thaiLongDate(draft.dueDate)}`
        : 'ยังไม่ได้กำหนด',
      muted: !(draft.assignedDate && draft.dueDate),
    },
  ];

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="assignment-form"
        eyebrow="การประเมิน"
        icon={AssignmentIndOutlinedIcon}
        title={mode === 'edit' ? 'แก้ไขการมอบหมายงานประเมิน' : 'มอบหมายงานประเมินใหม่'}
        description={assignment
          ? `แก้ไขข้อมูลของ “${assignment.title}”`
          : 'จับคู่แบบฟอร์มและเกณฑ์ กำหนดผู้ประเมิน ผู้ถูกประเมิน และระยะเวลาดำเนินการ'}
        actions={
          <HeaderActionGroup>
            <HeaderBackAction label="กลับหน้ารายการ" disabled={saving} onClick={() => void leave()} testId="assignment-form-back-button" />
          </HeaderActionGroup>
        }
      />

      <BuilderWorkflowGuide
        ariaLabel="ขั้นตอนมอบหมายงานประเมิน"
        activeStep={step}
        onSelect={setStep}
        steps={STEP_META.map((meta, index) => ({
          title: meta.label,
          description: meta.description,
          done: index !== step && visited.includes(index) && stepValid[index],
          disabled: !stepValid.slice(0, index).every(Boolean),
        }))}
      />

        <Card sx={softCard}>
          <Box sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 3 } }}>
            <SectionHeader
              icon={activeStepMeta.icon}
              title={activeStepMeta.label}
              meta={`ขั้นตอนที่ ${step + 1} จาก ${STEP_META.length}`}
              description={activeStepMeta.description}
            />
          </Box>
          <CardContent
            sx={{
              p: { xs: 2, sm: 3 },
              minHeight: 360,
              '&:last-child': { pb: { xs: 2, sm: 3 } },
            }}
          >
          {(lockStructure || startedAlready) && (
            <InlineAlert
              severity={lockStructure ? 'warning' : 'info'}
              title={lockStructure ? 'แก้ไขได้บางส่วน' : 'การประเมินเริ่มแล้ว'}
              sx={{ mb: 2.5 }}
            >
              {lockStructure
                ? `มีผู้ประเมินส่งงานแล้ว ${assignment?.submitted_count} จาก ${assignment?.task_count} งาน จึงแก้ไขรายวิชา ประเภท แบบฟอร์ม เกณฑ์ และการแบ่งหัวข้อไม่ได้ ส่วนชื่อ วันครบกำหนด ผู้ประเมิน ผู้ถูกประเมิน และเงื่อนไขการส่ง ยังแก้ไขได้`
                : 'การประเมินเริ่มแล้ว จึงเปลี่ยนวันเริ่มไม่ได้ ส่วนอื่นยังแก้ไขได้'}
            </InlineAlert>
          )}
          {/* ขั้นที่ 1 — แบบฟอร์ม & เกณฑ์ */}
          {step === 0 && (
            <Stack spacing={2.5}>
              <SectionHeader level={2} title="ข้อมูลการมอบหมาย" description="ชื่อและคำอธิบายที่ผู้ประเมินจะเห็น" />
              <FormControl fullWidth required>
                <FormLabel sx={fieldLabelSx}>ชื่อการมอบหมาย</FormLabel>
                <OutlinedInput
                  value={draft.title}
                  inputProps={{ 'data-testid': 'assignment-form-title-input' }}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="เช่น สอบป้องกันโปรเจกต์ — รอบกรรมการ"
                />
                <FormHelperText sx={fieldHelperSx}>
                  ชื่อที่จะแสดงในรายการมอบหมายและงานประเมิน
                </FormHelperText>
              </FormControl>

              <FormControl fullWidth>
                <FormLabel sx={fieldLabelSx} htmlFor="assignment-description">คำอธิบายการประเมิน</FormLabel>
                <OutlinedInput id="assignment-description" inputProps={{ 'data-testid': 'assignment-form-description-input' }} multiline minRows={3} value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="คำชี้แจงหรือรายละเอียดเพิ่มเติมสำหรับการประเมิน" />
              </FormControl>
              <FormControl fullWidth>
                <FormLabel sx={fieldLabelSx} id="evaluation-type-label">ประเภทการประเมิน</FormLabel>
                <Box
                  role="radiogroup"
                  aria-labelledby="evaluation-type-label"
                  sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' } }}
                >
                  {(Object.entries(EVAL_TYPE_META) as Array<[EvalType, { label: string }]>).map(([value, meta]) => {
                    const selected = draft.type === value;
                    const Icon = TYPE_ICON[value];
                    const typeColor = CATEGORY_COLORS.evaluationType[value.toUpperCase() as keyof typeof CATEGORY_COLORS.evaluationType] ?? ACCENT.violet;
                    return (
                      <ButtonBase
                        key={value}
                        data-testid={`assignment-form-type-${value}-radio`}
                        role="radio"
                        aria-checked={selected}
                        disabled={lockStructure && !selected}
                        onClick={() => set('type', value)}
                        sx={{
                          flexDirection: 'column',
                          gap: 0.75,
                          py: 1.5,
                          px: 1,
                          borderRadius: 1.25,
                          border: '1px solid',
                          borderColor: selected ? typeColor : 'divider',
                          bgcolor: selected ? alpha(typeColor, 0.06) : 'background.paper',
                          color: selected ? typeColor : 'text.secondary',
                          transition: 'border-color .15s ease, background-color .15s ease',
                          '&:hover': { borderColor: alpha(typeColor, 0.5) },
                        }}
                      >
                        {Icon && <Icon />}
                        <Typography variant={selected ? 'subtitle2' : 'body2'} sx={{ color: selected ? typeColor : 'text.primary' }}>
                          {meta.label}
                        </Typography>
                      </ButtonBase>
                    );
                  })}
                </Box>
              </FormControl>
              <SectionHeader level={2} title="รายวิชาและชุดการประเมิน" description="รายวิชาของงาน และชุดการประเมินถ้าประเมินหลายรอบ" />
              <CoursePicker
                testId="assignment-form-course"
                disabled={lockStructure}
                lockedHint={LOCK_HINT}
                courses={courses}
                value={selectedCourse ?? null}
                loading={coursesLoading}
                error={coursesError}
                onChange={(course) => chooseCourse(course?.id ?? '')}
                onRetry={retryCourses}
              />
              <SeriesPicker
                courseId={draft.course_id || null}
                value={draft.series}
                initial={initialSeries}
                onChange={(series) => set('series', series)}
                series={courseSeries}
                loading={seriesLoading}
                onCreated={reloadSeries}
              />
              <SectionHeader level={2} title="แบบฟอร์มและเกณฑ์ให้คะแนน" description="แบบฟอร์มที่ใช้ประเมิน และชุดเกณฑ์ที่ใช้คิดคะแนน" />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormControl fullWidth required>
                    <FormLabel sx={fieldLabelSx}>แบบฟอร์มประเมิน</FormLabel>
                    <Select
                      value={draft.formId}
                      SelectDisplayProps={{ 'data-testid': 'assignment-form-form-select' } as React.HTMLAttributes<HTMLDivElement>}
                      disabled={lockStructure}
                      onChange={(e) => chooseForm(e.target.value)}
                      displayEmpty
                      renderValue={(value) =>
                        value ? forms.find((item) => item.id === value)?.name : (
                          <Typography component="span" color="text.disabled">
                            เลือกแบบฟอร์ม
                          </Typography>
                        )
                      }
                    >
                      {forms.map((f) => (
                        <MenuItem key={f.id} value={f.id}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <DynamicFormIcon sx={{ fontSize: 18, color: ACCENT.violet }} />
                            <span>{f.name}</span>
                          </Stack>
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText sx={fieldHelperSx}>
                      เลือกแบบฟอร์มที่ผู้ประเมินจะใช้กรอกคะแนน
                      {mode === 'add' && (
                        <>
                          {' '}ยังไม่มีแบบฟอร์มที่พร้อม?{' '}
                          <Link href={`/form-management/builder/add?returnTo=${encodeURIComponent('/evaluation/assignment/add')}`}>
                            สร้างแบบฟอร์มใหม่
                          </Link>{' '}
                          (เผยแพร่แล้วจะกลับมาหน้านี้ ข้อมูลที่กรอกไว้จะไม่ถูกเก็บ)
                        </>
                      )}
                    </FormHelperText>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormControl fullWidth required disabled={!draft.formId || lockStructure}>
                    <FormLabel sx={fieldLabelSx}>เกณฑ์ให้คะแนน</FormLabel>
                    <Select
                      value={draft.rubricId}
                      SelectDisplayProps={{ 'data-testid': 'assignment-form-rubric-select' } as React.HTMLAttributes<HTMLDivElement>}
                      onChange={(e) => set('rubricId', e.target.value)}
                      displayEmpty
                      renderValue={(value) =>
                        value ? rubricOptions.find((item) => item.id === value)?.name : (
                          <Typography component="span" color="text.disabled">
                            {draft.formId ? 'เลือกเกณฑ์ให้คะแนน' : 'เลือกแบบฟอร์มก่อน'}
                          </Typography>
                        )
                      }
                    >
                      {rubricOptions.map((r) => (
                        <MenuItem key={r.id} value={r.id}>
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                            <RuleIcon sx={{ fontSize: 18, color: ACCENT.violet }} />
                            <span>{r.name}</span>
                            {r.scoring_mode && (
                              <Chip
                                size="sm"
                                variant="plain"
                                color={CATEGORY_COLORS.info.HIGHLIGHT}
                                label={SCORING_MODE_META[r.scoring_mode].short}
                              />
                            )}
                          </Stack>
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText sx={fieldHelperSx} data-testid="assignment-form-rubric-helper">
                      {draft.formId
                        ? `พบ ${rubricOptions.length} เกณฑ์ที่ผูกกับแบบฟอร์มนี้`
                        : 'เลือกแบบฟอร์มเพื่อแสดงเกณฑ์ที่ใช้งานได้'}
                    </FormHelperText>
                  </FormControl>
                </Grid>
              </Grid>

              {form && rubric && (
                <WizardNotice
                  tone="info"
                  icon={LinkIcon}
                  title="แบบฟอร์มและเกณฑ์เชื่อมโยงกันแล้ว"
                >
                  <strong>{rubric.name}</strong> ผูก <strong>{mappedCriteria}</strong> จาก{' '}
                  {form.scorable_field_count} ช่องที่ให้คะแนนได้บน <strong>{form.name}</strong> คำนวณด้วย{' '}
                  <strong>{formulaLabelOf(rubric.formula_type)}</strong> ผ่านที่ ≥ {rubric.pass_threshold}%
                </WizardNotice>
              )}
            </Stack>
          )}

          {/* ขั้นที่ 2 — ผู้ประเมิน & ผู้ถูกประเมิน */}
          {step === 1 && (
            <Stack spacing={2.5}>
              <AssignmentPeoplePicker
                testId="assignment-form-evaluators"
                title="ผู้ประเมิน"
                description="ผู้ที่ทำหน้าที่กรอกแบบฟอร์มและให้คะแนน ติ๊กเลือกจากตาราง"
                fetchPage={fetchEvaluators}
                fetchKey={courseId}
                value={draft.evaluators}
                color={ACCENT.violet}
                emptyIcon={SupervisorAccountOutlinedIcon}
                emptyLabel="ยังไม่มีผู้ใช้ที่เป็นผู้ประเมินได้"
                onRowsLoaded={rememberNames}
                onChange={(value) => void changePeople('evaluators', value)}
                submittedOf={(key) => submittedOf('evaluators', key)}
              />
              <AssignmentPeoplePicker
                testId="assignment-form-targets"
                title="ผู้ถูกประเมิน"
                description="ทุกคนหรือกลุ่มในรายวิชานี้ที่จะได้รับการประเมิน ติ๊กเลือกจากตาราง"
                fetchPage={fetchTargets}
                fetchKey={courseId}
                kinds={[{ value: 'student', label: 'นักศึกษา' }, { value: 'user', label: 'บุคคลอื่นในวิชา' }, { value: 'group', label: 'กลุ่ม' }]}
                value={draft.targets}
                color={ACCENT.blue}
                emptyIcon={GroupsIcon}
                emptyLabel="รายวิชานี้ยังไม่มีสมาชิกหรือกลุ่ม"
                onRowsLoaded={rememberNames}
                onChange={(value) => void changePeople('targets', value)}
                submittedOf={(key) => submittedOf('targets', key)}
              />

              {generated > 0 && (
                <WizardNotice
                  testId="assignment-form-people-notice"
                  tone="success"
                  icon={PlaylistAddCheckIcon}
                  title="พร้อมสร้างงานประเมิน"
                >
                  จะสร้างงานประเมิน <strong>{generated}</strong> งาน ({draft.evaluators.length} ผู้ประเมิน × {draft.targets.length} ผู้ถูกประเมิน)
                </WizardNotice>
              )}
            </Stack>
          )}

          {/* ขั้นที่ 3 — แบ่งหัวข้อการให้คะแนน */}
          {step === 2 && lockStructure && (
            <Stack spacing={1.5}>
              <SectionHeader level={2} title="การแบ่งหัวข้อปัจจุบัน" description="มีผู้ส่งงานแล้ว จึงดูได้อย่างเดียว" />
              {assignment && assignment.topic_split.length > 0 ? (
                assignment.topic_split.map((s) => (
                  <Stack key={s.evaluator_user_id} direction="row" spacing={2} sx={{ py: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="body2" sx={{ width: '40%', flexShrink: 0 }}>{s.evaluator_name}</Typography>
                    <Typography variant="body2" color="text.secondary">{s.topics.map(topicLabel).join(', ')}</Typography>
                  </Stack>
                ))
              ) : (
                <Typography variant="body2" color="text.secondary">ไม่แบ่งหัวข้อ ผู้ประเมินทุกคนให้คะแนนครบทุกหัวข้อ</Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                ผู้ประเมินที่เพิ่มเข้ามาใหม่จะให้คะแนนได้ทุกหัวข้อ หากต้องการแบ่งหัวข้อใหม่ ให้สร้างการมอบหมายใหม่
              </Typography>
            </Stack>
          )}
          {step === 2 && !lockStructure && (
            <Stack spacing={2.5}>
              <SectionHeader
                level={2}
                title="แบ่งหัวข้อระหว่างผู้ประเมิน"
                description="แต่ละหัวข้อมีผู้ประเมินเจ้าของเพียงคนเดียว เหมาะกับกรณีที่กรรมการแบ่งหัวข้อกันให้คะแนน"
                action={
                  <Switch
                    checked={draft.splitByTopic}
                    onChange={(event) => set('splitByTopic', event.target.checked)}
                    slotProps={{ input: { 'aria-label': 'แบ่งหัวข้อระหว่างผู้ประเมิน' } }}
                  />
                }
              />

              {!draft.splitByTopic ? (
                <WizardNotice
                  tone="info"
                  icon={GroupsIcon}
                  title="ผู้ประเมินทุกคนให้คะแนนครบทุกหัวข้อ"
                >
                  ผู้ประเมินทุกคนจะให้คะแนน <strong>ครบทั้ง {criteria.length} หัวข้อ</strong> ของ{' '}
                  <strong>{rubric?.name ?? 'เกณฑ์ที่เลือก'}</strong> โดยไม่ต้องกำหนดเจ้าของหัวข้อแยกกัน
                </WizardNotice>
              ) : (
                <>
                  <SectionHeader
                    level={2}
                    title="กำหนดผู้รับผิดชอบ"
                    meta={`${criteria.length} หัวข้อ`}
                    description={`เลือกจากผู้ประเมิน ${draft.evaluators.length} คน หรือให้ระบบแบ่งหัวข้อให้อัตโนมัติ`}
                    action={
                      <Button variant="solid" color={ACCENT.violet} startIcon={PlaylistAddCheckIcon} onClick={autoDistribute}>
                        แบ่งอัตโนมัติ
                      </Button>
                    }
                  />

                  <Grid container spacing={2.5}>
                    {criteria.map((c, i) => (
                      <Grid key={c.id} size={{ xs: 12, md: 6 }}>
                        <Stack spacing={1.5}>
                          <SectionHeader level={2} title={`${i + 1}. ${c.label}`} />
                          <FormControl fullWidth>
                            <FormLabel sx={fieldLabelSx}>ผู้ประเมินที่รับผิดชอบ</FormLabel>
                            <Select
                              value={draft.evaluators.includes(topicOwner[c.id]) ? topicOwner[c.id] : ''}
                              onChange={(e) => setTopicOwner(c.id, e.target.value)}
                              displayEmpty
                              renderValue={(value) =>
                                value ? (
                                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                    <UserAvatar plain name={evaluatorName(value)} color={ACCENT.violet} size={22} />
                                    <span>{evaluatorName(value)}</span>
                                  </Stack>
                                ) : (
                                  <Typography component="span" color="text.disabled">
                                    เลือกผู้ประเมิน
                                  </Typography>
                                )
                              }
                            >
                              {draft.evaluators.map((ev) => (
                                <MenuItem key={ev} value={ev}>
                                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                    <UserAvatar name={evaluatorName(ev)} color={ACCENT.violet} size={26} />
                                    <span>{evaluatorName(ev)}</span>
                                  </Stack>
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Stack>
                      </Grid>
                    ))}
                  </Grid>

                  {splitPreview.length > 0 && (
                    <Box>
                      <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
                        สรุปการแบ่งหัวข้อ
                      </Typography>
                      <Grid container spacing={1.25}>
                        {splitPreview.map((s) => (
                          <Grid key={s.evaluator} size={{ xs: 12, sm: 6, wide: 4 }}>
                            <Box
                              sx={{
                                p: 1.5,
                                height: '100%',
                                borderRadius: RADIUS.card,
                                bgcolor: alpha(ACCENT.violet, 0.05),
                                border: '1px solid',
                                borderColor: alpha(ACCENT.violet, 0.12),
                              }}
                            >
                              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                                <UserAvatar name={evaluatorName(s.evaluator)} color={ACCENT.violet} size={32} />
                                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                  <Typography variant="body2"  noWrap>
                                    {evaluatorName(s.evaluator)}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    รับผิดชอบ {s.topics.length} หัวข้อ
                                  </Typography>
                                </Box>
                                <Chip
                                  label={s.topics.length}
                                  color={CATEGORY_COLORS.info.COUNT}
                                  variant="plain"
                                  size="sm"
                                />
                              </Stack>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{
                                  display: '-webkit-box',
                                  overflow: 'hidden',
                                  WebkitBoxOrient: 'vertical',
                                  WebkitLineClamp: 2,
                                }}
                              >
                                {s.topics.map(topicLabel).join(', ')}
                              </Typography>
                            </Box>
                          </Grid>
                        ))}
                      </Grid>
                    </Box>
                  )}

                  <WizardNotice
                    tone={allTopicsOwned ? 'success' : 'warning'}
                    icon={RuleIcon}
                    title={allTopicsOwned ? 'แบ่งหัวข้อครบแล้ว' : 'ยังมีหัวข้อที่ต้องกำหนดผู้ประเมิน'}
                  >
                    {allTopicsOwned
                      ? `มอบครบทั้ง ${criteria.length} หัวข้อแล้ว แต่ละหัวข้อมีผู้รับผิดชอบเพียงคนเดียว`
                      : 'กด “แบ่งอัตโนมัติ” หรือเลือกผู้ประเมินให้ครบทุกหัวข้อก่อนดำเนินการต่อ'}
                  </WizardNotice>
                </>
              )}
            </Stack>
          )}

          {/* ขั้นที่ 4 — กำหนดการ & ตรวจสอบ */}
          {step === 3 && (
            <Stack spacing={2.5}>
              <SectionHeader level={2} title="ระยะเวลาการประเมิน" description="วันที่เริ่มเปิดให้ประเมิน และวันครบกำหนดส่ง" />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                      <FormControl fullWidth required>
                        <FormLabel sx={fieldLabelSx}>วันที่และเวลาเริ่มต้น</FormLabel>
                        <DatePickerField
                          withTime
                          testId="assignment-form-start"
                          value={draft.assignedDate}
                          disabled={startedAlready}
                          onChange={(value) => set('assignedDate', value)}
                          placeholder="เลือกวันและเวลาเริ่มต้น"
                        />
                        <FormHelperText sx={fieldHelperSx}>
                          ระบบจะเปิดงานให้ผู้ประเมินตามเวลานี้
                        </FormHelperText>
                      </FormControl>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                      <FormControl fullWidth required error={orderInvalid}>
                        <FormLabel sx={fieldLabelSx}>วันที่และเวลาครบกำหนด</FormLabel>
                        <DatePickerField
                          withTime
                          testId="assignment-form-due"
                          value={draft.dueDate}
                          onChange={(value) => set('dueDate', value)}
                          minDate={draft.assignedDate}
                          error={orderInvalid}
                          placeholder="เลือกวันและเวลาครบกำหนด"
                        />
                        <FormHelperText sx={fieldHelperSx} data-testid="assignment-form-due-helper">
                          {!orderInvalid
                            ? 'หลังเวลานี้งานจะถือว่าครบกำหนด'
                            : 'วันครบกำหนดต้องอยู่หลังวันเริ่มต้น'}
                        </FormHelperText>
                      </FormControl>
                  </Grid>
                </Grid>

              <SectionHeader level={2} title="เงื่อนไขการประเมิน" description="การเปิดเผยชื่อผู้ประเมิน และจำนวนครั้งที่ส่งคำตอบได้" />
              <AssignmentSettings value={draft} onChange={(settings) => setDraft((previous) => ({ ...previous, ...settings }))} />

              <EditorSummary
                rows={summaryRows}
                footer={
                  <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">งานที่จะสร้าง</Typography>
                    <Typography variant="h6" sx={{ color: generated ? ACCENT.violet : 'text.disabled' }}>
                      {generated} งาน
                    </Typography>
                  </Stack>
                }
              />

              <WizardNotice
                testId="assignment-form-ready-notice"
                tone={stepValid.every(Boolean) && generated > 0 ? 'success' : 'warning'}
                icon={FactCheckIcon}
                title={stepValid.every(Boolean) && generated > 0 ? 'พร้อมบันทึก' : 'ข้อมูลยังไม่ครบ'}
              >
                {stepValid.every(Boolean) && generated > 0
                  ? <>จะสร้างงานประเมิน <strong>{generated}</strong> งาน ({draft.evaluators.length} ผู้ประเมิน × {draft.targets.length} ผู้ถูกประเมิน) ตรวจสอบสรุปการมอบหมายก่อนกดบันทึก</>
                  : 'กลับไปกรอกขั้นตอนที่ยังไม่มีเครื่องหมายถูกให้ครบ'}
              </WizardNotice>
            </Stack>
          )}
          </CardContent>

        </Card>

        {/* ปุ่มของขั้นตอน ใช้กล่องปุ่มท้ายหน้าแบบเดียวกับหน้าเพิ่ม/แก้ไขอื่น */}
        <FormActionBar
          testId="assignment-form-actions"
          message={step === STEP_META.length - 1
            ? (generated > 0 ? `จะสร้างงานประเมินทั้งหมด ${generated} งาน` : 'ยังไม่มีงานที่จะสร้าง')
            : stepValid[step]
              ? 'กรอกขั้นตอนนี้ครบแล้ว กด “ถัดไป” เพื่อไปขั้นตอนถัดไป'
              : 'กรอกข้อมูลที่จำเป็นในขั้นตอนนี้ให้ครบก่อนไปต่อ'}
        >
          <Button variant="solid" color={ACCENT.red} startIcon={CloseRoundedIcon} disabled={saving} onClick={() => void leave()} data-testid="assignment-form-cancel-button">
            ยกเลิก
          </Button>
          {step > 0 && (
            <Button variant="solid" color={ACCENT.slate} startIcon={ArrowBackRoundedIcon} disabled={saving} onClick={() => setStep((s) => s - 1)} data-testid="assignment-form-previous-button">
              ย้อนกลับ
            </Button>
          )}
          {step < STEP_META.length - 1 ? (
            <Button
              variant="solid"
              color={ACCENT.green}
              endIcon={ArrowForwardRoundedIcon}
              disabled={!stepValid[step]}
              data-testid="assignment-form-next-button"
              onClick={() => void goNext()}
            >
              ถัดไป
            </Button>
          ) : (
            <Button
              variant="solid"
              color={ACCENT.green}
              startIcon={SaveOutlinedIcon}
              disabled={!stepValid.every(Boolean) || generated === 0}
              loading={saving}
              data-testid="assignment-form-save-button"
              onClick={() => void handleSave()}
            >
              {mode === 'edit' ? 'บันทึกการแก้ไข' : 'บันทึก'}
            </Button>
          )}
        </FormActionBar>
    </Stack>
  );
}
