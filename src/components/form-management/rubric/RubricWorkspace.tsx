"use client";

import * as React from "react";
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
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
import DeleteIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditIcon from "@mui/icons-material/EditOutlined";
import FormulaIcon from "@mui/icons-material/FunctionsOutlined";
import LinkIcon from "@mui/icons-material/LinkOutlined";
import LockIcon from "@mui/icons-material/LockClockOutlined";
import RuleIcon from "@mui/icons-material/RuleOutlined";
import ScaleIcon from "@mui/icons-material/ScaleOutlined";
import TuneIcon from "@mui/icons-material/TuneRounded";
import {
  HeaderAction,
  HeaderActionGroup,
  HeaderBackAction,
} from "@/components/common/PageHeaderActions";
import { alert } from "@/components/alert/AlertProvider";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import KpiCard from "@/components/common/KpiCard";
import PageHeader from "@/components/common/PageHeader";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
import PageSkeleton from "@/components/common/PageSkeleton";
import { usePagePermission } from "@/components/layout/PagePermission";
import type {
  FormDto,
  FormVersionDetailDto,
  RubricCriterionDto,
  RubricDto,
  RubricLevelDto,
  RubricMetadataDto,
  RubricScoringMode,
  SaveCriterionFieldScoringInput,
  SaveRubricCriterionInput,
  SaveRubricInput,
  SaveRubricLevelInput,
  StatusDto,
} from "@/models";
import { ACTIVE_STATUS_CODE, ARCHIVED_STATUS_CODE } from "@/models";
import {
  getForm,
  getFormVersion,
  listForms,
} from "@/services/formManagementService";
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
  updateCriterionFieldScoring,
  updateRubric,
  updateRubricCriterion,
  updateRubricLevel,
} from "@/services/scoringRubricService";
import * as statusService from "@/services/statusService";
import { ACCENT } from "@/theme/accents";
import { softCard, selectableCard } from "@/theme/surfaces";
import CriterionDialog from "./CriterionDialog";
import FieldScoringDialog from "./FieldScoringDialog";
import LevelDialog from "./LevelDialog";
import RubricDialog from "./RubricDialog";
import RubricScorePreview from "./RubricScorePreview";
import {
  DEFAULT_METADATA,
  FORMULA_LABEL,
  SCORING_MODE_META,
  fieldScoreSummary,
  messageOf,
  num,
  rubricWeight,
  scoringModeOf,
  type FieldChoice,
} from "./rubricConfig";

/** "100%" / "33.33%" — drop trailing zeros so whole numbers read cleanly. */
const formatPercent = (value: number) => `${Number(value.toFixed(2))}%`;

/** Small neutral square for a criterion / level number. */
/** A linked question's scoring as small chips: one per option, or the range. */
/** The one "add criterion" button, shown the same way on every rubric. */
function AddCriterionButton({
  blockedReason,
  onClick,
}: {
  blockedReason: string | null;
  onClick: () => void;
}) {
  return (
    <Tooltip title={blockedReason ?? ""}>
      <span>
        <Button
          variant="solid"
          color={ACCENT.green}
          size="sm"
          startIcon={AddIcon}
          disabled={Boolean(blockedReason)}
          onClick={onClick}
          data-testid="rubric-criterion-add-button"
        >
          เพิ่มหัวข้อ
        </Button>
      </span>
    </Tooltip>
  );
}

function FieldScoreChips({ field }: { field: FieldChoice }) {
  const chipSx = {
    display: "inline-flex",
    alignItems: "center",
    gap: 0.75,
    px: 1,
    py: 0.25,
    borderRadius: 1.5,
    bgcolor: "action.hover",
    typography: "caption",
    whiteSpace: "nowrap",
  } as const;
  const scoreSx = {
    fontWeight: 700,
    color: ACCENT.cyan,
    fontVariantNumeric: "tabular-nums",
  } as const;
  if (field.scoringType === "option" && field.options.length) {
    return (
      <>
        {field.options.map((option) => (
          <Box key={option.label} sx={chipSx}>
            {option.label}
            <Box component="span" sx={scoreSx}>
              {option.score ?? "–"}
            </Box>
          </Box>
        ))}
      </>
    );
  }
  return (
    <Box sx={chipSx}>
      <Box component="span" sx={scoreSx}>
        {fieldScoreSummary(field)}
      </Box>
    </Box>
  );
}

/** Criterion card: hairline border, soft lift on hover. */
const criterionCardSx = {
  borderRadius: 1.5,
  borderColor: "divider",
  transition: "border-color 150ms ease, box-shadow 150ms ease",
  "&:hover": {
    borderColor: alpha(ACCENT.violet, 0.3),
    boxShadow: "0 6px 18px -10px rgba(15,23,42,0.25)",
  },
} as const;

/** Weight in a criterion's meta line, set apart from the linked question. */
const criterionWeightSx = {
  display: "inline-flex",
  alignItems: "center",
  gap: 0.5,
  flexShrink: 0,
  ml: 1,
  pl: 1.5,
  borderLeft: "1px solid",
  borderColor: "divider",
  typography: "caption",
  whiteSpace: "nowrap",
  fontVariantNumeric: "tabular-nums",
  "& b": { color: "text.primary", fontWeight: 600 },
} as const;

/** Round, brand-tinted criterion number. */
const criterionNumberSx = {
  width: 30,
  height: 30,
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: "50%",
  bgcolor: alpha(ACCENT.violet, 0.1),
  color: ACCENT.violet,
  fontSize: 13,
  fontWeight: 700,
} as const;

