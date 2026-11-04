'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Avatar,
  Box,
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
  Step,
  StepLabel,
  Stepper,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { thTH } from '@mui/x-date-pickers/locales';
import { th } from 'date-fns/locale';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import DynamicFormIcon from '@mui/icons-material/DynamicForm';
import RuleIcon from '@mui/icons-material/Rule';
import GradeIcon from '@mui/icons-material/Grade';
import GroupsIcon from '@mui/icons-material/Groups';
import FlagIcon from '@mui/icons-material/Flag';
import EventIcon from '@mui/icons-material/Event';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LinkIcon from '@mui/icons-material/Link';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard, RADIUS } from '@/theme/surfaces';
import {
  EVAL_TYPE_META,
  type EvalType,
  FORMULA_META,
  type EvaluatorSplit,
  type Formula,
} from '@/data/formManagement';
import { fieldHelperSx, fieldLabelSx, initials, serverDate } from '@/components/assignment/formKit';
import { AssignmentStepConnector, AssignmentStepIcon, STEP_META } from '@/components/assignment/AssignmentStepper';
import WizardNotice from '@/components/assignment/WizardNotice';
import CandidateMultiSelect from '@/components/assignment/CandidateMultiSelect';
import { ReviewFlowNode } from '@/components/assignment/ReviewPreview';
import KpiCard from '@/components/common/KpiCard';

import AssignmentSettings, { DEFAULT_ASSIGNMENT_SETTINGS, AssignmentSettingsSummary, validAssignmentSettings, type AssignmentSettingsValue } from '@/components/assignment/AssignmentSettings';

