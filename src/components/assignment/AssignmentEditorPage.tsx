'use client';

import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Avatar,
  Box,
  ButtonBase,
  Card,
  CardContent,
  Divider,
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
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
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
import { fieldHelperSx, fieldLabelSx, formulaLabelOf, initials, serverDate, thaiLongDate } from '@/components/assignment/formKit';
import { EditorStepNav, EditorSummary } from '@/components/assignment/EditorSideNav';
import { TYPE_ICON } from '@/components/assignment/AssignmentCard';
import { STEP_META } from '@/components/assignment/AssignmentStepper';
import WizardNotice from '@/components/assignment/WizardNotice';
import CandidateMultiSelect from '@/components/assignment/CandidateMultiSelect';

import AssignmentSettings, { DEFAULT_ASSIGNMENT_SETTINGS, validAssignmentSettings, type AssignmentSettingsValue } from '@/components/assignment/AssignmentSettings';

import CoursePicker from '@/components/assignment/CoursePicker';
import SeriesPicker, { EMPTY_SERIES_LINK, seriesLinkFromAssignment, seriesLinkPayload, useCourseSeries, validSeriesLink, type SeriesLinkValue } from '@/components/assignment/SeriesPicker';
import { useAssignmentCourses } from '@/components/assignment/useAssignmentCourses';
import { useAssignmentForms } from '@/components/assignment/useAssignmentForms';
import { useAssignmentCandidates } from '@/components/assignment/useAssignmentCandidates';
import { create as createAssignment, update as updateAssignment } from '@/services/evaluatorAssignmentService';
import type { AssignmentTargetType, CreateEvaluatorAssignmentInput, EvaluatorAssignmentDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { SCORING_MODE_META } from '@/components/form-management/rubric/rubricConfig';
import { STATUS_COLORS, CATEGORY_COLORS } from '@/config';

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
  /** map จากชื่อหัวข้อ (เกณฑ์) → users.id ของผู้ประเมินที่ดูแลหัวข้อนั้น */
  topicOwner: Record<string, string>;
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
    topicOwner: Object.fromEntries(
      a.topic_split.flatMap((split) => split.topics.map((topic) => [topic, split.evaluator_user_id])),
    ),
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
    const stay = await alert.confirm(
      'ออกจากหน้านี้?',
      'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป',
      { confirmText: 'อยู่ต่อ', cancelText: 'ออก', dismissible: false },
    );
    if (!stay) back();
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

    // ล็อกหน้าจอระหว่างส่งข้อมูล แล้วปิดก่อนแสดงผลลัพธ์ เพื่อไม่ให้ overlay บังกล่องแจ้งผล
    setSaving(true);
    let failure: unknown = null;
    try {
      if (assignment) await updateAssignment(assignment.id, input);
      else await createAssignment(input);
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
  const submittedNames = (kind: 'evaluators' | 'targets') =>
    (kind === 'evaluators' ? assignment?.evaluators : assignment?.targets)
      ?.filter((p) => (p.submitted_count ?? 0) > 0)
      .map((p) => p.name) ?? [];
  const [draft, setDraft] = React.useState<AssignmentDraft>(initialDraft);
  const initialSeries = React.useMemo(() => (assignment ? seriesLinkFromAssignment(assignment) : undefined), [assignment]);

  const set = <K extends keyof AssignmentDraft>(key: K, value: AssignmentDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const { courses, loading: coursesLoading, error: coursesError, retry: retryCourses } = useAssignmentCourses();
  const { forms, loading: formsLoading } = useAssignmentForms();
  const { candidates, loading: candidatesLoading } = useAssignmentCandidates(draft.course_id);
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
  const evaluatorOptions = candidates.evaluators.map((user) => ({ key: user.id, name: user.name }));
  const targetOptions = candidates.targets.map((target) => ({ key: `${target.type}:${target.id}`, name: target.name }));
  const evaluatorName = (id: string) => evaluatorOptions.find((option) => option.key === id)?.name ?? id;

  // หัวข้อให้คะแนน = เกณฑ์ในรูบริกที่เลือก
  const criteria = rubric?.criteria ?? [];
  // ทุกหัวข้อถูกมอบให้ผู้ประเมินที่ยังอยู่ในรายชื่อครบหรือยัง
  const allTopicsOwned =
    criteria.length > 0 &&
    criteria.every((c) => draft.topicOwner[c.label] && draft.evaluators.includes(draft.topicOwner[c.label]));
  // สรุปการแบ่งตามผู้ประเมิน (ไม่ทับกัน) — ตัดผู้ที่ไม่ได้หัวข้อออก
  const splitPreview: EvaluatorSplit[] = draft.evaluators
    .map((ev) => ({
      evaluator: ev,
      topics: criteria.filter((c) => draft.topicOwner[c.label] === ev).map((c) => c.label),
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
    setDraft((d) => ({ ...d, course_id: courseId, evaluators: [], targets: [], topicOwner: {}, series: EMPTY_SERIES_LINK }));

  // เมื่อเปลี่ยนแบบฟอร์ม ให้เลือกเกณฑ์แรกของแบบฟอร์มนั้นเป็นค่าเริ่มต้น และล้างการแบ่งหัวข้อเดิม
  const chooseForm = (formId: string) => {
    const rubrics = forms.find((f) => f.id === formId)?.rubrics ?? [];
    setDraft((d) => ({ ...d, formId, rubricId: rubrics[0]?.id ?? '', topicOwner: {} }));
  };

  const pickedReturnedForm = React.useRef(false);
  React.useEffect(() => {
    if (pickedReturnedForm.current || !returnedFormId || !forms.some((f) => f.id === returnedFormId)) return;
    pickedReturnedForm.current = true;
    const rubrics = forms.find((f) => f.id === returnedFormId)?.rubrics ?? [];
    setDraft((d) => ({ ...d, formId: returnedFormId, rubricId: rubrics[0]?.id ?? '', topicOwner: {} }));
  }, [forms, returnedFormId]);

  // มอบหัวข้อให้ผู้ประเมินแบบวนรอบให้เท่า ๆ กัน
  const autoDistribute = () => {
    if (draft.evaluators.length === 0) return;
    const map: Record<string, string> = {};
    criteria.forEach((c, i) => {
      map[c.label] = draft.evaluators[i % draft.evaluators.length];
    });
    setDraft((d) => ({ ...d, topicOwner: map }));
  };

  const setTopicOwner = (label: string, evaluator: string) =>
    setDraft((d) => ({ ...d, topicOwner: { ...d.topicOwner, [label]: evaluator } }));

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
          rubric_criteria_ids: criteria.filter((c) => s.topics.includes(c.label)).map((c) => c.id),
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
      <PageLoadingOverlay
        open={saving}
        title={mode === 'edit' ? 'กำลังบันทึกการแก้ไข' : 'กำลังสร้างการมอบหมาย'}
        description="กรุณารอสักครู่ และอย่าปิดหรือออกจากหน้านี้"
      />
      <PageHeader
        testId="assignment-form"
        eyebrow="การประเมิน"
        icon={AssignmentIndOutlinedIcon}
        title={mode === 'edit' ? 'แก้ไขการมอบหมายงานประเมิน' : 'มอบหมายงานประเมินใหม่'}
        description={assignment
          ? `แก้ไขข้อมูลของ “${assignment.title}”`
          : 'จับคู่แบบฟอร์มและเกณฑ์ กำหนดผู้ประเมิน ผู้ถูกประเมิน และระยะเวลาดำเนินการ'}
        actions={
          <Button variant="soft" color="#ffffff" startIcon={ArrowBackRoundedIcon} disabled={saving} onClick={() => void leave()}>
            กลับหน้ารายการมอบหมาย
          </Button>
        }
      />

      <Grid container spacing={2.5} sx={{ alignItems: 'flex-start' }}>
        {/* ซ้าย: ขั้นตอน + สรุป (ติดอยู่ขณะเลื่อน) */}
        <Grid size={{ xs: 12, md: 4, lg: 3 }}>
          <Stack spacing={2} sx={{ position: { md: 'sticky' }, top: { md: 88 } }}>
            <EditorStepNav step={step} stepValid={stepValid} visited={visited} onSelect={setStep} />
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
          </Stack>
        </Grid>

        {/* ขวา: เนื้อหาของขั้นตอน */}
        <Grid size={{ xs: 12, md: 8, lg: 9 }}>
        <Card sx={softCard}>
          <Box sx={{ px: { xs: 2, sm: 3 }, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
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
            <Alert severity={lockStructure ? 'warning' : 'info'} sx={{ mb: 2.5 }}>
              {lockStructure
                ? `มีผู้ประเมินส่งงานแล้ว ${assignment?.submitted_count} จาก ${assignment?.task_count} งาน จึงแก้ไขรายวิชา ประเภท แบบฟอร์ม เกณฑ์ และการแบ่งหัวข้อไม่ได้ ส่วนชื่อ วันครบกำหนด ผู้ประเมิน ผู้ถูกประเมิน และเงื่อนไขการส่ง ยังแก้ไขได้`
                : 'การประเมินเริ่มแล้ว จึงเปลี่ยนวันเริ่มไม่ได้ ส่วนอื่นยังแก้ไขได้'}
            </Alert>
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
                          borderColor: selected ? ACCENT.violet : 'divider',
                          bgcolor: selected ? alpha(ACCENT.violet, 0.06) : 'background.paper',
                          color: selected ? ACCENT.violet : 'text.secondary',
                          transition: 'border-color .15s ease, background-color .15s ease',
                          '&:hover': { borderColor: alpha(ACCENT.violet, 0.5) },
                        }}
                      >
                        {Icon && <Icon />}
                        <Typography variant={selected ? 'subtitle2' : 'body2'} sx={{ color: selected ? ACCENT.violet : 'text.primary' }}>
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
            <Stack spacing={2}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <CandidateMultiSelect
                    testId="assignment-form-evaluators"
                    label="ผู้ประเมิน"
                    helperText="ผู้ที่ทำหน้าที่กรอกแบบฟอร์มและให้คะแนน"
                    placeholder="ค้นหาหรือพิมพ์ชื่อผู้ประเมิน…"
                    options={evaluatorOptions}
                    loading={candidatesLoading}
                    value={draft.evaluators}
                    color={ACCENT.violet}
                    onChange={(value) => void changePeople('evaluators', value)}
                  />
                  {submittedNames('evaluators').length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                      ผู้ประเมินที่ส่งงานแล้ว: {submittedNames('evaluators').join(', ')}
                    </Typography>
                  )}
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <CandidateMultiSelect
                    testId="assignment-form-targets"
                    label="ผู้ถูกประเมิน"
                    helperText="บุคคลหรือทีมที่จะได้รับการประเมิน"
                    placeholder="ค้นหาหรือพิมพ์ชื่อผู้ถูกประเมิน…"
                    options={targetOptions}
                    loading={candidatesLoading}
                    value={draft.targets}
                    color={ACCENT.violet}
                    onChange={(value) => void changePeople('targets', value)}
                  />
                  {submittedNames('targets').length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                      ผู้ถูกประเมินที่มีงานส่งแล้ว: {submittedNames('targets').join(', ')}
                    </Typography>
                  )}
                </Grid>
              </Grid>

              <WizardNotice
                testId="assignment-form-people-notice"
                tone={generated > 0 ? 'success' : 'warning'}
                icon={PlaylistAddCheckIcon}
                title={generated > 0 ? 'พร้อมสร้างงานประเมิน' : 'ยังเลือกผู้เกี่ยวข้องไม่ครบ'}
              >
                {generated > 0
                  ? <>จะสร้างงานประเมิน <strong>{generated}</strong> งาน ({draft.evaluators.length} ผู้ประเมิน × {draft.targets.length} ผู้ถูกประเมิน)</>
                  : 'เพิ่มผู้ประเมินและผู้ถูกประเมินอย่างน้อยฝั่งละ 1 คนเพื่อสร้างงาน'}
              </WizardNotice>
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
                    <Typography variant="body2" color="text.secondary">{s.topics.join(', ')}</Typography>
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
            <Stack spacing={2}>
              <Box
                role="button"
                tabIndex={0}
                onClick={() => set('splitByTopic', !draft.splitByTopic)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    set('splitByTopic', !draft.splitByTopic);
                  }
                }}
                sx={{
                  p: { xs: 1.75, sm: 2 },
                  border: '1px solid',
                  borderColor: draft.splitByTopic ? alpha(ACCENT.violet, 0.38) : 'divider',
                  borderRadius: RADIUS.card,
                  cursor: 'pointer',
                  background: draft.splitByTopic
                    ? alpha(ACCENT.violet, 0.07)
                    : 'transparent',
                  boxShadow: draft.splitByTopic
                    ? `0 12px 30px -24px ${alpha(ACCENT.violet, 0.85)}`
                    : 'none',
                  transition: 'border-color .2s ease, background .2s ease, box-shadow .2s ease',
                  '&:hover': {
                    borderColor: alpha(ACCENT.violet, 0.32),
                    bgcolor: alpha(ACCENT.violet, 0.025),
                  },
                  '&:focus-visible': {
                    outline: `2px solid ${alpha(ACCENT.violet, 0.55)}`,
                    outlineOffset: 2,
                  },
                }}
              >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                  <Avatar
                    variant="rounded"
                    sx={{
                      width: 44,
                      height: 44,
                      bgcolor: alpha(ACCENT.violet, 0.13),
                      color: ACCENT.violet,
                      borderRadius: RADIUS.card,
                    }}
                  >
                    <RuleIcon />
                  </Avatar>
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.25 }}>
                      <Typography variant="subtitle2" >
                        แบ่งหัวข้อระหว่างผู้ประเมิน
                      </Typography>
                      <Chip
                        label={draft.splitByTopic ? 'เปิดใช้งาน' : 'ไม่แบ่งหัวข้อ'}
                        color={draft.splitByTopic ? CATEGORY_COLORS.info.HIGHLIGHT : STATUS_COLORS.status.INACTIVE}
                        variant="plain"
                        size="sm"
                      />
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      แต่ละหัวข้อมีผู้ประเมินเจ้าของเพียงคนเดียว เหมาะกับกรณีที่กรรมการแบ่งหัวข้อกันให้คะแนน
                    </Typography>
                  </Box>
                  <Switch
                    checked={draft.splitByTopic}
                    onClick={(event) => event.stopPropagation()}
                    onChange={(event) => set('splitByTopic', event.target.checked)}
                    slotProps={{ input: { 'aria-label': 'แบ่งหัวข้อระหว่างผู้ประเมิน' } }}
                  />
                </Stack>
              </Box>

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
                  <Box
                    sx={{
                      p: { xs: 1.5, sm: 2 },
                      borderRadius: RADIUS.card,
                      bgcolor: alpha(ACCENT.violet, 0.045),
                      border: '1px solid',
                      borderColor: alpha(ACCENT.violet, 0.12),
                    }}
                  >
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      sx={{ alignItems: { xs: 'stretch', sm: 'center' }, justifyContent: 'space-between' }}
                    >
                      <Box>
                        <Typography variant="subtitle2" >
                          กำหนดผู้รับผิดชอบ {criteria.length} หัวข้อ
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          เลือกจากผู้ประเมิน {draft.evaluators.length} คน หรือให้ระบบแบ่งหัวข้อให้อัตโนมัติ
                        </Typography>
                      </Box>
                      <Button
                        variant="soft"
                        color={ACCENT.violet}
                        startIcon={PlaylistAddCheckIcon}
                        onClick={autoDistribute}
                      >
                      แบ่งอัตโนมัติ
                      </Button>
                    </Stack>
                  </Box>

                  <Grid container spacing={1.5}>
                    {criteria.map((c, i) => (
                      <Grid key={c.id} size={{ xs: 12, lg: 6 }}>
                        <Box
                          sx={{
                            p: 1.75,
                            height: '100%',
                            border: '1px solid',
                            borderColor: draft.evaluators.includes(draft.topicOwner[c.label])
                              ? alpha(ACCENT.green, 0.24)
                              : 'divider',
                            borderRadius: RADIUS.card,
                            bgcolor: draft.evaluators.includes(draft.topicOwner[c.label])
                              ? alpha(ACCENT.green, 0.025)
                              : 'background.paper',
                            transition: 'border-color .2s ease, background-color .2s ease',
                          }}
                        >
                          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start', mb: 1.5 }}>
                            <Avatar
                              variant="rounded"
                              sx={{
                                width: 30,
                                height: 30,
                                flexShrink: 0,
                                fontSize: 12,
                                
                                bgcolor: alpha(ACCENT.violet, 0.14),
                                color: ACCENT.violet,
                                borderRadius: RADIUS.card,
                              }}
                            >
                              {i + 1}
                            </Avatar>
                            <Typography variant="body2" sx={{ lineHeight: 1.45 }}>
                              {c.label}
                            </Typography>
                          </Stack>
                          <FormControl fullWidth>
                            <FormLabel sx={fieldLabelSx}>ผู้ประเมินที่รับผิดชอบ</FormLabel>
                            <Select
                              value={draft.evaluators.includes(draft.topicOwner[c.label]) ? draft.topicOwner[c.label] : ''}
                              onChange={(e) => setTopicOwner(c.label, e.target.value)}
                              displayEmpty
                              renderValue={(value) =>
                                value ? (
                                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                                    <Avatar
                                      sx={{
                                        width: 22,
                                        height: 22,
                                        fontSize: 9,
                                        bgcolor: alpha(ACCENT.violet, 0.13),
                                        color: ACCENT.violet,
                                      }}
                                    >
                                      {initials(evaluatorName(value))}
                                    </Avatar>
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
                                    <Avatar
                                      sx={{
                                        width: 26,
                                        height: 26,
                                        fontSize: 10,
                                        bgcolor: alpha(ACCENT.violet, 0.13),
                                        color: ACCENT.violet,
                                      }}
                                    >
                                      {initials(evaluatorName(ev))}
                                    </Avatar>
                                    <span>{evaluatorName(ev)}</span>
                                  </Stack>
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Box>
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
                          <Grid key={s.evaluator} size={{ xs: 12, sm: 6, lg: 4 }}>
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
                                <Avatar
                                  sx={{
                                    width: 32,
                                    height: 32,
                                    fontSize: 11,
                                    bgcolor: alpha(ACCENT.violet, 0.14),
                                    color: ACCENT.violet,
                                  }}
                                >
                                  {initials(evaluatorName(s.evaluator))}
                                </Avatar>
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
                                {s.topics.join(', ')}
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
            <Stack spacing={3}>
              <Box>
              <Box sx={{ mb: 1.5 }}><SectionHeader level={2} title="ระยะเวลาการประเมิน" description="วันที่เริ่มเปิดให้ประเมิน และวันครบกำหนดส่ง" /></Box>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box>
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
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box>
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
                    </Box>
                  </Grid>
                </Grid>
              </Box>

              <Divider />

              <AssignmentSettings value={draft} onChange={(settings) => setDraft((previous) => ({ ...previous, ...settings }))} />

              <Divider />

              <WizardNotice
                testId="assignment-form-ready-notice"
                tone={stepValid.every(Boolean) && generated > 0 ? 'success' : 'warning'}
                icon={FactCheckIcon}
                title={stepValid.every(Boolean) && generated > 0 ? 'พร้อมบันทึก' : 'ข้อมูลยังไม่ครบ'}
              >
                {stepValid.every(Boolean) && generated > 0
                  ? <>จะสร้างงานประเมิน <strong>{generated}</strong> งาน ({draft.evaluators.length} ผู้ประเมิน × {draft.targets.length} ผู้ถูกประเมิน) ตรวจสอบสรุปด้านซ้ายก่อนกดบันทึก</>
                  : 'กลับไปกรอกขั้นตอนที่ยังไม่มีเครื่องหมายถูกให้ครบ'}
              </WizardNotice>
            </Stack>
          )}
          </CardContent>

          {/* ปุ่มของขั้นตอน — แบบเดียวกับหน้าจัดการสิทธิ์ */}
          <Stack
            direction="row"
            spacing={1}
            sx={{ px: { xs: 2, sm: 3 }, py: 2, borderTop: '1px solid', borderColor: 'divider', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
          >
            <Button variant="solid" color={ACCENT.red} startIcon={CloseRoundedIcon} disabled={saving} onClick={() => void leave()} data-testid="assignment-form-cancel-button">
              ยกเลิก
            </Button>
            <Box sx={{ flex: 1 }} />
            {step > 0 && (
              <Button variant="soft" color={ACCENT.slate} startIcon={ArrowBackRoundedIcon} disabled={saving} onClick={() => setStep((s) => s - 1)} data-testid="assignment-form-previous-button">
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
          </Stack>
        </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