const numberBadgeSx = {
  width: 28,
  height: 28,
  flexShrink: 0,
  display: "grid",
  placeItems: "center",
  borderRadius: 1.5,
  bgcolor: "action.selected",
  color: "text.secondary",
  fontSize: 13,
  fontWeight: 600,
} as const;

/** Statuses and rubric metadata rarely change — share one request per page load. */
let lookupsRequest: Promise<[StatusDto[], RubricMetadataDto]> | null = null;
const loadLookups = () => {
  lookupsRequest ??= Promise.all([
    statusService.list(),
    getRubricMetadata(),
  ]).catch((reason: unknown) => {
    lookupsRequest = null;
    throw reason;
  });
  return lookupsRequest;
};

/** The version schema already carries its rubrics (criteria + levels). */
const rubricsOf = (version: FormVersionDetailDto): RubricDto[] =>
  (version.rubrics ?? []).map((rubric) => ({
    ...rubric,
    scoring_mode: scoringModeOf(rubric),
    form_versions: {
      id: version.id,
      form_id: version.form_id,
      version_no: version.version_no,
      name: version.name,
      published_at: version.published_at,
    },
  }));

const firstEditableVersionId = (form: FormDto | undefined) =>
  form?.versions.find((item) => !item.published_at)?.id ??
  form?.versions[0]?.id ??
  "";

/**
 * Everything about the rubrics of one form version: the rubric list, its
 * criteria / levels / field scores, and a preview of how the final score is
 * computed.
 *
 * Used two ways:
 *  - standalone (`/form-management/rubric`) — shows a form + version picker;
 *    `initialFormId` / `initialVersionId` preselect them (deep link from the
 *    form detail page) and `onSelectionChange` lets the page mirror them in
 *    the URL.
 *  - `embedded` in the form detail page — the form and version are fixed by
 *    the host, the picker and page header are hidden, and `onChanged` fires
 *    after every save so the host can refresh its readiness checklist.
 */