import CoursePicker from '@/components/assignment/CoursePicker';
import SeriesPicker, { EMPTY_SERIES_LINK, SeriesLinkSummary, seriesLinkFromAssignment, seriesLinkPayload, useCourseSeries, validSeriesLink, type SeriesLinkValue } from '@/components/assignment/SeriesPicker';
import { useAssignmentCourses } from '@/components/assignment/useAssignmentCourses';
import { useAssignmentForms } from '@/components/assignment/useAssignmentForms';
import { useAssignmentCandidates } from '@/components/assignment/useAssignmentCandidates';
import { create as createAssignment, update as updateAssignment } from '@/services/evaluatorAssignmentService';
import type { AssignmentTargetType, CreateEvaluatorAssignmentInput, EvaluatorAssignmentDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { SCORING_MODE_META } from '@/components/form-management/rubric/rubricConfig';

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
  /** ชุดการประเมินหลายวงรอบที่งานนี้สังกัด */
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
  assignedDate: new Date(2026, 6, 18, 9, 0),
  dueDate: new Date(2026, 6, 25, 17, 0),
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
        `บันทึกการเปลี่ยนแปลงของ “${input.title}” ใช่หรือไม่`,
        { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
      )
      : await alert.confirm(
        'ยืนยันการมอบหมาย?',
        `สร้างการมอบหมาย “${input.title}” จำนวน ${input.evaluator_user_ids.length * input.targets.length} งาน ใช่หรือไม่`,
        { confirmText: 'สร้าง', cancelText: 'ยกเลิก', icon: 'success' },
      );
    if (!confirmed) return;

    setSaving(true);
    try {
      if (assignment) {
        await updateAssignment(assignment.id, input);
        await alert.success('แก้ไขสำเร็จ', `บันทึกการเปลี่ยนแปลง “${input.title}” เรียบร้อยแล้ว`);
      } else {
        await createAssignment(input);
        await alert.success('สร้างการมอบหมายสำเร็จ', `เพิ่ม “${input.title}” เรียบร้อยแล้ว`);
      }
      back();
    } catch (error) {
      if (assignment) await alert.error('แก้ไขไม่สำเร็จ', errorMessage(error, 'แก้ไขการมอบหมายไม่สำเร็จ'));
      else await alert.error('สร้างการมอบหมายไม่สำเร็จ', errorMessage(error, 'สร้างการมอบหมายไม่สำเร็จ'));
    } finally {
      setSaving(false);
    }
  };

  const [step, setStep] = React.useState(0);
  const [saving, setSaving] = React.useState(false);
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
  const ActiveStepIcon = activeStepMeta.icon;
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
    !draft.splitByTopic || allTopicsOwned,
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
    if (step === 2 && draft.splitByTopic) {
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

  return (
    <Stack spacing={3}>
      <PageHeader
        title={mode === 'edit' ? 'แก้ไขการมอบหมายงานประเมิน' : 'มอบหมายงานประเมินใหม่'}
        description={assignment
          ? `แก้ไขข้อมูลของ “${assignment.title}”`
          : 'จับคู่แบบฟอร์มและเกณฑ์ กำหนดผู้ประเมิน ผู้ถูกประเมิน และระยะเวลาดำเนินการ'}
        actions={
          <Button variant="ghost" color={ACCENT.violet} startIcon={ArrowBackIcon} disabled={saving} onClick={leave}>
            กลับ
          </Button>
        }
      />

      <Stack spacing={2.5}>
        <Card sx={softCard}>
          <CardContent sx={{ p: { xs: 2, sm: 3 }, '&:last-child': { pb: { xs: 2, sm: 3 } } }}>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Avatar
                variant="rounded"
                sx={{
                  bgcolor: alpha(ACCENT.violet, 0.14),
                  color: ACCENT.violet,
                  width: 44,
                  height: 44,
                  borderRadius: RADIUS.card,
                  fontWeight: 700,
                }}
              >
                <ActiveStepIcon />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" sx={{ fontWeight: 500, lineHeight: 1.25 }}>
                  {activeStepMeta.label}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ขั้นตอนที่ {step + 1} จาก {STEP_META.length} · {activeStepMeta.description}
                </Typography>
              </Box>
            </Stack>
            <Box
              sx={{
                mt: 1.5,
                mx: -0.75,
                px: 0.75,
                pt: 1.75,
                pb: 1.5,
                overflowX: 'auto',
              }}
            >
              <Stepper
                alternativeLabel
                activeStep={step}
                connector={<AssignmentStepConnector />}
                sx={{
                  minWidth: { xs: 680, md: 0 },
                  '& .MuiStepLabel-label': {
                    mt: 1,
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'text.secondary',
                    transition: 'color .2s ease',
                  },
                  '& .MuiStepLabel-label.Mui-active': {
                    color: ACCENT.violet,
                    fontWeight: 700,
                  },
                  '& .MuiStepLabel-label.Mui-completed': {
                    color: ACCENT.green,
                    fontWeight: 700,
                  },
                }}
              >
                {STEP_META.map(({ label }) => (
                  <Step key={label}>
                    <StepLabel slots={{ stepIcon: AssignmentStepIcon }}>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            </Box>
          </CardContent>
        </Card>

        <Card sx={softCard}>
          <CardContent
            sx={{
              p: { xs: 2, sm: 3 },
              minHeight: 360,
              '&:last-child': { pb: { xs: 2, sm: 3 } },
            }}
          >
          {/* ขั้นที่ 1 — แบบฟอร์ม & เกณฑ์ */}
          {step === 0 && (
            <Stack spacing={2}>
              <FormControl fullWidth required>
                <FormLabel sx={fieldLabelSx}>ชื่อการมอบหมาย</FormLabel>
                <OutlinedInput
                  value={draft.title}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder="เช่น สอบป้องกันโปรเจกต์ — รอบกรรมการ"
                />
                <FormHelperText sx={fieldHelperSx}>
                  ชื่อที่จะแสดงในรายการมอบหมายและงานประเมิน
                </FormHelperText>
              </FormControl>

              <FormControl fullWidth>
                <FormLabel sx={fieldLabelSx} htmlFor="assignment-description">คำอธิบายการประเมิน</FormLabel>
                <OutlinedInput id="assignment-description" multiline minRows={3} value={draft.description} onChange={(e) => set('description', e.target.value)} placeholder="คำชี้แจงหรือรายละเอียดเพิ่มเติมสำหรับการประเมิน" />
              </FormControl>
              <FormControl fullWidth>
                <FormLabel sx={fieldLabelSx} id="evaluation-type-label">ประเภทการประเมิน</FormLabel>
                <Select labelId="evaluation-type-label" value={draft.type} onChange={(e) => set('type', e.target.value as EvalType)}>
                  {Object.entries(EVAL_TYPE_META).map(([value, meta]) => <MenuItem key={value} value={value}>{meta.label}</MenuItem>)}
                </Select>
              </FormControl>
              <CoursePicker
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
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <FormControl fullWidth required>
                    <FormLabel sx={fieldLabelSx}>แบบฟอร์มประเมิน</FormLabel>
                    <Select
                      value={draft.formId}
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
                            <DynamicFormIcon sx={{ fontSize: 18, color: ACCENT.blue }} />
                            <span>{f.name}</span>
                          </Stack>
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText sx={fieldHelperSx}>
                      เลือกแบบฟอร์มที่ผู้ประเมินจะใช้กรอกคะแนน
                      {mode === 'add' && (
                        <>
                          {' '}· ยังไม่มีแบบฟอร์มที่พร้อม?{' '}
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
                  <FormControl fullWidth required disabled={!draft.formId}>
                    <FormLabel sx={fieldLabelSx}>เกณฑ์ให้คะแนน</FormLabel>
                    <Select
                      value={draft.rubricId}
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
                            <RuleIcon sx={{ fontSize: 18, color: ACCENT.cyan }} />
                            <span>{r.name}</span>
                            {r.scoring_mode && (
                              <Chip
                                size="sm"
                                variant="soft"
                                color={r.scoring_mode === 'FIELD' ? ACCENT.cyan : ACCENT.violet}
                                label={SCORING_MODE_META[r.scoring_mode].short}
                              />
                            )}
                          </Stack>
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText sx={fieldHelperSx}>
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
                  <strong>{(FORMULA_META[rubric.formula_type as Formula]?.label ?? rubric.formula_type)}</strong> ผ่านที่ ≥ {rubric.pass_threshold}%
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
                    label="ผู้ประเมิน"
                    helperText="ผู้ที่ทำหน้าที่กรอกแบบฟอร์มและให้คะแนน"
                    placeholder="ค้นหาหรือพิมพ์ชื่อผู้ประเมิน…"
                    options={evaluatorOptions}
                    loading={candidatesLoading}
                    value={draft.evaluators}
                    color={ACCENT.violet}
                    onChange={(value) => set('evaluators', value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <CandidateMultiSelect
                    label="ผู้ถูกประเมิน"
                    helperText="บุคคลหรือทีมที่จะได้รับการประเมิน"
                    placeholder="ค้นหาหรือพิมพ์ชื่อผู้ถูกประเมิน…"
                    options={targetOptions}
                    loading={candidatesLoading}
                    value={draft.targets}
                    color={ACCENT.cyan}
                    onChange={(value) => set('targets', value)}
                  />
                </Grid>
              </Grid>

              <WizardNotice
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
          {step === 2 && (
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
                      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                        แบ่งหัวข้อระหว่างผู้ประเมิน
                      </Typography>
                      <Chip
                        label={draft.splitByTopic ? 'เปิดใช้งาน' : 'ไม่แบ่งหัวข้อ'}
                        color={draft.splitByTopic ? ACCENT.violet : ACCENT.slate}
                        variant="soft"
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
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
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
                                fontWeight: 700,
                                bgcolor: alpha(ACCENT.cyan, 0.14),
                                color: ACCENT.cyan,
                                borderRadius: RADIUS.card,
                              }}
                            >
                              {i + 1}
                            </Avatar>
                            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.45 }}>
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
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25 }}>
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
                                  <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                                    {evaluatorName(s.evaluator)}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    รับผิดชอบ {s.topics.length} หัวข้อ
                                  </Typography>
                                </Box>
                                <Chip
                                  label={s.topics.length}
                                  color={ACCENT.violet}
                                  variant="soft"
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
                                {s.topics.join(' · ')}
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
            <Stack spacing={2}>
              <LocalizationProvider
                dateAdapter={AdapterDateFns}
                adapterLocale={th}
                localeText={thTH.components.MuiLocalizationProvider.defaultProps.localeText}
              >
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 }, height: '100%' })}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                        <Avatar
                          variant="rounded"
                          sx={{ width: 34, height: 34, bgcolor: alpha(ACCENT.blue, 0.12), color: ACCENT.blue }}
                        >
                          <EventIcon sx={{ fontSize: 19 }} />
                        </Avatar>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          เริ่มการประเมิน
                        </Typography>
                      </Stack>
                      <FormControl fullWidth required error={!draft.assignedDate}>
                        <FormLabel sx={fieldLabelSx}>วันที่และเวลาเริ่มต้น</FormLabel>
                        <DateTimePicker
                          value={draft.assignedDate}
                          onChange={(value) => set('assignedDate', value)}
                          format="dd/MM/yyyy HH:mm"
                          ampm={false}
                          minutesStep={5}
                          slotProps={{
                            textField: { fullWidth: true, error: !draft.assignedDate },
                            actionBar: { actions: ['clear', 'today', 'cancel', 'accept'] },
                          }}
                          sx={{ width: '100%' }}
                        />
                        <FormHelperText sx={fieldHelperSx}>
                          ระบบจะเปิดงานให้ผู้ประเมินตามเวลานี้
                        </FormHelperText>
                      </FormControl>
                    </Box>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 }, height: '100%' })}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
                        <Avatar
                          variant="rounded"
                          sx={{ width: 34, height: 34, bgcolor: alpha(ACCENT.amber, 0.13), color: ACCENT.amber }}
                        >
                          <PendingActionsIcon sx={{ fontSize: 19 }} />
                        </Avatar>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          สิ้นสุดการประเมิน
                        </Typography>
                      </Stack>
                      <FormControl fullWidth required error={!scheduleValid}>
                        <FormLabel sx={fieldLabelSx}>วันที่และเวลาครบกำหนด</FormLabel>
                        <DateTimePicker
                          value={draft.dueDate}
                          onChange={(value) => set('dueDate', value)}
                          minDateTime={draft.assignedDate ?? undefined}
                          format="dd/MM/yyyy HH:mm"
                          ampm={false}
                          minutesStep={5}
                          slotProps={{
                            textField: { fullWidth: true, error: !scheduleValid },
                            actionBar: { actions: ['clear', 'today', 'cancel', 'accept'] },
                          }}
                          sx={{ width: '100%' }}
                        />
                        <FormHelperText sx={fieldHelperSx}>
                          {scheduleValid
                            ? 'หลังเวลานี้งานจะถือว่าครบกำหนด'
                            : 'วันครบกำหนดต้องอยู่หลังวันเริ่มต้น'}
                        </FormHelperText>
                      </FormControl>
                    </Box>
                  </Grid>
                </Grid>
              </LocalizationProvider>

              <AssignmentSettings value={draft} onChange={(settings) => setDraft((previous) => ({ ...previous, ...settings }))} />

              <Card
                sx={{
                  overflow: 'hidden',
                  border: '1px solid',
                  borderColor: alpha(ACCENT.violet, 0.14),
                  borderRadius: RADIUS.card,
                  boxShadow: `0 18px 48px -34px ${alpha(ACCENT.violet, 0.8)}`,
                }}
              >
                <Box
                  sx={{
                    px: { xs: 2, sm: 2.5 },
                    py: 2,
                    background: ACCENT.violet,
                  }}
                >
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <Avatar
                      variant="rounded"
                      sx={(theme) => ({
                        width: 42,
                        height: 42,
                        bgcolor: alpha(theme.palette.common.white, 0.16),
                        color: theme.palette.common.white,
                        border: '1px solid',
                        borderColor: alpha(theme.palette.common.white, 0.22),
                        borderRadius: RADIUS.card,
                      })}
                    >
                      <FactCheckIcon sx={{ fontSize: 23 }} />
                    </Avatar>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={(theme) => ({ fontWeight: 700, color: theme.palette.common.white, lineHeight: 1.25 })}>
                        ตรวจสอบก่อนสร้างงาน
                      </Typography>
                      <Typography variant="caption" sx={(theme) => ({ color: alpha(theme.palette.common.white, 0.78) })}>
                        ตรวจสอบความเชื่อมโยงและจำนวนงานทั้งหมดอีกครั้ง
                      </Typography>
                    </Box>
                    <Box
                      sx={(theme) => ({
                        px: 1.25,
                        py: 0.5,
                        borderRadius: RADIUS.chip,
                        bgcolor: alpha(theme.palette.common.white, 0.15),
                        border: '1px solid',
                        borderColor: alpha(theme.palette.common.white, 0.2),
                        color: theme.palette.common.white,
                        fontSize: 12,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      })}
                    >
                      {stepValid.every(Boolean) ? 'พร้อมบันทึก' : 'ตรวจสอบข้อมูล'}
                    </Box>
                  </Stack>
                </Box>

                <CardContent
                  sx={{
                    p: { xs: 2, sm: 2.5 },
                    bgcolor: 'background.paper',
                    '&:last-child': { pb: { xs: 2, sm: 2.5 } },
                  }}
                >
                  <Box sx={{ mb: 2.5 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>ประเภท: {EVAL_TYPE_META[draft.type].label} · รายวิชา: {selectedCourse ? selectedCourse.course_code + ' — ' + selectedCourse.name : 'ยังไม่ได้เลือกรายวิชา'}</Typography>
                    {draft.description && <Typography variant="body2" sx={{ mb: 1, whiteSpace: 'pre-wrap' }}>{draft.description}</Typography>}
                    <AssignmentSettingsSummary value={draft} />
                    <SeriesLinkSummary value={draft.series} series={selectedSeries} />
                  </Box>
                  <Stack spacing={2.25}>
                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25 }}>
                        ลำดับการประเมิน
                      </Typography>
                      <Stack
                        direction={{ xs: 'column', md: 'row' }}
                        spacing={1}
                        sx={{ alignItems: { xs: 'stretch', md: 'center' } }}
                      >
                        <ReviewFlowNode
                          icon={DynamicFormIcon}
                          label="แบบฟอร์ม"
                          value={form?.name ?? '—'}
                          color={ACCENT.blue}
                        />
                        <ArrowForwardIcon
                          sx={{
                            flexShrink: 0,
                            color: alpha(ACCENT.violet, 0.35),
                            transform: { xs: 'rotate(90deg)', md: 'none' },
                            alignSelf: 'center',
                          }}
                        />
                        <ReviewFlowNode
                          icon={RuleIcon}
                          label="เกณฑ์ให้คะแนน"
                          value={rubric?.name ?? '—'}
                          color={ACCENT.cyan}
                        />
                        <ArrowForwardIcon
                          sx={{
                            flexShrink: 0,
                            color: alpha(ACCENT.violet, 0.35),
                            transform: { xs: 'rotate(90deg)', md: 'none' },
                            alignSelf: 'center',
                          }}
                        />
                        <ReviewFlowNode
                          icon={GradeIcon}
                          label="ผลลัพธ์"
                          value={rubric ? (FORMULA_META[rubric.formula_type as Formula]?.label ?? rubric.formula_type) : '—'}
                          color={ACCENT.green}
                        />
                      </Stack>
                    </Box>

                    <Divider />

                    <Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25 }}>
                        ภาพรวมงานที่จะสร้าง
                      </Typography>
                      <Grid container spacing={1.25}>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <KpiCard
                            variant="compact"
                            icon={GroupsIcon}
                            label="ผู้ประเมิน"
                            value={draft.evaluators.length}
                            color={ACCENT.violet}
                          />
                        </Grid>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <KpiCard
                            variant="compact"
                            icon={FlagIcon}
                            label="ผู้ถูกประเมิน"
                            value={draft.targets.length}
                            color={ACCENT.cyan}
                          />
                        </Grid>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <KpiCard
                            variant="compact"
                            icon={PlaylistAddCheckIcon}
                            label="งานที่จะสร้าง"
                            value={generated}
                            color={ACCENT.green}
                          />
                        </Grid>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <KpiCard
                            variant="compact"
                            icon={RuleIcon}
                            label="เกณฑ์ให้คะแนน"
                            value={mappedCriteria}
                            color={ACCENT.blue}
                          />
                        </Grid>
                      </Grid>
                    </Box>

                    {draft.splitByTopic && splitPreview.length > 0 && (
                      <>
                        <Divider />
                        <Box
                          sx={{
                            p: 1.75,
                            borderRadius: RADIUS.card,
                            bgcolor: alpha(ACCENT.violet, 0.045),
                            border: '1px solid',
                            borderColor: alpha(ACCENT.violet, 0.12),
                          }}
                        >
                          <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            spacing={1}
                            sx={{ justifyContent: 'space-between', mb: 1.25 }}
                          >
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                              <RuleIcon sx={{ fontSize: 18, color: ACCENT.violet }} />
                              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                แบ่งหัวข้อระหว่างผู้ประเมิน
                              </Typography>
                            </Stack>
                            <Typography variant="caption" color="text.secondary">
                              {criteria.length} หัวข้อ · ไม่ทับกัน
                            </Typography>
                          </Stack>
                          <Grid container spacing={1}>
                            {splitPreview.map((s) => (
                              <Grid key={s.evaluator} size={{ xs: 12, sm: 6, lg: 4 }}>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  sx={{
                                    alignItems: 'center',
                                    p: 1,
                                    borderRadius: RADIUS.card,
                                    bgcolor: 'background.paper',
                                  }}
                                >
                                  <Avatar
                                    sx={{
                                      width: 28,
                                      height: 28,
                                      fontSize: 10,
                                      bgcolor: alpha(ACCENT.violet, 0.13),
                                      color: ACCENT.violet,
                                    }}
                                  >
                                    {initials(evaluatorName(s.evaluator))}
                                  </Avatar>
                                  <Typography variant="body2" sx={{ flexGrow: 1, fontWeight: 600 }} noWrap>
                                    {evaluatorName(s.evaluator)}
                                  </Typography>
                                  <Chip
                                    label={`${s.topics.length} หัวข้อ`}
                                    color={ACCENT.violet}
                                    variant="soft"
                                    size="sm"
                                  />
                                </Stack>
                              </Grid>
                            ))}
                          </Grid>
                        </Box>
                      </>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Stack>
          )}
          </CardContent>
        </Card>

        <Stack
          direction="row"
          spacing={1}
          sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', gap: 1 }}
        >
          <Button variant="solid" color={ACCENT.red} disabled={saving} onClick={leave}>
            ยกเลิก
          </Button>
          {step > 0 && (
            <Button variant="solid" color={ACCENT.amber} disabled={saving} onClick={() => setStep((s) => s - 1)}>
              ย้อนกลับ
            </Button>
          )}
          {step < STEP_META.length - 1 ? (
            <Button
              variant="solid"
              color={ACCENT.green}
              disabled={!stepValid[step]}
              onClick={goNext}
            >
              ถัดไป
            </Button>
          ) : (
            <Button
              variant="solid"
              color={ACCENT.green}
              disabled={!stepValid.every(Boolean) || generated === 0}
              loading={saving}
              onClick={handleSave}
            >
              {mode === 'edit' ? 'บันทึกการแก้ไข' : 'สร้างการมอบหมาย'}
            </Button>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}
