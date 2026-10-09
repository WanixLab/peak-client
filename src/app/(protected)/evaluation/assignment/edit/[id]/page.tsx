'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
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
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  FORMS,
  EVAL_TYPE_META,
  type EvalType,
  FORMULA_META,
  addAssignment,
  getAssignment,
  getForm,
  getRubric,
  rubricsForForm,
  updateAssignment,
  type Assignment,
  type EvaluatorSplit,
} from '@/data/formManagement';
import { TODAY, fieldHelperSx, fieldLabelSx, initials, uid } from '@/components/assignment/formKit';
import { AssignmentStepConnector, AssignmentStepIcon, STEP_META } from '@/components/assignment/AssignmentStepper';
import WizardNotice from '@/components/assignment/WizardNotice';
import PeopleMultiSelect from '@/components/assignment/PeopleMultiSelect';
import { ReviewFlowNode, ReviewStatTile } from '@/components/assignment/ReviewPreview';

import AssignmentSettings, { DEFAULT_ASSIGNMENT_SETTINGS, AssignmentSettingsSummary, validAssignmentSettings, type AssignmentSettingsValue } from '@/components/assignment/AssignmentSettings';

import CoursePicker from '@/components/assignment/CoursePicker';
import { useAssignmentCourses } from '@/components/assignment/useAssignmentCourses';

interface Draft extends AssignmentSettingsValue {
  description: string;
  type: EvalType;
  course_id: string | null;
  title: string;
  formId: string;
  rubricId: string;
  evaluators: string[];
  targets: string[];
  /** เปิดใช้เมื่อผู้ประเมินแบ่งหัวข้อกัน (แต่ละคนดูแลหัวข้อของตัวเอง ไม่ทับกัน) */
  splitByTopic: boolean;
  /** map จากชื่อหัวข้อ (เกณฑ์) → ชื่อผู้ประเมินที่ดูแลหัวข้อนั้น */
  topicOwner: Record<string, string>;
  assignedDate: Date | null;
  dueDate: Date | null;
}

const EMPTY_DRAFT: Draft = {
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
};