export default function RubricWorkspace({
  initialFormId = "",
  initialVersionId = "",
  embedded = false,
  backHref,
  onSelectionChange,
  onChanged,
  hostForm,
  hostVersion,
}: {
  initialFormId?: string;
  initialVersionId?: string;
  embedded?: boolean;
  /** Embedded: the form / version the host already loaded — reused instead of fetched again. */
  hostForm?: FormDto | null;
  hostVersion?: FormVersionDetailDto | null;
  /** Shows a "back to the form" action in the standalone header. */
  backHref?: string;
  onSelectionChange?: (formId: string, versionId: string) => void;
  /** Receives the version's rubrics after every save. */
  onChanged?: (rubrics: RubricDto[]) => void;
}) {
  const { canManage, isViewOnly } = usePagePermission(
    "/form-management/rubric",
  );
  const [forms, setForms] = React.useState<FormDto[]>([]);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [metadata, setMetadata] = React.useState(DEFAULT_METADATA);
  const [formId, setFormId] = React.useState(initialFormId);
  const [versionId, setVersionId] = React.useState(initialVersionId);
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
  // Host data stands in for the first load; refresh() / saves always hit the server.
  const hostVersionRef = React.useRef(hostVersion ?? null);
  const [rubricOpen, setRubricOpen] = React.useState(false);
  const [editingRubric, setEditingRubric] = React.useState<RubricDto | null>(
    null,
  );
  const [criterionOpen, setCriterionOpen] = React.useState(false);
  const [editingCriterion, setEditingCriterion] =
    React.useState<RubricCriterionDto | null>(null);
  const [scoringCriterion, setScoringCriterion] =
    React.useState<RubricCriterionDto | null>(null);
  const [levelOpen, setLevelOpen] = React.useState(false);
  const [levelCriterion, setLevelCriterion] =
    React.useState<RubricCriterionDto | null>(null);
  const [editingLevel, setEditingLevel] = React.useState<RubricLevelDto | null>(
    null,
  );

  React.useEffect(() => {
    let active = true;
    const formsRequest = embedded
      ? hostForm
        ? Promise.resolve([hostForm])
        : getForm(initialFormId).then((item) => [item])
      : listForms({
          page: 0,
          page_size: 100,
          is_template: false,
          archived: false,
          sort_field: "updated_at",
          sort_dir: "desc",
        }).then(async (result) => {
          // A deep-linked form may fall outside the first page — fetch it too.
          if (
            initialFormId &&
            !result.items.some((item) => item.id === initialFormId)
          ) {
            const linked = await getForm(initialFormId).catch(() => null);
            if (linked) return [linked, ...result.items];
          }
          return result.items;
        });
    void Promise.all([formsRequest, loadLookups()])
      .then(([formItems, [statusResult, metadataResult]]) => {
        if (!active) return;
        setForms(formItems);
        setStatuses(statusResult);
        setMetadata(metadataResult);
        const linkedForm = formItems.find((item) => item.id === initialFormId);
        // Start empty until the user picks a form, unless the URL links one.
        const nextVersionId = !linkedForm
          ? ""
          : linkedForm.versions.some((item) => item.id === initialVersionId)
            ? initialVersionId
            : firstEditableVersionId(linkedForm);
        setFormId(linkedForm?.id ?? "");
        setVersionId(nextVersionId);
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
    // Only the first render's preselection matters; later selection is local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const form = React.useMemo(
    () => forms.find((item) => item.id === formId) ?? null,
    [formId, forms],
  );
  const load = React.useCallback(
    async (id: string, force = false): Promise<RubricDto[]> => {
      await Promise.resolve();
      if (!id) {
        setVersion(null);
        setRubrics([]);
        setRubricId("");
        return [];
      }
      const current = ++sequence.current;
      if (force) hostVersionRef.current = null;
      const host = hostVersionRef.current;
      setLoading(!(host?.id === id));
      try {
        const versionResult = host?.id === id ? host : await getFormVersion(id);
        const rubricResult = rubricsOf(versionResult);
        if (current !== sequence.current) return rubricResult;
        setVersion(versionResult);
        setRubrics(rubricResult);
        setRubricId((selected) =>
          rubricResult.some((item) => item.id === selected)
            ? selected
            : (rubricResult[0]?.id ?? ""),
        );
        setError(null);
        return rubricResult;
      } catch (reason) {
        if (current === sequence.current) setError(messageOf(reason));
        return [];
      } finally {
        if (current === sequence.current) setLoading(false);
      }
    },
    [],
  );
  React.useEffect(() => {
    // The host of an embedded workspace owns the version selection.
    if (!embedded || !initialVersionId) return;
    if (hostVersion?.id === initialVersionId)
      hostVersionRef.current = hostVersion;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVersionId(initialVersionId);
    // hostVersion is read only when the host switches version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [embedded, initialVersionId]);
  React.useEffect(() => {
    // This effect synchronizes the selected version with two remote resources.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(versionId);
  }, [load, versionId]);

  const selected = rubrics.find((item) => item.id === rubricId) ?? null;
  const selectedMode: RubricScoringMode | null = selected?.scoring_mode ?? null;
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
  // Why the header "create" button is disabled; it stays visible either way.
  const createLockedReason = !versionSummary
    ? "เลือกแบบฟอร์มและเวอร์ชันก่อน"
    : form?.can_manage !== true
      ? "คุณไม่มีสิทธิ์จัดการแบบฟอร์มนี้"
      : form.statuses.code === ARCHIVED_STATUS_CODE
        ? "แบบฟอร์มนี้ถูกเก็บถาวรแล้ว"
        : "เวอร์ชันที่เผยแพร่แล้วแก้ไขเกณฑ์ไม่ได้ ต้องสร้างเวอร์ชันใหม่";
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
          canUseDecimal: field.form_field_scoring?.can_use_decimal ?? false,
          options: field.form_field_options.map((option) => ({
            id: option.id,
            label: option.label,
            score: option.score == null ? null : num(option.score),
          })),
        })),
      ) ?? [],
    [version],
  );
  const allScoredFields = React.useMemo(
    () => allFields.filter((field) => field.scored),
    [allFields],
  );
  const availableScoredFields = React.useMemo(
    () =>
      allScoredFields.filter(
        (field) =>
          !selected?.rubric_criteria.some(
            (criterion) =>
              criterion.field_id === field.id &&
              criterion.id !== editingCriterion?.id,
          ),
      ),
    [allScoredFields, editingCriterion?.id, selected],
  );
  // Why "add criterion" is off right now; the button always shows so every rubric looks the same.
  const addCriterionBlockedReason =
    selectedMode !== "FIELD"
      ? null
      : !allScoredFields.length
        ? "ฟอร์มนี้ยังไม่มีคำถามที่เปิดให้คะแนน"
        : !availableScoredFields.length
          ? "ทุกคำถามที่ให้คะแนนถูกใช้เป็นหัวข้อแล้ว"
          : null;
  const fieldMap = React.useMemo(
    () => new Map(allFields.map((item) => [item.id, item])),
    [allFields],
  );
  const selectedWeight = selected ? rubricWeight(selected) : 0;
  const refresh = () => load(versionId, true);
  const run = async (operation: () => Promise<void>, success?: string) => {
    setSaving(true);
    try {
      await operation();
      onChanged?.(await refresh());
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
    }, "บันทึกชุดเกณฑ์แล้ว");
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
  const saveFieldScoring = (input: SaveCriterionFieldScoringInput) =>
    run(async () => {
      if (!scoringCriterion) return;
      await updateCriterionFieldScoring(scoringCriterion.id, input);
      setScoringCriterion(null);
    }, "บันทึกคะแนนของคำถามแล้ว");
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
      "ระบบจะสร้างหัวข้อจากทุกข้อที่เปิดให้คะแนน และแบ่งน้ำหนักที่เหลือให้เท่ากัน หัวข้อเดิมจะคงน้ำหนักไว้",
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
  const selectForm = (nextFormId: string) => {
    const next = forms.find((item) => item.id === nextFormId);
    const nextVersionId = firstEditableVersionId(next);
    setFormId(nextFormId);
    setVersionId(nextVersionId);
    onSelectionChange?.(nextFormId, nextVersionId);
  };
  const selectVersion = (nextVersionId: string) => {
    setVersionId(nextVersionId);
    onSelectionChange?.(formId, nextVersionId);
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

  if (!embedded && initialLoading) return <PageSkeleton variant="detail" />;

  return (
    <>
      <PageLoadingOverlay
        open={saving}
        title={saving ? "กำลังบันทึกชุดเกณฑ์" : "กำลังโหลดชุดเกณฑ์"}
        description="กำลังเชื่อมข้อมูลแบบฟอร์ม เกณฑ์ และระดับคะแนนกับเซิร์ฟเวอร์"
      />
      <Stack spacing={2.5}>
        {!embedded && (
          <PageHeader
            eyebrow="ตั้งค่าเกณฑ์การให้คะแนน"
            title="ตั้งค่าเกณฑ์การให้คะแนน"
            description="กำหนดสูตร ผูกหัวข้อกับคำถาม ถ่วงน้ำหนัก และอธิบายระดับคะแนนแยกตามเวอร์ชันแบบฟอร์ม"
            icon={RuleIcon}
            gradientTo={ACCENT.pink}
            actions={
              <HeaderActionGroup>
                {canManage && !isViewOnly && (
                  <HeaderAction
                    intent="create"
                    icon={AddIcon}
                    onClick={() => openRubric(null)}
                    disabled={!editable}
                    title={editable ? undefined : createLockedReason}
                    testId="rubric-create-button"
                  >
                    สร้างชุดเกณฑ์
                  </HeaderAction>
                )}
                {backHref && (
                  <HeaderBackAction
                    href={
                      formId
                        ? `/form-management/forms/${formId}?tab=rubric`
                        : backHref
                    }
                    title="กลับไปหน้าแบบฟอร์ม"
                    label="กลับไปหน้าแบบฟอร์ม"
                    testId="rubric-back-button"
                  />
                )}
              </HeaderActionGroup>
            }
          />
        )}

        {embedded ? (
          loading && <LinearProgress sx={{ borderRadius: 99 }} />
        ) : (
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
                  onChange={(e) => selectForm(e.target.value)}
                  sx={{ minWidth: { md: 300 } }}
                  slotProps={{
                    inputLabel: { shrink: true },
                    select: {
                      displayEmpty: true,
                      SelectDisplayProps: { 'data-testid': 'rubric-form-select' } as React.HTMLAttributes<HTMLDivElement>,
                    },
                  }}
                  disabled={!forms.length}
                >
                  <MenuItem value="" disabled sx={{ display: "none" }}>
                    <Box component="span" sx={{ color: "text.disabled" }}>
                      เลือกแบบฟอร์ม
                    </Box>
                  </MenuItem>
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
                  onChange={(e) => selectVersion(e.target.value)}
                  sx={{ minWidth: { md: 240 } }}
                  slotProps={{
                    inputLabel: { shrink: true },
                    select: {
                      displayEmpty: true,
                      SelectDisplayProps: { 'data-testid': 'rubric-version-select' } as React.HTMLAttributes<HTMLDivElement>,
                    },
                  }}
                  disabled={!form?.versions.length}
                >
                  <MenuItem value="" disabled sx={{ display: "none" }}>
                    <Box component="span" sx={{ color: "text.disabled" }}>
                      เลือกเวอร์ชัน
                    </Box>
                  </MenuItem>
                  {(form?.versions ?? []).map((item) => (
                    <MenuItem key={item.id} value={item.id}>
                      <Box component="span" sx={{ fontWeight: 600, mr: 1 }}>
                        v{item.version_no}
                      </Box>
                      {item.name}
                      <Box
                        component="span"
                        sx={{
                          ml: 1,
                          color: item.published_at
                            ? ACCENT.green
                            : ACCENT.slate,
                          fontSize: "0.85em",
                        }}
                      >
                        ({item.published_at ? "เผยแพร่แล้ว" : "ฉบับร่าง"})
                      </Box>
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </CardContent>
            {loading && <LinearProgress />}
          </Card>
        )}

        {error && (
          <Alert
            severity="error"
            action={
              <Button
                variant="ghost"
                color={ACCENT.red}
                size="sm"
                data-testid="rubric-retry-button"
                onClick={() => void refresh()}
              >
                ลองใหม่
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {!embedded && !initialLoading && !forms.length && (
          <Alert severity="info">ยังไม่มีแบบฟอร์มที่คุณสามารถเข้าถึงได้</Alert>
        )}
        {((form && form.can_manage !== true) ||
          (!embedded && versionSummary?.published_at)) && (
          <Alert severity="info" icon={<LockIcon />} sx={{ py: 0.25 }}>
            {form && form.can_manage !== true
              ? "คุณมีสิทธิ์ดูแบบฟอร์มนี้ แต่ไม่มีสิทธิ์แก้ไขชุดเกณฑ์"
              : "เวอร์ชันนี้เผยแพร่แล้ว ดูได้อย่างเดียว"}
          </Alert>
        )}
        {!embedded && !initialLoading && forms.length > 0 && !versionId && (
          <Card sx={[softCard, { minHeight: 360 }]}>
            <CardContent
              sx={{ minHeight: 360, display: "grid", placeItems: "center" }}
            >
              <Box sx={{ textAlign: "center", maxWidth: 420 }}>
                <RuleIcon sx={{ fontSize: 58, color: "text.disabled" }} />
                <Typography variant="h6" sx={{ mt: 1, fontWeight: 600 }}>
                  เลือกแบบฟอร์มก่อน
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  เลือกแบบฟอร์มและเวอร์ชันจากช่องด้านบน
                  เพื่อดูและตั้งค่าชุดเกณฑ์
                </Typography>
              </Box>
            </CardContent>
          </Card>
        )}
        {(embedded || versionId) && (
          <>
            {!embedded && (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                  <KpiCard
                    label="ชุดเกณฑ์ในเวอร์ชัน"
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
                    value={
                      loading ? <Skeleton width={40} /> : allScoredFields.length
                    }
                    icon={LinkIcon}
                    color={ACCENT.cyan}
                    caption={`จากทั้งหมด ${allFields.length} คำถาม`}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                  <KpiCard
                    label="น้ำหนักชุดเกณฑ์ที่เลือก"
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
            )}

            {/* Full-width above the rubric list and its criteria. */}
            {selected && selected.rubric_criteria.length > 0 && (
              <RubricScorePreview rubric={selected} fieldMap={fieldMap} />
            )}

            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, lg: 4 }}>
                <Card sx={[softCard, { height: "100%" }]}>
                  <CardContent
                    sx={{
                      p: 2.5,
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <Stack
                      direction="row"
                      sx={{
                        justifyContent: "space-between",
                        alignItems: "center",
                        mb: 2,
                      }}
                    >
                      <Box>
                        <Typography
                          variant="subtitle1"
                          sx={{ fontWeight: 700 }}
                        >
                          ชุดเกณฑ์การให้คะแนน
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {rubrics.length} ชุด
                        </Typography>
                      </Box>
                      {editable && (
                        <Tooltip title="สร้างชุดเกณฑ์">
                          <Button
                            variant="quiet"
                            iconOnly
                            size="md"
                            color={ACCENT.violet}
                            startIcon={AddIcon}
                            data-testid="rubric-list-add-button"
                            onClick={() => openRubric(null)}
                          />
                        </Tooltip>
                      )}
                    </Stack>
                    <Stack
                      spacing={1.25}
                      // Long lists scroll inside the card (items keep their height); padding keeps the selected ring visible.
                      // On wide screens the list fills the card, which is as tall as the rubric detail beside it;
                      // a zero flex-basis keeps the list from stretching that height itself.
                      sx={{
                        maxHeight: { xs: 520, lg: "none" },
                        flex: { lg: "1 1 0" },
                        minHeight: { lg: 240 },
                        overflowY: "auto",
                        m: -0.5,
                        p: 0.5,
                        "& > *": { flexShrink: 0 },
                      }}
                    >
                      {loading ? (
                        [1, 2, 3].map((item) => (
                          <Skeleton key={item} variant="rounded" height={105} />
                        ))
                      ) : rubrics.length ? (
                        rubrics.map((item) => {
                          const active = item.id === rubricId;
                          const total = rubricWeight(item);
                          const ModeIcon =
                            SCORING_MODE_META[item.scoring_mode].Icon;
                          const modeColor =
                            item.scoring_mode === "FIELD"
                              ? ACCENT.cyan
                              : ACCENT.violet;
                          return (
                            <Card
                              key={item.id}
                              variant="outlined"
                              sx={selectableCard(active)}
                            >
                              <CardActionArea
                                data-testid="rubric-list-item"
                                onClick={() => setRubricId(item.id)}
                                sx={{
                                  px: 1.75,
                                  py: 1.5,
                                  display: "flex",
                                  alignItems: "flex-start",
                                  gap: 1.5,
                                }}
                              >
                                {/* Badge shows how this rubric scores: answers vs chosen levels. */}
                                <Box
                                  sx={{
                                    display: "grid",
                                    placeItems: "center",
                                    width: 36,
                                    height: 36,
                                    flexShrink: 0,
                                    borderRadius: 1.75,
                                    bgcolor: alpha(modeColor, 0.12),
                                    color: modeColor,
                                  }}
                                >
                                  <ModeIcon sx={{ fontSize: 19 }} />
                                </Box>
                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                  <Stack
                                    direction="row"
                                    spacing={1}
                                    sx={{ alignItems: "center", minWidth: 0 }}
                                  >
                                    <Typography
                                      variant="body2"
                                      noWrap
                                      sx={{ fontWeight: 600, minWidth: 0 }}
                                    >
                                      {item.name}
                                    </Typography>
                                    <Chip
                                      label={item.statuses.name}
                                      size="sm"
                                      color={
                                        item.statuses.code ===
                                        ACTIVE_STATUS_CODE
                                          ? ACCENT.green
                                          : ACCENT.slate
                                      }
                                      variant="plain"
                                    />
                                  </Stack>
                                  <Typography
                                    variant="caption"
                                    color="text.secondary"
                                    sx={{ display: "block" }}
                                  >
                                    {SCORING_MODE_META[item.scoring_mode].short}
                                    <Box
                                      component="span"
                                      sx={{ mx: 0.75, color: "divider" }}
                                    >
                                      |
                                    </Box>
                                    {FORMULA_LABEL[item.formula_type]}
                                  </Typography>
                                  <Stack
                                    direction="row"
                                    sx={{
                                      mt: 1,
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                    }}
                                  >
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                    >
                                      {item.rubric_criteria.length} หัวข้อ
                                    </Typography>
                                    <Typography
                                      variant="caption"
                                      sx={{
                                        fontWeight: 600,
                                        color:
                                          Math.abs(total - 100) < 0.001
                                            ? "success.main"
                                            : "warning.main",
                                      }}
                                    >
                                      น้ำหนัก {formatPercent(total)}
                                    </Typography>
                                  </Stack>
                                </Box>
                              </CardActionArea>
                            </Card>
                          );
                        })
                      ) : (
                        <Box sx={{ py: 6, textAlign: "center" }}>
                          <RuleIcon
                            sx={{ fontSize: 46, color: "text.disabled" }}
                          />
                          <Typography
                            variant="subtitle2"
                            sx={{ mt: 1, mb: 2, fontWeight: 600 }}
                          >
                            ยังไม่มีชุดเกณฑ์
                          </Typography>
                          {editable && (
                            <Button
                              variant="soft"
                              color={ACCENT.violet}
                              startIcon={AddIcon}
                              data-testid="rubric-list-empty-add-button"
                              onClick={() => openRubric(null)}
                            >
                              สร้างชุดเกณฑ์แรก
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
                          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ alignItems: "center", flexWrap: "wrap" }}
                            >
                              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {selected.name}
                              </Typography>
                              <Chip
                                label={selected.statuses.name}
                                size="sm"
                                color={
                                  selected.statuses.code === ACTIVE_STATUS_CODE
                                    ? ACCENT.green
                                    : ACCENT.slate
                                }
                                variant="plain"
                              />
                            </Stack>
                            <Stack
                              direction="row"
                              sx={{
                                mt: 0.75,
                                columnGap: 2.5,
                                rowGap: 0.5,
                                flexWrap: "wrap",
                                color: "text.secondary",
                              }}
                            >
                              {[
                                {
                                  Icon: SCORING_MODE_META[selected.scoring_mode]
                                    .Icon,
                                  text: SCORING_MODE_META[selected.scoring_mode]
                                    .label,
                                },
                                {
                                  Icon: FormulaIcon,
                                  text: FORMULA_LABEL[selected.formula_type],
                                },
                                {
                                  Icon: FlagOutlinedIcon,
                                  text:
                                    selected.pass_threshold == null
                                      ? "ไม่กำหนดเกณฑ์ผ่าน"
                                      : `ผ่านเมื่อ ≥ ${num(selected.pass_threshold)}%`,
                                },
                              ].map(({ Icon, text }) => (
                                <Stack
                                  key={text}
                                  direction="row"
                                  spacing={0.75}
                                  sx={{ alignItems: "center" }}
                                >
                                  <Icon sx={{ fontSize: 16 }} />
                                  <Typography variant="body2">
                                    {text}
                                  </Typography>
                                </Stack>
                              ))}
                            </Stack>
                            {selected.description && (
                              <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mt: 1 }}
                              >
                                {selected.description}
                              </Typography>
                            )}
                          </Box>
                          {editable && (
                            <Stack direction="row">
                              <Tooltip title="แก้ไข">
                                <Button
                                  variant="quiet"
                                  iconOnly
                                  size="md"
                                  color={ACCENT.amber}
                                  startIcon={EditIcon}
                                  data-testid="rubric-edit-button"
                                  onClick={() => openRubric(selected)}
                                />
                              </Tooltip>
                              <Tooltip title="ลบ">
                                <Button
                                  variant="ghost"
                                  iconOnly
                                  size="md"
                                  color={ACCENT.red}
                                  startIcon={DeleteIcon}
                                  data-testid="rubric-delete-button"
                                  onClick={() =>
                                    void confirmDelete(
                                      "ลบชุดเกณฑ์นี้?",
                                      `ชุดเกณฑ์ “${selected.name}” และข้อมูลภายในจะถูกนำออก`,
                                      () => deleteRubric(selected.id),
                                    )
                                  }
                                />
                              </Tooltip>
                            </Stack>
                          )}
                        </Stack>
                        <Stack
                          direction="row"
                          sx={{
                            justifyContent: "space-between",
                            mt: 2.5,
                            mb: 0.75,
                          }}
                        >
                          <Typography variant="body2" color="text.secondary">
                            น้ำหนักรวมของหัวข้อ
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
                            {formatPercent(selectedWeight)}
                          </Typography>
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(selectedWeight, 100)}
                          sx={{
                            height: 4,
                            borderRadius: 99,
                            bgcolor: "action.hover",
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

                    <Card sx={softCard}>
                      <CardContent sx={{ p: 3 }}>
                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          spacing={1.5}
                          sx={{ justifyContent: "space-between", mb: 2 }}
                        >
                          <Box>
                            <Typography
                              variant="subtitle1"
                              sx={{ fontWeight: 700 }}
                            >
                              หัวข้อการให้คะแนน
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                            >
                              {selected.rubric_criteria.length} หัวข้อ
                              <Box
                                component="span"
                                sx={{ mx: 0.75, color: "divider" }}
                              >
                                |
                              </Box>
                              {selectedMode === "FIELD"
                                ? "คะแนนจากคำตอบของคำถามที่ผูกไว้"
                                : "ผู้ประเมินเลือกระดับคะแนน"}
                            </Typography>
                          </Box>
                          {editable && (
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ flexWrap: "wrap" }}
                            >
                              {selected.rubric_criteria.length > 1 && (
                                <Button
                                  variant="ghost"
                                  color={ACCENT.slate}
                                  size="sm"
                                  startIcon={AutoFixIcon}
                                  data-testid="rubric-distribute-weights-button"
                                  onClick={() => void distribute()}
                                >
                                  แบ่งน้ำหนักเท่ากัน
                                </Button>
                              )}
                              {selectedMode === "FIELD" &&
                                allScoredFields.length > 0 && (
                                  <Button
                                    variant="ghost"
                                    color={ACCENT.slate}
                                    size="sm"
                                    startIcon={AutoFixIcon}
                                    data-testid="rubric-generate-criteria-button"
                                    onClick={() => void generateCriteria()}
                                  >
                                    สร้างจากคำถามทั้งหมด
                                  </Button>
                                )}
                              <AddCriterionButton
                                blockedReason={addCriterionBlockedReason}
                                onClick={() => openCriterion(null)}
                              />
                            </Stack>
                          )}
                        </Stack>
                        <Stack
                          spacing={1.5}
                          sx={{
                            maxHeight: 560,
                            overflowY: "auto",
                            p: 0.5,
                            m: -0.5,
                            "& > *": { flexShrink: 0 },
                          }}
                        >
                          {selected.rubric_criteria.length ? (
                            selected.rubric_criteria.map((criterion, index) => {
                              const linked = criterion.field_id
                                ? fieldMap.get(criterion.field_id)
                                : null;
                              const usesFieldScore = Boolean(
                                criterion.field_id,
                              );
                              return (
                                <Card
                                  key={criterion.id}
                                  data-testid="rubric-criterion-card"
                                  variant="outlined"
                                  sx={criterionCardSx}
                                >
                                  <CardContent
                                    sx={{
                                      p: 2.25,
                                      "&:last-child": { pb: 2.25 },
                                    }}
                                  >
                                    <Stack
                                      direction="row"
                                      spacing={1.25}
                                      sx={{ alignItems: "flex-start" }}
                                    >
                                      <Box sx={criterionNumberSx}>
                                        {index + 1}
                                      </Box>
                                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                        <Stack
                                          direction="row"
                                          sx={{
                                            justifyContent: "space-between",
                                            alignItems: "center",
                                            gap: 1,
                                          }}
                                        >
                                          <Typography
                                            variant="body1"
                                            sx={{
                                              fontWeight: 600,
                                              lineHeight: 1.5,
                                              minWidth: 0,
                                            }}
                                          >
                                            {criterion.label}
                                          </Typography>
                                        </Stack>
                                        <Stack
                                          direction="row"
                                          spacing={0.75}
                                          sx={{
                                            mt: 0.25,
                                            alignItems: "center",
                                            color: "text.secondary",
                                            minWidth: 0,
                                          }}
                                        >
                                          {usesFieldScore ? (
                                            <LinkIcon sx={{ fontSize: 16 }} />
                                          ) : (
                                            <RuleIcon sx={{ fontSize: 16 }} />
                                          )}
                                          <Typography
                                            variant="caption"
                                            noWrap
                                            sx={{ minWidth: 0 }}
                                          >
                                            {linked
                                              ? `${linked.section} › ${linked.label}`
                                              : usesFieldScore
                                                ? "คำถามที่ผูกไว้ไม่พร้อมใช้งาน"
                                                : "ผู้ประเมินเลือกระดับคะแนน"}
                                          </Typography>
                                          <Box sx={criterionWeightSx}>
                                            <ScaleIcon sx={{ fontSize: 16 }} />
                                            น้ำหนัก
                                            <b>
                                              {formatPercent(
                                                num(criterion.weight),
                                              )}
                                            </b>
                                          </Box>
                                        </Stack>
                                        {criterion.description && (
                                          <Typography
                                            variant="body2"
                                            color="text.secondary"
                                            sx={{ mt: 0.75 }}
                                          >
                                            {criterion.description}
                                          </Typography>
                                        )}
                                      </Box>
                                      {/* Weight and actions share the title line. */}
                                      <Stack
                                        direction="row"
                                        spacing={0.5}
                                        sx={{
                                          alignItems: "center",
                                          flexShrink: 0,
                                          mt: -0.5,
                                        }}
                                      >
                                        {editable && (
                                          <>
                                            {usesFieldScore &&
                                              linked?.scored && (
                                                <Tooltip title="ตั้งคะแนน">
                                                  <Button
                                                    variant="quiet"
                                                    iconOnly
                                                    size="md"
                                                    color={ACCENT.cyan}
                                                    startIcon={TuneIcon}
                                                    data-testid="rubric-criterion-scoring-button"
                                                    onClick={() =>
                                                      setScoringCriterion(
                                                        criterion,
                                                      )
                                                    }
                                                  />
                                                </Tooltip>
                                              )}
                                            <Tooltip title="แก้ไขหัวข้อ">
                                              <Button
                                                variant="quiet"
                                                iconOnly
                                                size="md"
                                                color={ACCENT.amber}
                                                startIcon={EditIcon}
                                                data-testid="rubric-criterion-edit-button"
                                                onClick={() =>
                                                  openCriterion(criterion)
                                                }
                                              />
                                            </Tooltip>
                                            <Tooltip title="ลบหัวข้อ">
                                              <Button
                                                variant="ghost"
                                                iconOnly
                                                size="md"
                                                color={ACCENT.red}
                                                startIcon={DeleteIcon}
                                                data-testid="rubric-criterion-delete-button"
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
                                              />
                                            </Tooltip>
                                          </>
                                        )}
                                      </Stack>
                                    </Stack>
                                    <Box sx={{ mt: 1.75, pl: { sm: 5.25 } }}>
                                      {usesFieldScore ? (
                                        linked?.scored ? (
                                          <Stack
                                            direction="row"
                                            sx={{
                                              alignItems: "center",
                                              gap: 1,
                                              flexWrap: "wrap",
                                            }}
                                          >
                                            <Typography
                                              variant="caption"
                                              color="text.secondary"
                                              sx={{ mr: 0.5 }}
                                            >
                                              คะแนน
                                            </Typography>
                                            <FieldScoreChips field={linked} />
                                          </Stack>
                                        ) : (
                                          <Alert severity="warning">
                                            คำถามที่ผูกไว้ไม่ได้เปิดให้คะแนนแล้ว
                                            กรุณาเปิดใน Form Builder
                                            หรือลบหัวข้อนี้
                                          </Alert>
                                        )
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
                                              ระดับคะแนน
                                            </Typography>
                                            {editable && (
                                              <Button
                                                variant="ghost"
                                                color={ACCENT.violet}
                                                size="sm"
                                                startIcon={AddIcon}
                                                data-testid="rubric-level-add-button"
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
                                                    data-testid="rubric-level-row"
                                                    sx={{
                                                      display: "flex",
                                                      alignItems: "center",
                                                      gap: 1,
                                                      px: 1.25,
                                                      py: 0.75,
                                                      borderRadius: 1.5,
                                                      bgcolor: "action.hover",
                                                    }}
                                                  >
                                                    <Box sx={numberBadgeSx}>
                                                      {level.level_no}
                                                    </Box>
                                                    <Box
                                                      sx={{
                                                        flexGrow: 1,
                                                        minWidth: 0,
                                                      }}
                                                    >
                                                      <Typography
                                                        variant="body2"
                                                        sx={{ fontWeight: 500 }}
                                                      >
                                                        {level.label}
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
                                                    <Typography
                                                      variant="body2"
                                                      sx={{
                                                        fontWeight: 600,
                                                        whiteSpace: "nowrap",
                                                      }}
                                                    >
                                                      <Box
                                                        component="span"
                                                        sx={{
                                                          color: ACCENT.violet,
                                                        }}
                                                      >
                                                        {num(level.score)} คะแนน
                                                      </Box>
                                                    </Typography>
                                                    {editable && (
                                                      <>
                                                        <Button
                                                          variant="quiet"
                                                          iconOnly
                                                          size="md"
                                                          color={ACCENT.amber}
                                                          startIcon={EditIcon}
                                                          data-testid="rubric-level-edit-button"
                                                          onClick={() =>
                                                            openLevel(
                                                              criterion,
                                                              level,
                                                            )
                                                          }
                                                        />
                                                        <Button
                                                          variant="ghost"
                                                          iconOnly
                                                          size="md"
                                                          color={ACCENT.red}
                                                          startIcon={DeleteIcon}
                                                          data-testid="rubric-level-delete-button"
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
                                                        />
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
                                                  sx={{
                                                    gap: 0.75,
                                                    flexWrap: "wrap",
                                                  }}
                                                >
                                                  {metadata.level_templates.map(
                                                    (template) => (
                                                      <Button
                                                        key={template.code}
                                                        variant="soft"
                                                        color={ACCENT.violet}
                                                        size="sm"
                                                        startIcon={AutoFixIcon}
                                                        data-testid="rubric-level-template-button"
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
                                    </Box>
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
                                borderRadius: 1.5,
                              }}
                            >
                              <ScaleIcon
                                sx={{ fontSize: 44, color: "text.disabled" }}
                              />
                              <Typography
                                variant="subtitle2"
                                sx={{ mt: 1, mb: 2, fontWeight: 600 }}
                              >
                                ยังไม่มีหัวข้อ
                              </Typography>
                              {selectedMode === "FIELD" &&
                                !allScoredFields.length && (
                                  <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ mb: 2, px: 2 }}
                                  >
                                    ฟอร์มนี้ยังไม่มีคำถามที่เปิดให้คะแนน เปิดใน
                                    Form Builder ก่อนเพิ่มหัวข้อ
                                  </Typography>
                                )}
                              {editable && (
                                <AddCriterionButton
                                  blockedReason={addCriterionBlockedReason}
                                  onClick={() => openCriterion(null)}
                                />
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
                      sx={{
                        minHeight: 430,
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <Box sx={{ textAlign: "center", maxWidth: 420 }}>
                        <FormulaIcon
                          sx={{ fontSize: 58, color: "text.disabled" }}
                        />
                        <Typography
                          variant="h6"
                          sx={{ mt: 1, fontWeight: 600 }}
                        >
                          เลือกหรือสร้างชุดเกณฑ์
                        </Typography>
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          sx={{ mb: 2 }}
                        >
                          เลือกวิธีให้คะแนน สูตร และเกณฑ์ผ่านได้ตอนสร้าง
                        </Typography>
                        {editable && (
                          <Button
                            variant="solid"
                            color={ACCENT.violet}
                            startIcon={AddIcon}
                            data-testid="rubric-empty-add-button"
                            onClick={() => openRubric(null)}
                          >
                            สร้างชุดเกณฑ์แรก
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                )}
              </Grid>
            </Grid>
          </>
        )}
      </Stack>

      {rubricOpen && (
        <RubricDialog
          open
          initial={editingRubric}
          statuses={statuses}
          metadata={metadata}
          saving={saving}
          onClose={() => setRubricOpen(false)}
          onSave={saveRubric}
        />
      )}
      {criterionOpen && selected && (
        <CriterionDialog
          open
          initial={editingCriterion}
          fields={availableScoredFields}
          levelTemplates={metadata.level_templates}
          scoringMode={selected?.scoring_mode ?? "LEVEL"}
          otherWeight={otherWeight}
          nextOrder={(selected?.rubric_criteria.length ?? 0) + 1}
          saving={saving}
          onClose={() => setCriterionOpen(false)}
          onSave={saveCriterion}
        />
      )}
      {scoringCriterion?.field_id &&
        fieldMap.get(scoringCriterion.field_id) && (
          <FieldScoringDialog
            open
            field={fieldMap.get(scoringCriterion.field_id)!}
            saving={saving}
            onClose={() => setScoringCriterion(null)}
            onSave={saveFieldScoring}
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
