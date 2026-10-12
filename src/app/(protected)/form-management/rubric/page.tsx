"use client";

import * as React from "react";
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Collapse,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/AddRounded";
import AutoFixIcon from "@mui/icons-material/AutoFixHighOutlined";
import CheckIcon from "@mui/icons-material/CheckCircleRounded";
import DeleteIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditIcon from "@mui/icons-material/EditOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FormulaIcon from "@mui/icons-material/FunctionsOutlined";
import LinkIcon from "@mui/icons-material/LinkOutlined";
import LockIcon from "@mui/icons-material/LockClockOutlined";
import RefreshIcon from "@mui/icons-material/RefreshRounded";
import RuleIcon from "@mui/icons-material/RuleOutlined";
import ScaleIcon from "@mui/icons-material/ScaleOutlined";
import TuneIcon from "@mui/icons-material/TuneRounded";
import { alert } from "@/components/alert/AlertProvider";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import KpiCard from "@/components/common/KpiCard";
import PageHeader from "@/components/common/PageHeader";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
import { usePagePermission } from "@/components/layout/PagePermission";
import type {
  FormDto,
  FormVersionDetailDto,
  RubricCriterionDto,
  RubricDto,
  RubricLevelDto,
  SaveRubricCriterionInput,
  SaveRubricInput,
  SaveRubricLevelInput,
  StatusDto,
} from "@/models";
import { ACTIVE_STATUS_CODE, ARCHIVED_STATUS_CODE } from "@/models";
import { getFormVersion, listForms } from "@/services/formManagementService";
import {
  applyRubricLevelTemplate,
  createRubric,
  createRubricCriterion,
  createRubricLevel,
  deleteRubric,
  deleteRubricCriterion,
  deleteRubricLevel,
  generateRubricCriteriaFromFields,
  getRubricMetadata,
  listRubrics,
  updateRubric,
  updateRubricCriterion,
  updateRubricLevel,
} from "@/services/scoringRubricService";
import * as statusService from "@/services/statusService";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";
import CriterionDialog from "@/components/form-management/rubric/CriterionDialog";
import LevelDialog from "@/components/form-management/rubric/LevelDialog";
import RubricDialog from "@/components/form-management/rubric/RubricDialog";
import {
  DEFAULT_METADATA,
  FORMULA_HELP,
  FORMULA_LABEL,
  messageOf,
  num,
  rubricWeight,
  type FieldChoice,
} from "@/components/form-management/rubric/rubricConfig";