export default function EditAssignmentPage() {
  const params = useParams<{ id: string }>();
  const editingId = params.id;
  const router = useRouter();
  const editingAssignment = getAssignment(editingId ?? '');
  const isEditing = Boolean(editingId);
  const back = () => router.push('/evaluation/assignment');

  const leave = async () => {
    const stay = await alert.confirm(
      'ออกจากหน้านี้?',
      'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป',
      { confirmText: 'อยู่ต่อ', cancelText: 'ออก', dismissible: false },
    );
    if (!stay) back();
  };

  const save = async (assignment: Assignment) => {
    const confirmed = await alert.confirm(
      isEditing ? 'ยืนยันการแก้ไข?' : 'ยืนยันการมอบหมาย?',
      isEditing
        ? `บันทึกการเปลี่ยนแปลงของ “${assignment.title}” ใช่หรือไม่`
        : `สร้างการมอบหมาย “${assignment.title}” จำนวน ${assignment.evaluators.length * assignment.targets.length} งาน ใช่หรือไม่`,
      { confirmText: isEditing ? 'บันทึก' : 'สร้าง', cancelText: 'ยกเลิก', icon: 'success' },
    );
    if (!confirmed) return;

    if (isEditing) {
      updateAssignment(assignment);
      await alert.success('แก้ไขสำเร็จ', `บันทึกการเปลี่ยนแปลง “${assignment.title}” เรียบร้อยแล้ว`);
    } else {
      addAssignment(assignment);
      await alert.success('สร้างการมอบหมายสำเร็จ', `เพิ่ม “${assignment.title}” เรียบร้อยแล้ว`);
    }
    back();
  };

  const [step, setStep] = React.useState(0);
  const [draft, setDraft] = React.useState<Draft>(() => {
    if (!editingAssignment) return EMPTY_DRAFT;

    return {
      is_anonymous: editingAssignment.is_anonymous ?? false,
      can_resubmit: editingAssignment.can_resubmit ?? false,
      max_attempts: editingAssignment.can_resubmit ? (editingAssignment.max_attempts ?? 2) : 1,
      description: editingAssignment.description ?? '',
      type: editingAssignment.type,
      course_id: editingAssignment.course_id ?? null,
      title: editingAssignment.title,
      formId: editingAssignment.formId,
      rubricId: editingAssignment.rubricId,
      evaluators: [...editingAssignment.evaluators],
      targets: [...editingAssignment.targets],
      splitByTopic: Boolean(editingAssignment.topicSplit?.length),
      topicOwner: Object.fromEntries(
        (editingAssignment.topicSplit ?? []).flatMap((split) =>
          split.topics.map((topic) => [topic, split.evaluator]),
        ),
      ),
      assignedDate: new Date(editingAssignment.assignedDate),
      dueDate: new Date(editingAssignment.dueDate),
    };
  });

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const { courses, loading: coursesLoading, error: coursesError, retry: retryCourses } = useAssignmentCourses();
  const selectedCourse = courses.find((course) => course.id === draft.course_id) ?? (
    draft.course_id === null && editingAssignment && !editingAssignment.course_id
      ? courses.find((course) => course.course_code === editingAssignment.subjectCode)
      : undefined
  );
  const form = getForm(draft.formId);
  const rubricOptions = draft.formId ? rubricsForForm(draft.formId) : [];
  const rubric = getRubric(draft.rubricId);
  const mappedCriteria = rubric ? rubric.criteria.filter((c) => c.fieldId).length : 0;
  const generated = draft.evaluators.length * draft.targets.length;
  const activeStepMeta = STEP_META[step];
  const ActiveStepIcon = activeStepMeta.icon;
  const scheduleValid =
    draft.assignedDate != null &&
    draft.dueDate != null &&
    draft.dueDate.getTime() > draft.assignedDate.getTime();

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
    Boolean(draft.formId && draft.rubricId && draft.title.trim() && selectedCourse && !coursesLoading && !coursesError),
    draft.evaluators.length > 0 && draft.targets.length > 0,
    !draft.splitByTopic || allTopicsOwned,
    scheduleValid && validAssignmentSettings(draft),
  ];

  // เมื่อเปลี่ยนแบบฟอร์ม ให้เลือกเกณฑ์แรกของแบบฟอร์มนั้นเป็นค่าเริ่มต้น และล้างการแบ่งหัวข้อเดิม
  const chooseForm = (formId: string) => {
    const rubrics = rubricsForForm(formId);
    setDraft((d) => ({ ...d, formId, rubricId: rubrics[0]?.id ?? '', topicOwner: {} }));
  };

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

  const handleSave = async () => {
    if (!stepValid.every(Boolean) || generated === 0 || !selectedCourse) return;
    await save({
      id: editingAssignment?.id ?? uid('asg-'),
      title: draft.title.trim(),
      description: draft.description.trim(),
      is_anonymous: draft.is_anonymous,
      can_resubmit: draft.can_resubmit,
      max_attempts: draft.can_resubmit ? draft.max_attempts : 1,
      formId: draft.formId,
      rubricId: draft.rubricId,
      type: draft.type,
      course_id: selectedCourse.id,
      subjectCode: selectedCourse.course_code,
      subject: selectedCourse.name,
      evaluators: draft.evaluators,
      targets: draft.targets,
      assignedDate: draft.assignedDate?.toISOString() ?? '',
      dueDate: draft.dueDate?.toISOString() ?? '',
      status: editingAssignment?.status === 'closed'
        ? 'closed'
        : draft.assignedDate && draft.assignedDate > TODAY ? 'scheduled' : 'active',
      submitted: editingAssignment?.submitted ?? 0,
      topicSplit: draft.splitByTopic && splitPreview.length > 0 ? splitPreview : undefined,
    });
  };

  if (isEditing && !editingAssignment) {
    return (
      <Stack spacing={3}>
        <PageHeader title="แก้ไขการมอบหมายงานประเมิน" />
        <Card sx={softCard}>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              ไม่พบการมอบหมายที่ต้องการแก้ไข
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Button variant="soft" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={back}>
                กลับไปหน้ารายการ
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title={isEditing ? 'แก้ไขการมอบหมายงานประเมิน' : 'มอบหมายงานประเมินใหม่'}
        description={isEditing
          ? `แก้ไขข้อมูลของ “${editingAssignment?.title}”`
          : 'จับคู่แบบฟอร์มและเกณฑ์ กำหนดผู้ประเมิน ผู้ถูกประเมิน และระยะเวลาดำเนินการ'}
        actions={
          <Button variant="ghost" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={leave}>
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
                  borderRadius: 2,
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
                onChange={(course) => set('course_id', course?.id ?? '')}
                onRetry={retryCourses}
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
                        value ? FORMS.find((item) => item.id === value)?.name : (
                          <Typography component="span" color="text.disabled">
                            เลือกแบบฟอร์ม
                          </Typography>
                        )
                      }
                    >
                      {FORMS.map((f) => (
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
                  {form.scorableFields.length} ช่องที่ให้คะแนนได้บน <strong>{form.name}</strong> คำนวณด้วย{' '}
                  <strong>{FORMULA_META[rubric.formula].label}</strong> ผ่านที่ ≥ {rubric.passThreshold}%
                </WizardNotice>
              )}
            </Stack>
          )}

          {/* ขั้นที่ 2 — ผู้ประเมิน & ผู้ถูกประเมิน */}
          {step === 1 && (
            <Stack spacing={2}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <PeopleMultiSelect
                    label="ผู้ประเมิน"
                    helperText="ผู้ที่ทำหน้าที่กรอกแบบฟอร์มและให้คะแนน"
                    placeholder="ค้นหาหรือพิมพ์ชื่อผู้ประเมิน…"
                    value={draft.evaluators}
                    color={ACCENT.violet}
                    onChange={(value) => set('evaluators', value)}
                  />
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <PeopleMultiSelect
                    label="ผู้ถูกประเมิน"
                    helperText="บุคคลหรือทีมที่จะได้รับการประเมิน"
                    placeholder="ค้นหาหรือพิมพ์ชื่อผู้ถูกประเมิน…"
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
                  borderRadius: 2.25,
                  cursor: 'pointer',
                  background: draft.splitByTopic
                    ? `linear-gradient(135deg, ${alpha(ACCENT.violet, 0.09)}, ${alpha(ACCENT.blue, 0.045)})`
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
                      borderRadius: 2,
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
                      borderRadius: 2,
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
                            borderRadius: 2,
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
                                borderRadius: 1.5,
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
                                      {initials(value)}
                                    </Avatar>
                                    <span>{value}</span>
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
                                      {initials(ev)}
                                    </Avatar>
                                    <span>{ev}</span>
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
                                borderRadius: 2,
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
                                  {initials(s.evaluator)}
                                </Avatar>
                                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                  <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                                    {s.evaluator}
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
                  borderRadius: 2.5,
                  boxShadow: `0 18px 48px -34px ${alpha(ACCENT.violet, 0.8)}`,
                }}
              >
                <Box
                  sx={{
                    px: { xs: 2, sm: 2.5 },
                    py: 2,
                    background: `linear-gradient(120deg, ${ACCENT.violet}, ${ACCENT.blue})`,
                  }}
                >
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <Avatar
                      variant="rounded"
                      sx={{
                        width: 42,
                        height: 42,
                        bgcolor: alpha('#fff', 0.16),
                        color: '#fff',
                        border: '1px solid',
                        borderColor: alpha('#fff', 0.22),
                        borderRadius: 2,
                      }}
                    >
                      <FactCheckIcon sx={{ fontSize: 23 }} />
                    </Avatar>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff', lineHeight: 1.25 }}>
                        ตรวจสอบก่อนสร้างงาน
                      </Typography>
                      <Typography variant="caption" sx={{ color: alpha('#fff', 0.78) }}>
                        ตรวจสอบความเชื่อมโยงและจำนวนงานทั้งหมดอีกครั้ง
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        px: 1.25,
                        py: 0.5,
                        borderRadius: 99,
                        bgcolor: alpha('#fff', 0.15),
                        border: '1px solid',
                        borderColor: alpha('#fff', 0.2),
                        color: '#fff',
                        fontSize: 12,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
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
                          value={rubric ? FORMULA_META[rubric.formula].label : '—'}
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
                          <ReviewStatTile
                            icon={GroupsIcon}
                            label="ผู้ประเมิน"
                            value={draft.evaluators.length}
                            color={ACCENT.violet}
                          />
                        </Grid>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <ReviewStatTile
                            icon={FlagIcon}
                            label="ผู้ถูกประเมิน"
                            value={draft.targets.length}
                            color={ACCENT.cyan}
                          />
                        </Grid>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <ReviewStatTile
                            icon={PlaylistAddCheckIcon}
                            label="งานที่จะสร้าง"
                            value={generated}
                            color={ACCENT.green}
                          />
                        </Grid>
                        <Grid size={{ xs: 6, lg: 3 }}>
                          <ReviewStatTile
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
                            borderRadius: 2,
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
                                    borderRadius: 1.5,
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
                                    {initials(s.evaluator)}
                                  </Avatar>
                                  <Typography variant="body2" sx={{ flexGrow: 1, fontWeight: 600 }} noWrap>
                                    {s.evaluator}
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
          <Button variant="solid" color={ACCENT.red} onClick={leave}>
            ยกเลิก
          </Button>
          {step > 0 && (
            <Button variant="solid" color={ACCENT.amber} onClick={() => setStep((s) => s - 1)}>
              ย้อนกลับ
            </Button>
          )}
          {step < STEP_META.length - 1 ? (
            <Button
              variant="solid"
              color={ACCENT.green}
              disabled={!stepValid[step]}
              onClick={() => setStep((s) => s + 1)}
            >
              ถัดไป
            </Button>
          ) : (
            <Button
              variant="solid"
              color={ACCENT.green}
              disabled={!stepValid.every(Boolean) || generated === 0}
              onClick={handleSave}
            >
              {isEditing ? 'บันทึกการแก้ไข' : 'สร้างการมอบหมาย'}
            </Button>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}