export default function RubricConfigPage() {
  const { canManage, isViewOnly } = usePagePermission();
  const [forms, setForms] = React.useState<FormDto[]>([]);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [metadata, setMetadata] = React.useState(DEFAULT_METADATA);
  const [formId, setFormId] = React.useState("");
  const [versionId, setVersionId] = React.useState("");
  const [version, setVersion] = React.useState<FormVersionDetailDto | null>(
    null,
  );
  const [rubrics, setRubrics] = React.useState<RubricDto[]>([]);
  const [rubricId, setRubricId] = React.useState("");
  const [initialLoading, setInitialLoading] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const sequence = React.useRef(0);
  const [rubricOpen, setRubricOpen] = React.useState(false);
  const [editingRubric, setEditingRubric] = React.useState<RubricDto | null>(
    null,
  );
  const [criterionOpen, setCriterionOpen] = React.useState(false);
  const [editingCriterion, setEditingCriterion] =
    React.useState<RubricCriterionDto | null>(null);
  const [levelOpen, setLevelOpen] = React.useState(false);
  const [rubricGuideOpen, setRubricGuideOpen] = React.useState(true);
  const [levelCriterion, setLevelCriterion] =
    React.useState<RubricCriterionDto | null>(null);
  const [editingLevel, setEditingLevel] = React.useState<RubricLevelDto | null>(
    null,
  );

  React.useEffect(() => {
    let active = true;
    void Promise.all([
      listForms({
        page: 0,
        page_size: 100,
        is_template: false,
        archived: false,
        sort_field: "updated_at",
        sort_dir: "desc",
      }),
      statusService.list(),
      getRubricMetadata(),
    ])
      .then(([formResult, statusResult, metadataResult]) => {
        if (!active) return;
        setForms(formResult.items);
        setStatuses(statusResult);
        setMetadata(metadataResult);
        const firstForm = formResult.items[0];
        setFormId(firstForm?.id ?? "");
        setVersionId(
          firstForm?.versions.find((item) => !item.published_at)?.id ??
            firstForm?.versions[0]?.id ??
            "",
        );
        setError(null);
      })
      .catch((reason: unknown) => {
        if (active) setError(messageOf(reason));
      })
      .finally(() => {
        if (active) setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const form = React.useMemo(
    () => forms.find((item) => item.id === formId) ?? null,
    [formId, forms],
  );
  const load = React.useCallback(async (id: string) => {
    await Promise.resolve();
    if (!id) {
      setVersion(null);
      setRubrics([]);
      setRubricId("");
      return;
    }
    const current = ++sequence.current;
    setLoading(true);
    try {
      const [versionResult, rubricResult] = await Promise.all([
        getFormVersion(id),
        listRubrics(id),
      ]);
      if (current !== sequence.current) return;
      setVersion(versionResult);
      setRubrics(rubricResult);
      setRubricId((selected) =>
        rubricResult.some((item) => item.id === selected)
          ? selected
          : (rubricResult[0]?.id ?? ""),
      );
      setError(null);
    } catch (reason) {
      if (current === sequence.current) setError(messageOf(reason));
    } finally {
      if (current === sequence.current) setLoading(false);
    }
  }, []);
  React.useEffect(() => {
    // This effect synchronizes the selected version with two remote resources.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(versionId);
  }, [load, versionId]);

  const selected = rubrics.find((item) => item.id === rubricId) ?? null;
  const selectedMode = React.useMemo<
    "field" | "rubric" | "mixed" | null
  >(() => {
    if (!selected?.rubric_criteria.length) return null;
    const modes = new Set(
      selected.rubric_criteria.map((criterion) =>
        criterion.field_id ? "field" : "rubric",
      ),
    );
    return modes.size > 1
      ? "mixed"
      : (modes.values().next().value as "field" | "rubric");
  }, [selected]);
  const versionSummary =
    form?.versions.find((item) => item.id === versionId) ?? null;
  const editable = Boolean(
    canManage &&
    !isViewOnly &&
    form?.can_manage === true &&
    form.statuses.code !== ARCHIVED_STATUS_CODE &&
    versionSummary &&
    !versionSummary.published_at,
  );
  const allFields = React.useMemo<FieldChoice[]>(
    () =>
      version?.form_sections.flatMap((section) =>
        section.form_fields.map((field) => ({
          id: field.id,
          label: field.label,
          section: section.label,
          scored: Boolean(field.form_field_scoring),
          scoringType: field.form_field_scoring?.scoring_type ?? null,
          minScore:
            field.form_field_scoring?.min_score == null
              ? null
              : num(field.form_field_scoring.min_score),
          maxScore:
            field.form_field_scoring?.max_score == null
              ? null
              : num(field.form_field_scoring.max_score),
          weight:
            field.form_field_scoring?.weight == null
              ? null
              : num(field.form_field_scoring.weight),
        })),
      ) ?? [],
    [version],
  );
  const allScoredFields = React.useMemo(
    () => allFields.filter((field) => field.scored),
    [allFields],
  );
  const scoredFields = React.useMemo(
    () => allScoredFields.filter((field) => field.weight != null),
    [allScoredFields],
  );
  const formWeightTotal = scoredFields.reduce(
    (sum, field) => sum + num(field.weight),
    0,
  );
  const formScoringReady =
    allScoredFields.length > 0 &&
    scoredFields.length === allScoredFields.length &&
    Math.abs(formWeightTotal - 100) < 0.001;
  const availableScoredFields = React.useMemo(
    () =>
      scoredFields.filter(
        (field) =>
          !selected?.rubric_criteria.some(
            (criterion) =>
              criterion.field_id === field.id &&
              criterion.id !== editingCriterion?.id,
          ),
      ),
    [editingCriterion?.id, scoredFields, selected],
  );
  const fieldMap = React.useMemo(
    () => new Map(allFields.map((item) => [item.id, item])),
    [allFields],
  );
  const selectedWeight = selected ? rubricWeight(selected) : 0;
  const refresh = () => load(versionId);
  const run = async (operation: () => Promise<void>, success?: string) => {
    setSaving(true);
    try {
      await operation();
      await refresh();
      if (success) await alert.success(success);
    } catch (reason) {
      await alert.error("ทำรายการไม่สำเร็จ", messageOf(reason));
    } finally {
      setSaving(false);
    }
  };

  const saveRubric = async (input: SaveRubricInput) => {
    let savedId = editingRubric?.id ?? "";
    await run(async () => {
      const result = editingRubric
        ? await updateRubric(editingRubric.id, input)
        : await createRubric(versionId, input);
      savedId = result.id;
      setRubricOpen(false);
    }, "บันทึก Rubric แล้ว");
    if (savedId) setRubricId(savedId);
  };
  const saveCriterion = (input: SaveRubricCriterionInput) =>
    run(async () => {
      if (!selected) return;
      if (editingCriterion)
        await updateRubricCriterion(editingCriterion.id, input);
      else await createRubricCriterion(selected.id, input);
      setCriterionOpen(false);
    }, "บันทึกหัวข้อเกณฑ์แล้ว");
  const saveLevel = (input: SaveRubricLevelInput) =>
    run(async () => {
      if (!levelCriterion) return;
      if (editingLevel) await updateRubricLevel(editingLevel.id, input);
      else await createRubricLevel(levelCriterion.id, input);
      setLevelOpen(false);
    }, "บันทึกระดับคะแนนแล้ว");
  const generateCriteria = async () => {
    if (!selected) return;
    const confirmed = await alert.confirm(
      "สร้างหัวข้อจากคำถามให้คะแนนทั้งหมด?",
      "ระบบจะสร้างเฉพาะคำถามที่ตั้งค่าคะแนนและน้ำหนักไว้ พร้อมล็อก Rubric นี้เป็นโหมดใช้คะแนนจากคำถาม",
      { confirmText: "สร้างหัวข้อทั้งหมด", cancelText: "ยกเลิก" },
    );
    if (!confirmed) return;
    await run(
      () => generateRubricCriteriaFromFields(selected.id).then(() => undefined),
      "สร้างและซิงก์หัวข้อจาก Form แล้ว",
    );
  };
  const applyLevelTemplate = async (
    criterion: RubricCriterionDto,
    templateCode: "five_level" | "three_level",
    templateName: string,
  ) => {
    const confirmed = await alert.confirm(
      `ใช้แม่แบบ “${templateName}”?`,
      "ระบบจะสร้างชื่อระดับ คะแนน และคำอธิบายให้ทันที จากนั้นสามารถแก้ไขแต่ละระดับได้",
      { confirmText: "ใช้แม่แบบ", cancelText: "ยกเลิก" },
    );
    if (!confirmed) return;
    await run(
      () =>
        applyRubricLevelTemplate(criterion.id, templateCode).then(
          () => undefined,
        ),
      `เพิ่ม${templateName}แล้ว`,
    );
  };
  const confirmDelete = async (
    title: string,
    detail: string,
    operation: () => Promise<void>,
  ) => {
    if (
      !(await alert.confirm(title, detail, {
        confirmText: "ลบ",
        cancelText: "ยกเลิก",
        danger: true,
      }))
    )
      return;
    await run(operation, "ลบข้อมูลแล้ว");
  };
  const distribute = async () => {
    if (!selected?.rubric_criteria.length) return;
    if (
      !(await alert.confirm(
        "เฉลี่ยน้ำหนักทุกหัวข้อ?",
        "ระบบจะแบ่งน้ำหนักรวม 100% ให้ใกล้เคียงกันที่สุด",
        { confirmText: "เฉลี่ยน้ำหนัก", cancelText: "ยกเลิก" },
      ))
    )
      return;
    const count = selected.rubric_criteria.length;
    const base = Math.floor(10_000 / count);
    const remainder = 10_000 - base * count;
    const updates = selected.rubric_criteria.map((criterion, index) => ({
      criterion,
      target: (base + (index < remainder ? 1 : 0)) / 100,
    }));
    const ordered = [
      ...updates.filter((item) => item.target <= num(item.criterion.weight)),
      ...updates.filter((item) => item.target > num(item.criterion.weight)),
    ];
    await run(async () => {
      for (const item of ordered)
        await updateRubricCriterion(item.criterion.id, { weight: item.target });
    }, "เฉลี่ยน้ำหนักครบ 100% แล้ว");
  };
  const openRubric = (item: RubricDto | null) => {
    setEditingRubric(item);
    setRubricOpen(true);
  };
  const openCriterion = (item: RubricCriterionDto | null) => {
    setEditingCriterion(item);
    setCriterionOpen(true);
  };
  const openLevel = (
    criterion: RubricCriterionDto,
    level: RubricLevelDto | null,
  ) => {
    setLevelCriterion(criterion);
    setEditingLevel(level);
    setLevelOpen(true);
  };
  const otherWeight =
    selected?.rubric_criteria
      .filter((item) => item.id !== editingCriterion?.id)
      .reduce((sum, item) => sum + num(item.weight), 0) ?? 0;
  const nextLevel =
    (levelCriterion?.rubric_levels.reduce(
      (max, item) => Math.max(max, item.level_no),
      0,
    ) ?? 0) + 1;

  return (
    <>
      <PageLoadingOverlay
        open={initialLoading || saving}
        title={saving ? "กำลังบันทึก Rubric" : "กำลังโหลด Rubric Config"}
        description="กำลังเชื่อมข้อมูลแบบฟอร์ม เกณฑ์ และระดับคะแนนกับเซิร์ฟเวอร์"
      />
      <Stack spacing={3}>
        <PageHeader
          eyebrow="RUBRIC CONFIG"
          title="ตั้งค่าเกณฑ์การให้คะแนน"
          description="กำหนดสูตร ผูกหัวข้อกับคำถาม ถ่วงน้ำหนัก และอธิบายระดับคะแนนแยกตามเวอร์ชันแบบฟอร์ม"
          icon={RuleIcon}
          gradientTo={ACCENT.pink}
          actions={
            <>
              <Button
                variant="soft"
                color="#ffffff"
                startIcon={RefreshIcon}
                onClick={() => void refresh()}
                disabled={!versionId || loading}
              >
                โหลดใหม่
              </Button>
              {editable && (
                <Button
                  variant="solid"
                  color="#ffffff"
                  startIcon={AddIcon}
                  onClick={() => openRubric(null)}
                >
                  สร้าง Rubric
                </Button>
              )}
            </>
          }
        />

        <Card sx={softCard}>
          <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              sx={{ alignItems: { md: "center" } }}
            >
              <Avatar
                sx={{
                  bgcolor: alpha(ACCENT.violet, 0.1),
                  color: ACCENT.violet,
                }}
              >
                <TuneIcon />
              </Avatar>
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  เลือกแบบฟอร์มและเวอร์ชัน
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  เวอร์ชันเผยแพร่แล้วดูได้อย่างเดียว
                  เพื่อไม่ให้ผลประเมินเดิมเปลี่ยน
                </Typography>
              </Box>
              <TextField
                select
                label="แบบฟอร์ม"
                value={formId}
                onChange={(e) => {
                  const next = forms.find((item) => item.id === e.target.value);
                  setFormId(e.target.value);
                  setVersionId(
                    next?.versions.find((item) => !item.published_at)?.id ??
                      next?.versions[0]?.id ??
                      "",
                  );
                }}
                sx={{ minWidth: { md: 300 } }}
                disabled={!forms.length}
              >
                {forms.map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    {item.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="เวอร์ชัน"
                value={versionId}
                onChange={(e) => setVersionId(e.target.value)}
                sx={{ minWidth: { md: 240 } }}
                disabled={!form?.versions.length}
              >
                {(form?.versions ?? []).map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    v{item.version_no} · {item.name}
                    {item.published_at ? " · เผยแพร่แล้ว" : " · ฉบับร่าง"}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </CardContent>
          {loading && <LinearProgress />}
        </Card>

        {error && (
          <Alert
            severity="error"
            action={
              <Button
                variant="ghost"
                color={ACCENT.red}
                size="sm"
                onClick={() => void refresh()}
              >
                ลองใหม่
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {!initialLoading && !forms.length && (
          <Alert severity="info">ยังไม่มีแบบฟอร์มที่คุณสามารถเข้าถึงได้</Alert>
        )}
        {versionSummary?.published_at && (
          <Alert severity="info" icon={<LockIcon />}>
            เวอร์ชันนี้เผยแพร่แล้ว จึงเปิดดู Rubric ได้อย่างเดียว
            หากต้องการแก้ไขให้สร้างเวอร์ชันใหม่
          </Alert>
        )}
        {form && form.can_manage !== true && (
          <Alert severity="info">
            คุณมีสิทธิ์ดูแบบฟอร์มนี้ แต่ไม่มีสิทธิ์แก้ไข Rubric
          </Alert>
        )}

        {version && (
          <Card
            sx={(theme) => ({
              ...softCard(theme),
              overflow: "hidden",
            })}
          >
            <Box sx={{ height: 4, bgcolor: ACCENT.blue }} />
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: "center",
                px: { xs: 2, md: 2.5 },
                py: 2,
              }}
            >
                <Avatar
                  sx={{
                    width: 38,
                    height: 38,
                    bgcolor: alpha(ACCENT.blue, 0.11),
                    color: ACCENT.blue,
                  }}
                >
                  <RuleIcon fontSize="small" />
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                    เลือกใช้ Rubric แบบไหน
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    ดูความพร้อมของ Form ก่อน แล้วเลือกเฉพาะสิ่งที่ต้องการเพิ่ม
                    ระบบจะไม่นำคะแนนจาก Form และ Rubric มาคิดซ้ำกัน
                  </Typography>
                </Box>
                <IconButton
                  aria-label={
                    rubricGuideOpen ? "ซ่อนคำแนะนำ Rubric" : "แสดงคำแนะนำ Rubric"
                  }
                  onClick={() => setRubricGuideOpen((current) => !current)}
                >
                  <ExpandMoreIcon
                    sx={{
                      transform: rubricGuideOpen ? "rotate(180deg)" : "none",
                      transition: "transform .2s",
                    }}
                  />
                </IconButton>
            </Stack>
            <Collapse in={rubricGuideOpen}>
              <Divider />
              <CardContent sx={{ p: { xs: 2.25, sm: 2.5 } }}>

              <Alert
                severity={
                  formScoringReady
                    ? "success"
                    : allScoredFields.length
                      ? "warning"
                      : "info"
                }
                sx={{ mb: 2 }}
              >
                {formScoringReady
                  ? `Form นี้มีคำถามให้คะแนน ${allScoredFields.length} ข้อ และน้ำหนักครบ 100% ใช้คำนวณแบบถ่วงน้ำหนักมาตรฐานได้ทันทีโดยไม่ต้องสร้าง Rubric`
                  : allScoredFields.length
                    ? `Form มีคำถามให้คะแนน ${allScoredFields.length} ข้อ แต่คำถามที่มีน้ำหนักพร้อมใช้ ${scoredFields.length} ข้อ น้ำหนักรวม ${formWeightTotal.toFixed(2)}% กรุณาตั้งน้ำหนักให้ครบใน Form Builder`
                    : "Form นี้ยังไม่มีคำถามที่ตั้งค่าคะแนน หากต้องการใช้คะแนนจากคำถาม ให้ตั้งค่า Scoring ใน Form Builder ก่อน"}
              </Alert>

              <Grid container spacing={1.5}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Box
                    sx={{
                      height: "100%",
                      p: 1.75,
                      borderRadius: 2.5,
                      bgcolor: alpha(ACCENT.green, 0.055),
                      border: "1px solid",
                      borderColor: alpha(ACCENT.green, 0.18),
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", mb: 0.75 }}
                    >
                      <CheckIcon sx={{ color: ACCENT.green }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        ใช้คะแนนจาก Form โดยตรง
                      </Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      ไม่ต้องสร้าง Rubric ระบบใช้คะแนนและน้ำหนักใน Form
                      คำนวณแบบถ่วงน้ำหนักมาตรฐาน
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Box
                    sx={{
                      height: "100%",
                      p: 1.75,
                      borderRadius: 2.5,
                      bgcolor: alpha(ACCENT.cyan, 0.055),
                      border: "1px solid",
                      borderColor: alpha(ACCENT.cyan, 0.18),
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", mb: 0.75 }}
                    >
                      <FormulaIcon sx={{ color: ACCENT.cyan }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        ปรับสูตรหรือคะแนนผ่าน
                      </Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      สร้าง Rubric แล้วใช้ “สร้างจากคำถามทั้งหมด”
                      ระบบจะดึงคำถามและน้ำหนักจาก Form ให้อัตโนมัติ
                    </Typography>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Box
                    sx={{
                      height: "100%",
                      p: 1.75,
                      borderRadius: 2.5,
                      bgcolor: alpha(ACCENT.violet, 0.055),
                      border: "1px solid",
                      borderColor: alpha(ACCENT.violet, 0.18),
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", mb: 0.75 }}
                    >
                      <ScaleIcon sx={{ color: ACCENT.violet }} />
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        ให้ผู้ประเมินเลือกระดับ
                      </Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">
                      สร้างหัวข้อแบบระดับ Rubric กำหนดน้ำหนักใน Rubric
                      และใช้แม่แบบ 3 หรือ 5 ระดับได้
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2.25 }} />
              <Typography
                variant="subtitle2"
                sx={{ mb: 1.25, fontWeight: 600 }}
              >
                ความหมายของสูตรคำนวณ
              </Typography>
              <Grid container spacing={1.25}>
                {metadata.formula_types.map((formula) => (
                  <Grid key={formula} size={{ xs: 12, sm: 6 }}>
                    <Box
                      sx={{
                        height: "100%",
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: "action.hover",
                      }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {FORMULA_LABEL[formula]}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {FORMULA_HELP[formula]}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
              <Alert severity="info" icon={<LockIcon />} sx={{ mt: 2 }}>
                เมื่อเพิ่มหัวข้อแรกแล้ว Rubric จะล็อกวิธีให้คะแนนทั้งชุด
                หากต้องการเปลี่ยนวิธี ต้องลบหัวข้อทั้งหมดก่อน
              </Alert>
            </CardContent>
            </Collapse>
          </Card>
        )}

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="Rubric ในเวอร์ชัน"
              value={loading ? <Skeleton width={40} /> : rubrics.length}
              icon={RuleIcon}
              color={ACCENT.violet}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="หัวข้อเกณฑ์"
              value={
                loading ? (
                  <Skeleton width={40} />
                ) : (
                  rubrics.reduce(
                    (sum, item) => sum + item.rubric_criteria.length,
                    0,
                  )
                )
              }
              icon={FormulaIcon}
              color={ACCENT.blue}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="คำถามให้คะแนน"
              value={loading ? <Skeleton width={40} /> : allScoredFields.length}
              icon={LinkIcon}
              color={ACCENT.cyan}
              caption={`พร้อมใช้ ${scoredFields.length} จาก ${allFields.length} คำถาม`}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="น้ำหนัก Rubric ที่เลือก"
              value={
                loading ? (
                  <Skeleton width={40} />
                ) : (
                  `${selectedWeight.toFixed(2)}%`
                )
              }
              icon={ScaleIcon}
              color={
                Math.abs(selectedWeight - 100) < 0.001
                  ? ACCENT.green
                  : ACCENT.amber
              }
            />
          </Grid>
        </Grid>

        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card sx={[softCard, { height: "100%" }]}>
              <CardContent sx={{ p: 2.5 }}>
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: 2,
                  }}
                >
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      Rubric ของเวอร์ชัน
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      เลือกเพื่อดูรายละเอียด
                    </Typography>
                  </Box>
                  {editable && (
                    <IconButton
                      onClick={() => openRubric(null)}
                      sx={{ color: ACCENT.violet }}
                    >
                      <AddIcon />
                    </IconButton>
                  )}
                </Stack>
                <Stack spacing={1.25}>
                  {loading ? (
                    [1, 2, 3].map((item) => (
                      <Skeleton key={item} variant="rounded" height={105} />
                    ))
                  ) : rubrics.length ? (
                    rubrics.map((item) => {
                      const active = item.id === rubricId;
                      const total = rubricWeight(item);
                      return (
                        <Card
                          key={item.id}
                          variant="outlined"
                          sx={{
                            borderColor: active
                              ? alpha(ACCENT.violet, 0.55)
                              : "divider",
                            bgcolor: active
                              ? alpha(ACCENT.violet, 0.045)
                              : "transparent",
                          }}
                        >
                          <CardActionArea
                            onClick={() => setRubricId(item.id)}
                            sx={{ p: 1.75 }}
                          >
                            <Stack direction="row" spacing={1.25}>
                              <Avatar
                                sx={{
                                  width: 38,
                                  height: 38,
                                  bgcolor: alpha(ACCENT.violet, 0.1),
                                  color: ACCENT.violet,
                                }}
                              >
                                <FormulaIcon fontSize="small" />
                              </Avatar>
                              <Box sx={{ minWidth: 0 }}>
                                <Typography
                                  variant="body2"
                                  noWrap
                                  sx={{ fontWeight: 600 }}
                                >
                                  {item.name}
                                </Typography>
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {FORMULA_LABEL[item.formula_type]}
                                </Typography>
                                <Stack direction="row" sx={{ mt: 1, gap: 0.6 }}>
                                  <Chip
                                    label={`${item.rubric_criteria.length} หัวข้อ`}
                                    size="sm"
                                    color={ACCENT.blue}
                                    variant="plain"
                                  />
                                  <Chip
                                    label={`${total.toFixed(2)}%`}
                                    size="sm"
                                    color={
                                      Math.abs(total - 100) < 0.001
                                        ? ACCENT.green
                                        : ACCENT.amber
                                    }
                                    variant="soft"
                                  />
                                </Stack>
                              </Box>
                            </Stack>
                          </CardActionArea>
                        </Card>
                      );
                    })
                  ) : (
                    <Box sx={{ py: 6, textAlign: "center" }}>
                      <RuleIcon sx={{ fontSize: 46, color: "text.disabled" }} />
                      <Typography
                        variant="subtitle2"
                        sx={{ mt: 1, mb: 2, fontWeight: 600 }}
                      >
                        ยังไม่มี Rubric
                      </Typography>
                      {editable && (
                        <Button
                          variant="soft"
                          color={ACCENT.violet}
                          startIcon={AddIcon}
                          onClick={() => openRubric(null)}
                        >
                          สร้าง Rubric แรก
                        </Button>
                      )}
                    </Box>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            {selected ? (
              <Stack spacing={2}>
                <Card sx={softCard}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: "flex-start" }}
                    >
                      <Avatar
                        sx={{
                          bgcolor: alpha(ACCENT.pink, 0.1),
                          color: ACCENT.pink,
                        }}
                      >
                        <RuleIcon />
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="h5" sx={{ fontWeight: 600 }}>
                          {selected.name}
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mt: 0.5 }}
                        >
                          {selected.description || "ยังไม่มีคำอธิบาย"}
                        </Typography>
                        <Stack
                          direction="row"
                          sx={{ mt: 1.5, gap: 0.75, flexWrap: "wrap" }}
                        >
                          <Chip
                            label={FORMULA_LABEL[selected.formula_type]}
                            icon={FormulaIcon}
                            color={ACCENT.violet}
                            variant="plain"
                          />
                          <Chip
                            label={selected.statuses.name}
                            color={
                              selected.statuses.code === ACTIVE_STATUS_CODE
                                ? ACCENT.green
                                : ACCENT.amber
                            }
                            variant="soft"
                          />
                          <Chip
                            label={
                              selected.pass_threshold == null
                                ? "ไม่กำหนดคะแนนผ่าน"
                                : `ผ่านที่ ${num(selected.pass_threshold)}`
                            }
                            icon={CheckIcon}
                            color={ACCENT.green}
                            variant="plain"
                          />
                        </Stack>
                        <Typography
                          variant="caption"
                          color="text.disabled"
                          sx={{ display: "block", mt: 1 }}
                        >
                          แก้ไขล่าสุด{" "}
                          {formatIsoDateTime(
                            selected.updated_at ?? selected.created_at,
                          )}
                        </Typography>
                      </Box>
                      {editable && (
                        <Stack direction="row">
                          <Tooltip title="แก้ไข">
                            <IconButton
                              onClick={() => openRubric(selected)}
                              sx={{ color: ACCENT.blue }}
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="ลบ">
                            <IconButton
                              onClick={() =>
                                void confirmDelete(
                                  "ลบ Rubric นี้?",
                                  `Rubric “${selected.name}” และข้อมูลภายในจะถูกนำออก`,
                                  () => deleteRubric(selected.id),
                                )
                              }
                              sx={{ color: ACCENT.red }}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      )}
                    </Stack>
                    <Divider sx={{ my: 2.25 }} />
                    <Stack
                      direction="row"
                      sx={{ justifyContent: "space-between", mb: 1 }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        น้ำหนักรวม
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          color:
                            Math.abs(selectedWeight - 100) < 0.001
                              ? ACCENT.green
                              : ACCENT.amber,
                        }}
                      >
                        {selectedWeight.toFixed(2)}%
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={Math.min(selectedWeight, 100)}
                      sx={{
                        height: 9,
                        borderRadius: 99,
                        "& .MuiLinearProgress-bar": {
                          bgcolor:
                            Math.abs(selectedWeight - 100) < 0.001
                              ? ACCENT.green
                              : ACCENT.amber,
                        },
                      }}
                    />
                  </CardContent>
                </Card>

                {selectedMode === "mixed" && (
                  <Alert severity="error">
                    Rubric นี้มีหัวข้อคนละวิธีปะปนกันจากข้อมูลเดิม
                    กรุณาลบหรือแก้หัวข้อให้เหลือวิธีเดียวก่อนใช้งานต่อ
                  </Alert>
                )}
                <Card sx={softCard}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1.5}
                      sx={{ justifyContent: "space-between", mb: 2 }}
                    >
                      <Box>
                        <Stack
                          direction="row"
                          sx={{
                            gap: 0.75,
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            หัวข้อเกณฑ์และระดับคะแนน
                          </Typography>
                          {selectedMode && selectedMode !== "mixed" && (
                            <Chip
                              label={
                                selectedMode === "field"
                                  ? "ล็อก: ใช้คะแนนจากคำถาม"
                                  : "ล็อก: เลือกระดับ Rubric"
                              }
                              icon={LockIcon}
                              color={
                                selectedMode === "field"
                                  ? ACCENT.cyan
                                  : ACCENT.violet
                              }
                              variant="soft"
                              size="sm"
                            />
                          )}
                        </Stack>
                        <Typography variant="body2" color="text.secondary">
                          หัวข้อแรกจะกำหนดวิธีให้คะแนนเดียวกันทั้ง Rubric
                        </Typography>
                      </Box>
                      {editable && selectedMode !== "mixed" && (
                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ flexWrap: "wrap" }}
                        >
                          {selectedMode === "rubric" &&
                            selected.rubric_criteria.length > 1 && (
                              <Button
                                variant="soft"
                                color={ACCENT.blue}
                                size="sm"
                                startIcon={AutoFixIcon}
                                onClick={() => void distribute()}
                              >
                                เฉลี่ยน้ำหนัก
                              </Button>
                            )}
                          {(selectedMode === "field" ||
                            selectedMode === null) && (
                            <Button
                              variant="soft"
                              color={ACCENT.cyan}
                              size="sm"
                              startIcon={AutoFixIcon}
                              onClick={() => void generateCriteria()}
                            >
                              สร้างจากคำถามทั้งหมด
                            </Button>
                          )}
                          {(selectedMode !== "field" ||
                            availableScoredFields.length > 0) && (
                            <Button
                              variant="solid"
                              color={ACCENT.violet}
                              size="sm"
                              startIcon={AddIcon}
                              onClick={() => openCriterion(null)}
                            >
                              เพิ่มหัวข้อ
                            </Button>
                          )}
                        </Stack>
                      )}
                    </Stack>
                    <Stack spacing={1.5}>
                      {selected.rubric_criteria.length ? (
                        selected.rubric_criteria.map((criterion, index) => {
                          const linked = criterion.field_id
                            ? fieldMap.get(criterion.field_id)
                            : null;
                          const usesFieldScore = Boolean(criterion.field_id);
                          return (
                            <Card key={criterion.id} variant="outlined">
                              <Box
                                sx={{
                                  height: 4,
                                  bgcolor: usesFieldScore
                                    ? ACCENT.cyan
                                    : ACCENT.violet,
                                }}
                              />
                              <CardContent
                                sx={{ p: 2.25, "&:last-child": { pb: 2.25 } }}
                              >
                                <Stack
                                  direction="row"
                                  spacing={1.25}
                                  sx={{ alignItems: "flex-start" }}
                                >
                                  <Avatar
                                    sx={{
                                      width: 36,
                                      height: 36,
                                      bgcolor: alpha(ACCENT.violet, 0.1),
                                      color: ACCENT.violet,
                                      fontSize: 13,
                                    }}
                                  >
                                    {index + 1}
                                  </Avatar>
                                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                    <Stack
                                      direction="row"
                                      sx={{
                                        justifyContent: "space-between",
                                        gap: 1,
                                      }}
                                    >
                                      <Box>
                                        <Typography
                                          variant="subtitle1"
                                          sx={{ fontWeight: 600 }}
                                        >
                                          {criterion.label}
                                        </Typography>
                                        <Typography
                                          variant="body2"
                                          color="text.secondary"
                                        >
                                          {criterion.description ||
                                            "ยังไม่มีคำอธิบาย"}
                                        </Typography>
                                      </Box>
                                      <Chip
                                        label={`${usesFieldScore ? "น้ำหนักจาก Form" : "น้ำหนัก Rubric"} ${num(criterion.weight).toFixed(2)}%`}
                                        color={ACCENT.amber}
                                        variant="soft"
                                      />
                                    </Stack>
                                    <Stack
                                      direction="row"
                                      sx={{
                                        mt: 1,
                                        gap: 0.75,
                                        flexWrap: "wrap",
                                      }}
                                    >
                                      <Chip
                                        label={
                                          linked
                                            ? `${linked.section} · ${linked.label}`
                                            : usesFieldScore
                                              ? "คำถามที่ผูกไว้ไม่พร้อมใช้งาน"
                                              : "เลือกระดับ Rubric"
                                        }
                                        icon={
                                          usesFieldScore ? LinkIcon : RuleIcon
                                        }
                                        color={
                                          usesFieldScore
                                            ? ACCENT.cyan
                                            : ACCENT.violet
                                        }
                                        variant="plain"
                                      />
                                      <Chip
                                        label={
                                          usesFieldScore
                                            ? "ใช้คะแนนจากคำตอบ"
                                            : "ผู้ประเมินเลือกระดับ"
                                        }
                                        color={
                                          usesFieldScore
                                            ? ACCENT.green
                                            : ACCENT.violet
                                        }
                                        variant="plain"
                                      />
                                    </Stack>
                                  </Box>
                                  {editable && (
                                    <Stack direction="row">
                                      <IconButton
                                        size="small"
                                        onClick={() => openCriterion(criterion)}
                                      >
                                        <EditIcon fontSize="small" />
                                      </IconButton>
                                      <IconButton
                                        size="small"
                                        sx={{ color: ACCENT.red }}
                                        onClick={() =>
                                          void confirmDelete(
                                            "ลบหัวข้อเกณฑ์?",
                                            `หัวข้อ “${criterion.label}” และระดับคะแนนจะถูกนำออก`,
                                            () =>
                                              deleteRubricCriterion(
                                                criterion.id,
                                              ),
                                          )
                                        }
                                      >
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </Stack>
                                  )}
                                </Stack>
                                <Divider sx={{ my: 1.75 }} />
                                {usesFieldScore ? (
                                  <Alert
                                    severity={
                                      linked?.scored ? "success" : "warning"
                                    }
                                  >
                                    {linked?.scored
                                      ? `ใช้คะแนนจากคำตอบ “${linked.label}” แล้วถ่วงด้วยน้ำหนักจาก Form ${num(criterion.weight).toFixed(2)}% เพียงครั้งเดียว`
                                      : "คำถามที่ผูกไว้ไม่มีการตั้งค่าคะแนนและน้ำหนัก กรุณากลับไปแก้ไขใน Form Builder"}
                                  </Alert>
                                ) : (
                                  <>
                                    <Stack
                                      direction="row"
                                      sx={{
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        mb: 1,
                                      }}
                                    >
                                      <Typography
                                        variant="subtitle2"
                                        sx={{ fontWeight: 600 }}
                                      >
                                        ระดับคะแนนที่ผู้ประเมินเลือก
                                      </Typography>
                                      {editable && (
                                        <Button
                                          variant="ghost"
                                          color={ACCENT.violet}
                                          size="sm"
                                          startIcon={AddIcon}
                                          onClick={() =>
                                            openLevel(criterion, null)
                                          }
                                        >
                                          เพิ่มระดับ
                                        </Button>
                                      )}
                                    </Stack>
                                    {criterion.rubric_levels.length ? (
                                      <Stack spacing={0.75}>
                                        {criterion.rubric_levels.map(
                                          (level) => (
                                            <Box
                                              key={level.id}
                                              sx={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 1,
                                                p: 1.1,
                                                borderRadius: 2,
                                                bgcolor: "action.hover",
                                              }}
                                            >
                                              <Avatar
                                                sx={{
                                                  width: 32,
                                                  height: 32,
                                                  fontSize: 12,
                                                  bgcolor: alpha(
                                                    ACCENT.violet,
                                                    0.12,
                                                  ),
                                                  color: ACCENT.violet,
                                                }}
                                              >
                                                {level.level_no}
                                              </Avatar>
                                              <Box sx={{ flexGrow: 1 }}>
                                                <Typography
                                                  variant="body2"
                                                  sx={{ fontWeight: 500 }}
                                                >
                                                  {level.label} ·{" "}
                                                  {num(level.score)} คะแนน
                                                </Typography>
                                                {level.description && (
                                                  <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                  >
                                                    {level.description}
                                                  </Typography>
                                                )}
                                              </Box>
                                              {editable && (
                                                <>
                                                  <IconButton
                                                    size="small"
                                                    onClick={() =>
                                                      openLevel(
                                                        criterion,
                                                        level,
                                                      )
                                                    }
                                                  >
                                                    <EditIcon
                                                      sx={{ fontSize: 18 }}
                                                    />
                                                  </IconButton>
                                                  <IconButton
                                                    size="small"
                                                    sx={{ color: ACCENT.red }}
                                                    onClick={() =>
                                                      void confirmDelete(
                                                        "ลบระดับคะแนน?",
                                                        `ระดับ “${level.label}” จะถูกนำออก`,
                                                        () =>
                                                          deleteRubricLevel(
                                                            level.id,
                                                          ),
                                                      )
                                                    }
                                                  >
                                                    <DeleteIcon
                                                      sx={{ fontSize: 18 }}
                                                    />
                                                  </IconButton>
                                                </>
                                              )}
                                            </Box>
                                          ),
                                        )}
                                      </Stack>
                                    ) : (
                                      <Stack spacing={1}>
                                        <Alert severity="info">
                                          ยังไม่มีระดับคะแนน
                                          เลือกแม่แบบเพื่อสร้างทันที
                                          หรือเพิ่มระดับเอง
                                        </Alert>
                                        {editable && (
                                          <Stack
                                            direction="row"
                                            sx={{ gap: 0.75, flexWrap: "wrap" }}
                                          >
                                            {metadata.level_templates.map(
                                              (template) => (
                                                <Button
                                                  key={template.code}
                                                  variant="soft"
                                                  color={ACCENT.violet}
                                                  size="sm"
                                                  startIcon={AutoFixIcon}
                                                  onClick={() =>
                                                    void applyLevelTemplate(
                                                      criterion,
                                                      template.code,
                                                      template.name,
                                                    )
                                                  }
                                                >
                                                  {template.name}
                                                </Button>
                                              ),
                                            )}
                                          </Stack>
                                        )}
                                      </Stack>
                                    )}
                                  </>
                                )}
                              </CardContent>
                            </Card>
                          );
                        })
                      ) : (
                        <Box
                          sx={{
                            py: 6,
                            textAlign: "center",
                            border: "1px dashed",
                            borderColor: "divider",
                            borderRadius: 3,
                          }}
                        >
                          <ScaleIcon
                            sx={{ fontSize: 44, color: "text.disabled" }}
                          />
                          <Typography
                            variant="subtitle2"
                            sx={{ mt: 1, mb: 2, fontWeight: 600 }}
                          >
                            ยังไม่มีหัวข้อเกณฑ์
                          </Typography>
                          {editable && (
                            <Button
                              variant="soft"
                              color={ACCENT.violet}
                              startIcon={AddIcon}
                              onClick={() => openCriterion(null)}
                            >
                              เพิ่มหัวข้อแรก
                            </Button>
                          )}
                        </Box>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Stack>
            ) : (
              <Card sx={[softCard, { minHeight: 430 }]}>
                <CardContent
                  sx={{ minHeight: 430, display: "grid", placeItems: "center" }}
                >
                  <Box sx={{ textAlign: "center", maxWidth: 420 }}>
                    <FormulaIcon
                      sx={{ fontSize: 58, color: "text.disabled" }}
                    />
                    <Typography variant="h6" sx={{ mt: 1, fontWeight: 600 }}>
                      เลือกหรือสร้าง Rubric
                    </Typography>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{ mb: 2 }}
                    >
                      Rubric รวมสูตร หัวข้อ น้ำหนัก และระดับคะแนนไว้ด้วยกัน
                    </Typography>
                    {editable && (
                      <Button
                        variant="solid"
                        color={ACCENT.violet}
                        startIcon={AddIcon}
                        onClick={() => openRubric(null)}
                      >
                        สร้าง Rubric แรก
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            )}
          </Grid>
        </Grid>
      </Stack>

      {rubricOpen && (
        <RubricDialog
          open
          initial={editingRubric}
          statuses={statuses}
          metadata={metadata}
          formHasWeights={scoredFields.length > 0}
          saving={saving}
          onClose={() => setRubricOpen(false)}
          onSave={saveRubric}
        />
      )}
      {criterionOpen && (
        <CriterionDialog
          open
          initial={editingCriterion}
          fields={availableScoredFields}
          levelTemplates={metadata.level_templates}
          lockedMode={
            selectedMode === "field" || selectedMode === "rubric"
              ? selectedMode
              : null
          }
          otherWeight={otherWeight}
          nextOrder={(selected?.rubric_criteria.length ?? 0) + 1}
          saving={saving}
          onClose={() => setCriterionOpen(false)}
          onSave={saveCriterion}
        />
      )}
      {levelOpen && (
        <LevelDialog
          open
          initial={editingLevel}
          nextNo={nextLevel}
          saving={saving}
          onClose={() => setLevelOpen(false)}
          onSave={saveLevel}
        />
      )}
    </>
  );
}
