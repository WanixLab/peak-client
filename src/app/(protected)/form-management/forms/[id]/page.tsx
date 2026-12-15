"use client";

import * as React from "react";
import { z } from "zod";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  ListItemIcon,
  Menu,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import ListAltOutlinedIcon from "@mui/icons-material/ListAltOutlined";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import RuleOutlinedIcon from "@mui/icons-material/RuleOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import NotInterestedOutlinedIcon from "@mui/icons-material/NotInterestedOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import { alert } from "@/components/alert/AlertProvider";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import KpiCard from "@/components/common/KpiCard";
import PageHeader from "@/components/common/PageHeader";
import SectionHeader from "@/components/common/SectionHeader";
import {
  HeaderAction,
  HeaderBackAction,
  HeaderActionGroup,
} from "@/components/common/PageHeaderActions";
import PageSkeleton from "@/components/common/PageSkeleton";
import { usePagePermission } from "@/components/layout/PagePermission";
import { versionToDraft } from "@/components/form-management/builder/formDraftAdapter";
import FormPreviewDrawer from "@/components/form-management/builder/FormPreviewDrawer";
import {
  zodFieldErrors,
  type FieldErrors,
} from "@/components/form-management/formValidation";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  clearSelectedForm,
  fetchFormDetails,
  fetchFormVersionDetails,
  selectFormDetailStatus,
  selectFormVersionDetailStatus,
  selectFormsError,
  selectSelectedForm,
  selectSelectedFormVersion,
} from "@/redux/slices/formManagementSlice";
import {
  archiveForm,
  checkFormVersionReadiness,
  cloneFormAsTemplate,
  createFormVersion,
  deactivateFormVersion,
  deleteFormVersion,
  publishFormVersion,
  reactivateFormVersion,
  restoreForm,
} from "@/services/formManagementService";
import { VersionStatusChip } from "@/components/form-management/FormPublicationStatus";
import {
  ReadinessIssueList,
  useVersionReadiness,
} from "@/components/form-management/FormReadiness";
import RubricWorkspace from "@/components/form-management/rubric/RubricWorkspace";
import { scoringModeOf } from "@/components/form-management/rubric/rubricConfig";
import {
  isBlockingIssue,
  issueLabel,
} from "@/components/form-management/readinessIssues";
import { isLiveVersion } from "@/components/form-management/formVersions";
import { ACCENT } from "@/theme/accents";
import { selectableCard, softCard } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";
import {
  ACTIVE_STATUS_CODE,
  ARCHIVED_STATUS_CODE,
  DRAFT_STATUS_CODE,
  INACTIVE_STATUS_CODE,
  type RubricDto,
} from "@/models";
import { useBreadcrumbLabel } from "@/components/layout/breadcrumbLabels";
import { CATEGORY_COLORS } from '@/config';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import LoadErrorState from '@/components/common/LoadErrorState';
import { uiPx } from '@/lib/fontScale';

const versionInputSchema = z.object({
  sourceVersionId: z.string().min(1, "กรุณาเลือก Version ต้นฉบับ"),
  versionName: z
    .string()
    .trim()
    .min(1, "กรุณากรอกชื่อฉบับ")
    .max(500, "ชื่อฉบับต้องไม่เกิน 500 ตัวอักษร"),
});

const templateInputSchema = z.object({
  sourceVersionId: z.string().min(1, "กรุณาเลือก Version ต้นฉบับ"),
  name: z
    .string()
    .trim()
    .min(1, "กรุณากรอกชื่อแม่แบบ")
    .max(500, "ชื่อแม่แบบต้องไม่เกิน 500 ตัวอักษร"),
});

/** Only same-app paths are followed after publishing (no open redirects). */
const safeReturnTo = (value: string | null) =>
  value && value.startsWith("/") && !value.startsWith("//") ? value : null;

export default function FormDetailPage() {
  const { id: formId } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const returnQuery = returnTo
    ? `&returnTo=${encodeURIComponent(returnTo)}`
    : "";
  // Bumped after a rubric save or a failed publish so readiness is checked again.
  const [readinessKey, setReadinessKey] = React.useState(0);
  const [focusRubric, setFocusRubric] = React.useState<{ id: string; key: number } | null>(null);
  const setupRef = React.useRef<HTMLDivElement>(null);
  const rubricRef = React.useRef<HTMLDivElement>(null);
  // Rubrics of the draft after an edit in the Rubric tab — keeps the setup
  // panel current without reloading the whole version schema.
  const [editedRubrics, setEditedRubrics] = React.useState<{
    versionId: string;
    rubrics: Array<Omit<RubricDto, "form_versions">>;
  } | null>(null);
  const dispatch = useAppDispatch();
  const form = useAppSelector(selectSelectedForm);
  useBreadcrumbLabel(formId, form?.name);
  const version = useAppSelector(selectSelectedFormVersion);
  const formStatus = useAppSelector(selectFormDetailStatus);
  const versionStatus = useAppSelector(selectFormVersionDetailStatus);
  const error = useAppSelector(selectFormsError);
  const { canManage, isViewOnly } = usePagePermission();
  const canManageForms = canManage && !isViewOnly;
  const { canManage: canManageTemplates } = usePagePermission(
    "/form-management/templates",
  );
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);
  const [sourceVersionId, setSourceVersionId] = React.useState("");
  const [versionName, setVersionName] = React.useState("");
  const [changeSummary, setChangeSummary] = React.useState("");
  const [creatingVersion, setCreatingVersion] = React.useState(false);
  const [publishingVersionId, setPublishingVersionId] = React.useState<
    string | null
  >(null);
  const [lifecycleAction, setLifecycleAction] = React.useState<string | null>(
    null,
  );
  const [templateDialogOpen, setTemplateDialogOpen] = React.useState(false);
  const [templateSourceVersionId, setTemplateSourceVersionId] =
    React.useState("");
  const [templateName, setTemplateName] = React.useState("");
  const [templateDescription, setTemplateDescription] = React.useState("");
  const [cloningTemplate, setCloningTemplate] = React.useState(false);
  const [versionErrors, setVersionErrors] = React.useState<FieldErrors>({});
  const [templateErrors, setTemplateErrors] = React.useState<FieldErrors>({});
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [versionMenu, setVersionMenu] = React.useState<{
    anchor: HTMLElement;
    id: string;
  } | null>(null);

  React.useEffect(() => {
    void dispatch(fetchFormDetails(formId))
      .unwrap()
      .then((loadedForm) => {
        const initialVersion =
          loadedForm.versions.find((item) => !item.published_at) ??
          loadedForm.versions.find((item) => Boolean(item.published_at)) ??
          loadedForm.versions[0];
        if (initialVersion)
          void dispatch(fetchFormVersionDetails(initialVersion.id));
      })
      .catch(() => undefined);
    return () => {
      dispatch(clearSelectedForm());
    };
  }, [dispatch, formId]);

  const draftVersion =
    form?.versions.find((item) => !item.published_at) ?? null;
  const publishedVersions =
    form?.versions.filter((item) => Boolean(item.published_at)) ?? [];
  const activeVersion =
    publishedVersions.find((item) => isLiveVersion(item)) ?? null;
  const latestPublishedVersion = publishedVersions[0] ?? null;
  const nextVersionNo =
    Math.max(0, ...(form?.versions.map((item) => item.version_no) ?? [])) + 1;
  const previewDraft = React.useMemo(
    () => (form && version ? versionToDraft(form, version) : null),
    [form, version],
  );
  // Readiness is checked only for a draft the user can publish.
  const readiness = useVersionReadiness(
    form?.can_manage === true &&
      canManageForms &&
      form.statuses.code !== ARCHIVED_STATUS_CODE
      ? (draftVersion?.id ?? null)
      : null,
    readinessKey,
  );
  // Only the first load blocks the page; reloads after an action keep it on screen.
  const loading = !form && (formStatus === "loading" || formStatus === "idle");

  const openNewVersionDialog = () => {
    if (!form) return;
    if (draftVersion) {
      router.push(
        `/form-management/builder/edit/${form.id}?versionId=${draftVersion.id}${returnQuery}`,
      );
      return;
    }
    const source = latestPublishedVersion ?? form.versions[0];
    if (!source) {
      void alert.warning(
        "ยังสร้าง Version ใหม่ไม่ได้",
        "ไม่พบ Version ต้นฉบับสำหรับคัดลอก",
      );
      return;
    }
    setSourceVersionId(source.id);
    setVersionName(`${form.name} v${nextVersionNo}`);
    setChangeSummary("");
    setVersionErrors({});
    setCreateDialogOpen(true);
  };

  const handleCreateVersion = async () => {
    if (!form) return;
    const result = versionInputSchema.safeParse({
      sourceVersionId,
      versionName,
    });
    if (!result.success) {
      setVersionErrors(zodFieldErrors(result.error));
      return;
    }
    setVersionErrors({});
    setCreatingVersion(true);
    try {
      const created = await pageLoading.run(() => createFormVersion({
        form_id: form.id,
        status_code: DRAFT_STATUS_CODE,
        name: versionName.trim(),
        description: changeSummary.trim() || undefined,
        source_version_id: sourceVersionId,
      }), PAGE_LOADING.create);
      setCreateDialogOpen(false);
      await alert.success(
        `สร้าง v${created.version_no} สำเร็จ`,
        "คัดลอกโครงสร้างเดิมแล้ว ระบบจะเปิดฉบับร่างใหม่สำหรับแก้ไข",
      );
      router.push(
        `/form-management/builder/edit/${form.id}?versionId=${created.id}${returnQuery}`,
      );
    } catch (createError) {
      await alert.error(
        "สร้าง Version ไม่สำเร็จ",
        createError instanceof Error
          ? createError.message
          : String(createError),
      );
    } finally {
      setCreatingVersion(false);
    }
  };

  const handlePublishVersion = async (versionId: string) => {
    setPublishingVersionId(versionId);
    try {
      const readiness = await checkFormVersionReadiness(versionId);
      if (!readiness.is_ready) {
        // The issue list below the KPI cards shows what to fix.
        setReadinessKey((value) => value + 1);
        requestAnimationFrame(() =>
          setupRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        );
        await alert.warning(
          "ฉบับร่างยังไม่พร้อมเผยแพร่",
          `ยังต้องแก้ ${readiness.issues.filter(isBlockingIssue).length} รายการ ดูและกดไปแก้ได้ที่การ์ด “ความพร้อม”`,
        );
        return;
      }
      const warnings = readiness.issues.filter(
        (issue) => !isBlockingIssue(issue),
      );
      const publishingVersion = form?.versions.find((item) => item.id === versionId);
      const confirmed = await alert.confirm(
        `เผยแพร่ v${publishingVersion?.version_no ?? ""}?`,
        [
          activeVersion && activeVersion.id !== versionId
            ? `v${publishingVersion?.version_no ?? ""} จะเปิดใช้งานแทน v${activeVersion.version_no} และ v${activeVersion.version_no} จะถูกปิดใช้งานสำหรับงานใหม่ งานและผลประเมินเดิมไม่เปลี่ยนแปลง`
            : `v${publishingVersion?.version_no ?? ""} จะเปิดใช้งานสำหรับงานใหม่`,
          "",
          "เมื่อเผยแพร่แล้วจะไม่สามารถแก้ไข schema และชุดเกณฑ์เดิมได้ และการแก้ไขครั้งถัดไปต้องสร้าง Version ใหม่",
          ...(warnings.length
            ? [
                "",
                "คำเตือน:",
                ...Array.from(
                  warnings.reduce((counts, issue) => {
                    const label = issueLabel(issue);
                    counts.set(label, (counts.get(label) ?? 0) + 1);
                    return counts;
                  }, new Map<string, number>()),
                ).map(([label, count]) =>
                  count > 1 ? `• ${label} (${count} ข้อ)` : `• ${label}`,
                ),
              ]
            : []),
        ].join("\n"),
        {
          confirmText: "เผยแพร่ Version",
          cancelText: "ตรวจสอบอีกครั้ง",
          icon: "success",
        },
      );
      if (!confirmed) return;
      const publishedVersion = await pageLoading.run(() => publishFormVersion(
        versionId,
        ACTIVE_STATUS_CODE,
      ), PAGE_LOADING.status);
      await dispatch(fetchFormDetails(formId)).unwrap();
      await dispatch(fetchFormVersionDetails(versionId)).unwrap();
      await alert.success(
        `เผยแพร่ v${publishedVersion.version_no} และเปิดใช้งานแล้ว`,
        returnTo
          ? "ระบบจะพากลับไปหน้าสร้างงานประเมินพร้อมเลือกแบบฟอร์มนี้ไว้ให้"
          : "Version นี้ถูกล็อกและพร้อมนำไปใช้ในขั้นตอน Assign",
      );
      if (returnTo) {
        const separator = returnTo.includes("?") ? "&" : "?";
        router.push(`${returnTo}${separator}formId=${formId}`);
      }
    } catch (publishError) {
      await alert.error(
        "เผยแพร่ Version ไม่สำเร็จ",
        publishError instanceof Error
          ? publishError.message
          : String(publishError),
      );
    } finally {
      setPublishingVersionId(null);
    }
  };

  const scrollToRubric = () =>
    requestAnimationFrame(() =>
      rubricRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );

  const showVersionPreview = (versionId: string) => {
    if (version?.id === versionId) return;
    void dispatch(fetchFormVersionDetails(versionId));
  };
  const openPreview = (versionId: string) => {
    showVersionPreview(versionId);
    setPreviewOpen(true);
  };

  const handleDeactivateVersion = async (versionId: string) => {
    const confirmed = await alert.confirm(
      "หยุดใช้งาน Version นี้?",
      "Version นี้จะไม่สามารถนำไป Assign หรือใช้สร้างฟอร์มใหม่ได้ แต่งานและผลประเมินเดิมยังคงอยู่",
      { confirmText: "หยุดใช้งาน", cancelText: "ยกเลิก", icon: "warning" },
    );
    if (!confirmed) return;
    setLifecycleAction(`deactivate:${versionId}`);
    try {
      await pageLoading.run(() => deactivateFormVersion(versionId), PAGE_LOADING.status);
      await dispatch(fetchFormDetails(formId)).unwrap();
      await dispatch(fetchFormVersionDetails(versionId)).unwrap();
      await alert.success(
        "หยุดใช้งาน Version แล้ว",
        "Version ถูกเก็บไว้ในประวัติและไม่รับงานใหม่",
      );
    } catch (actionError) {
      await alert.error(
        "หยุดใช้งานไม่สำเร็จ",
        actionError instanceof Error
          ? actionError.message
          : String(actionError),
      );
    } finally {
      setLifecycleAction(null);
    }
  };

  const handleDeleteVersion = async (versionId: string) => {
    const selectedVersion = form?.versions.find((item) => item.id === versionId);
    if (!selectedVersion) return;
    const confirmed = await alert.confirm(
      `ลบฉบับร่าง v${selectedVersion.version_no}?`,
      "คำถามและชุดเกณฑ์ในฉบับร่างนี้จะถูกลบ Version ที่เผยแพร่แล้วจะไม่เปลี่ยนแปลง",
      { confirmText: "ลบฉบับร่าง", cancelText: "ยกเลิก", icon: "warning" },
    );
    if (!confirmed) return;
    setLifecycleAction(`delete:${versionId}`);
    try {
      await pageLoading.run(() => deleteFormVersion(versionId), PAGE_LOADING.status);
      const refreshed = await dispatch(fetchFormDetails(formId)).unwrap();
      const fallback = refreshed.versions.find((item) => item.id !== versionId);
      if (fallback) await dispatch(fetchFormVersionDetails(fallback.id)).unwrap();
      await alert.success(`ลบฉบับร่าง v${selectedVersion.version_no} แล้ว`);
    } catch (actionError) {
      await alert.error(
        "ลบฉบับร่างไม่สำเร็จ",
        actionError instanceof Error ? actionError.message : String(actionError),
      );
    } finally {
      setLifecycleAction(null);
    }
  };

  const handleReactivateVersion = async (versionId: string) => {
    const selectedVersion = form?.versions.find(
      (item) => item.id === versionId,
    );
    if (!selectedVersion) return;
    const consequence = activeVersion
      ? `Version v${activeVersion.version_no} ที่ใช้งานอยู่จะถูกหยุดใช้งาน และระบบจะกลับมาใช้ Version v${selectedVersion.version_no} สำหรับงานใหม่`
      : `ระบบจะกลับมาใช้ Version v${selectedVersion.version_no} สำหรับงานใหม่`;
    const confirmed = await alert.confirm(
      "นำ Version นี้กลับมาใช้งาน?",
      `${consequence} งานและผลประเมินเดิมจะไม่เปลี่ยนแปลง`,
      { confirmText: "นำกลับมาใช้งาน", cancelText: "ยกเลิก", icon: "warning" },
    );
    if (!confirmed) return;
    setLifecycleAction(`reactivate:${versionId}`);
    try {
      await reactivateFormVersion(versionId);
      await dispatch(fetchFormDetails(formId)).unwrap();
      await dispatch(fetchFormVersionDetails(versionId)).unwrap();
      await alert.success(
        "นำ Version กลับมาใช้งานแล้ว",
        `Version v${selectedVersion.version_no} พร้อมรับงานใหม่`,
      );
    } catch (actionError) {
      await alert.error(
        "นำ Version กลับมาใช้งานไม่สำเร็จ",
        actionError instanceof Error
          ? actionError.message
          : String(actionError),
      );
    } finally {
      setLifecycleAction(null);
    }
  };

  const handleArchive = async () => {
    if (!form) return;
    const confirmed = await alert.confirm(
      `เก็บ${form.is_template ? "แม่แบบ" : "แบบฟอร์ม"}นี้ถาวร?`,
      "รายการจะถูกซ่อนจากหน้าปกติและหยุดรับงานใหม่ แต่ข้อมูล Assignment และผลประเมินเดิมจะไม่ถูกลบ",
      { confirmText: "เก็บถาวร", cancelText: "ยกเลิก", icon: "warning" },
    );
    if (!confirmed) return;
    setLifecycleAction("archive");
    try {
      await pageLoading.run(() => archiveForm(form.id), PAGE_LOADING.status);
      await dispatch(fetchFormDetails(formId)).unwrap();
      await alert.success(
        "เก็บถาวรแล้ว",
        "สามารถนำกลับมาได้จากตัวกรองรายการเก็บถาวร",
      );
    } catch (actionError) {
      await alert.error(
        "เก็บถาวรไม่สำเร็จ",
        actionError instanceof Error
          ? actionError.message
          : String(actionError),
      );
    } finally {
      setLifecycleAction(null);
    }
  };

  const handleRestore = async () => {
    if (!form) return;
    setLifecycleAction("restore");
    try {
      await pageLoading.run(() => restoreForm(form.id), PAGE_LOADING.status);
      await dispatch(fetchFormDetails(formId)).unwrap();
      await alert.success(
        "นำรายการกลับมาแล้ว",
        "รายการจะแสดงในหน้ากำลังใช้งานอีกครั้ง",
      );
    } catch (actionError) {
      await alert.error(
        "นำรายการกลับไม่สำเร็จ",
        actionError instanceof Error
          ? actionError.message
          : String(actionError),
      );
    } finally {
      setLifecycleAction(null);
    }
  };

  const openTemplateDialog = () => {
    if (!form) return;
    const source =
      activeVersion ??
      latestPublishedVersion ??
      draftVersion ??
      form.versions[0];
    if (!source) {
      void alert.warning(
        "ยังสร้างแม่แบบไม่ได้",
        "แบบฟอร์มนี้ยังไม่มีเวอร์ชันสำหรับคัดลอก",
      );
      return;
    }
    setTemplateSourceVersionId(source.id);
    setTemplateName(`${form.name} (แม่แบบ)`);
    setTemplateDescription(form.description ?? "");
    setTemplateErrors({});
    setTemplateDialogOpen(true);
  };

  const handleCloneAsTemplate = async () => {
    if (!form) return;
    const result = templateInputSchema.safeParse({
      sourceVersionId: templateSourceVersionId,
      name: templateName,
    });
    if (!result.success) {
      setTemplateErrors(zodFieldErrors(result.error));
      return;
    }
    setTemplateErrors({});
    setCloningTemplate(true);
    try {
      const created = await pageLoading.run(() => cloneFormAsTemplate(form.id, {
        source_version_id: templateSourceVersionId,
        name: templateName.trim(),
        description: templateDescription.trim() || undefined,
        is_private: form.is_private,
      }), PAGE_LOADING.create);
      setTemplateDialogOpen(false);
      await alert.success(
        "สร้างแม่แบบแล้ว",
        "แบบฟอร์มต้นฉบับยังคงอยู่ และแม่แบบใหม่ถูกสร้างเป็นฉบับร่าง",
      );
      router.push(`/form-management/forms/${created.id}`);
    } catch (actionError) {
      await alert.error(
        "สร้างแม่แบบไม่สำเร็จ",
        actionError instanceof Error
          ? actionError.message
          : String(actionError),
      );
    } finally {
      setCloningTemplate(false);
    }
  };

  if (loading) {
    return (
      <PageSkeleton variant="detail" kpis={4} />
    );
  }

  if (formStatus === "failed" || !form) {
    return (
      <Stack spacing={3}>
        <PageHeader
          testId="form-detail-header"
          eyebrow="รายละเอียดแบบฟอร์ม"
          icon={DescriptionOutlinedIcon}
          title="ไม่พบแบบฟอร์ม"
          description="ไม่สามารถเปิดรายละเอียดแบบฟอร์มรายการนี้ได้"
          variant="plain"
        />
        <LoadErrorState message={error ?? "โหลดรายละเอียดแบบฟอร์มไม่สำเร็จ"} />
        <Box
          component={Link}
          href="/form-management/forms"
          sx={{ textDecoration: "none", alignSelf: "flex-start" }}
        >
          <Button variant="soft" startIcon={ArrowBackRoundedIcon} data-testid="form-detail-not-found-back-button">
            กลับหน้ารายการ
          </Button>
        </Box>
      </Stack>
    );
  }

  const archived = form.statuses.code === ARCHIVED_STATUS_CODE;
  const canManageRecord =
    form.can_manage === true &&
    (form.is_template ? canManageTemplates : canManageForms);
  const canCreateTemplate =
    form.can_manage === true &&
    canManageForms &&
    canManageTemplates &&
    !form.is_template &&
    !archived;
  const listHref = form.is_template
    ? "/form-management/templates"
    : "/form-management/forms";
  const editHref = (versionId: string) =>
    `/form-management/builder/edit/${form.id}?versionId=${versionId}${returnQuery}`;
  const showSetup = canManageRecord && !archived && Boolean(draftVersion);

  // KPI numbers follow the version shown in the tabs (the draft by default).
  const fields =
    version?.form_sections.flatMap((section) => section.form_fields) ?? [];
  const scoredCount = fields.filter((field) => field.form_field_scoring).length;
  const shownRubrics =
    (editedRubrics && editedRubrics.versionId === version?.id
      ? editedRubrics.rubrics
      : version?.rubrics
    )?.map((item) => ({ ...item, scoring_mode: scoringModeOf(item) })) ?? [];
  const fieldModeCount = shownRubrics.filter(
    (item) => item.scoring_mode === "FIELD",
  ).length;
  const levelModeCount = shownRubrics.length - fieldModeCount;
  const versionLabel = version ? `v${version.version_no}` : "";
  const openRubricTab = (rubricId?: string) => {
    if (draftVersion && version?.id !== draftVersion.id)
      showVersionPreview(draftVersion.id);
    if (rubricId) setFocusRubric((current) => ({ id: rubricId, key: (current?.key ?? 0) + 1 }));
    scrollToRubric();
  };
  const meta: Array<{ label: string; value: React.ReactNode }> = [
    { label: "ประเภท", value: form.is_template ? "แม่แบบ" : "แบบฟอร์ม" },
    { label: "หมวด", value: form.form_categories?.name ?? "ไม่ระบุ" },
    {
      label: "หน่วยงานเจ้าของ",
      value: form.departments?.name ?? "ฟอร์มส่วนกลาง",
    },
    {
      label: "การมองเห็น",
      value: (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
          {form.is_private ? (
            <LockOutlinedIcon sx={{ fontSize: 16 }} />
          ) : (
            <PublicOutlinedIcon sx={{ fontSize: 16 }} />
          )}
          <span>{form.is_private ? "จำกัดสิทธิ์" : "ใช้ร่วมกัน"}</span>
        </Stack>
      ),
    },
    { label: "สร้างโดย", value: form.created_by },
    { label: "สร้างเมื่อ", value: formatIsoDateTime(form.created_at) },
    {
      label: "แก้ไขล่าสุด",
      value: formatIsoDateTime(form.updated_at ?? form.created_at),
    },
    {
      label: "แท็ก",
      value: form.tags.length ? (
        <Stack direction="row" sx={{ gap: 0.5, flexWrap: "wrap" }}>
          {form.tags.map((tag) => (
            <Chip
              key={tag.id}
              label={tag.name}
              size="sm"
              color={CATEGORY_COLORS.info.TAG}
              variant="plain"
            />
          ))}
        </Stack>
      ) : (
        "-"
      ),
    },
  ];
  const menuVersion =
    form.versions.find((item) => item.id === versionMenu?.id) ?? null;

  // Three cards fill the row when the readiness card is hidden.
  // Readiness only applies to the draft; a published version shows when it went live.
  const showReadiness = showSetup && version?.id === draftVersion?.id;
  const kpiSize = { xs: 12, sm: 6, lg: 3 };

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="form-detail-header"
        eyebrow="รายละเอียดแบบฟอร์ม"
        compact
        title={form.name}
        description={form.code}
        icon={
          form.is_template ? ViewQuiltOutlinedIcon : DescriptionOutlinedIcon
        }
        actions={
          <HeaderActionGroup>
            <HeaderAction
              intent="preview"
              icon={VisibilityOutlinedIcon}
              disabled={!previewDraft}
              onClick={() => setPreviewOpen(true)}
              testId="form-detail-preview-button"
            >
              ดูตัวอย่าง
            </HeaderAction>
            {canCreateTemplate && (
              <HeaderAction
                intent="copy"
                icon={ContentCopyRoundedIcon}
                onClick={openTemplateDialog}
                testId="form-detail-create-template-button"
              >
                สร้างแม่แบบ
              </HeaderAction>
            )}
            {canManageRecord && !archived && (
              <HeaderAction
                intent="archive"
                icon={ArchiveOutlinedIcon}
                loading={lifecycleAction === "archive"}
                onClick={() => void handleArchive()}
                testId="form-detail-archive-button"
              >
                เก็บถาวร
              </HeaderAction>
            )}
            {canManageRecord &&
              (archived ? (
                <HeaderAction
                  intent="restore"
                  icon={RestoreOutlinedIcon}
                  loading={lifecycleAction === "restore"}
                  onClick={() => void handleRestore()}
                  testId="form-detail-restore-button"
                >
                  นำกลับมาใช้
                </HeaderAction>
              ) : draftVersion ? (
                <>
                  <HeaderAction
                    intent="edit"
                    icon={EditOutlinedIcon}
                    href={editHref(draftVersion.id)}
                    title={`แก้ไขฉบับร่าง v${draftVersion.version_no}`}
                    testId="form-detail-edit-draft-button"
                  >
                    แก้ไข v{draftVersion.version_no}
                  </HeaderAction>
                  <HeaderAction
                    intent="publish"
                    icon={RocketLaunchOutlinedIcon}
                    loading={publishingVersionId === draftVersion.id}
                    onClick={() => void handlePublishVersion(draftVersion.id)}
                    title={`ตรวจสอบความครบถ้วนแล้วเผยแพร่ฉบับร่าง v${draftVersion.version_no}`}
                    testId="form-detail-publish-button"
                  >
                    เผยแพร่ v{draftVersion.version_no}
                  </HeaderAction>
                </>
              ) : (
                <HeaderAction
                  intent="create"
                  icon={AddRoundedIcon}
                  onClick={openNewVersionDialog}
                  testId="form-detail-new-version-button"
                >
                  เวอร์ชันใหม่
                </HeaderAction>
              ))}
            <HeaderBackAction href={listHref} label="กลับหน้ารายการ" testId="form-detail-back-button" />
          </HeaderActionGroup>
        }
      />

      {returnTo && (
        <Alert severity="info">
          เผยแพร่เสร็จแล้วระบบจะพากลับไปหน้าสร้างงานประเมินให้
        </Alert>
      )}

      <Box ref={setupRef} sx={{ scrollMarginTop: 96 }}>
        <Grid container spacing={2.5}>
          <Grid size={kpiSize}>
            <KpiCard
              label="เวอร์ชันที่เลือก"
              value={
                version ? `v${version.version_no}` : <Skeleton width={40} />
              }
              icon={
                !version || !version.published_at
                  ? EditOutlinedIcon
                  : isLiveVersion(version)
                    ? CheckCircleRoundedIcon
                    : NotInterestedOutlinedIcon
              }
              color={
                !version
                  ? ACCENT.slate
                  : !version.published_at
                    ? ACCENT.slate
                    : isLiveVersion(version)
                      ? ACCENT.green
                      : ACCENT.slate
              }
              caption={
                !version
                  ? undefined
                  : !version.published_at
                    ? "ฉบับร่าง ยังไม่เผยแพร่"
                    : isLiveVersion(version)
                      ? "ใช้งานอยู่"
                      : (version.statuses?.name ?? "ปิดใช้งาน")
              }
            />
          </Grid>
          <Grid size={kpiSize}>
            <KpiCard
              label={`คำถาม ${versionLabel}`}
              value={version ? fields.length : <Skeleton width={40} />}
              icon={ListAltOutlinedIcon}
              color={ACCENT.blue}
              caption={
                version
                  ? `${version.form_sections.length} ส่วน, ให้คะแนน ${scoredCount} ข้อ`
                  : undefined
              }
            />
          </Grid>
          <Grid size={kpiSize}>
            <KpiCard
              label={`ชุดเกณฑ์ ${versionLabel}`}
              value={version ? shownRubrics.length : <Skeleton width={40} />}
              icon={RuleOutlinedIcon}
              color={ACCENT.violet}
              caption={
                version
                  ? shownRubrics.length
                    ? [
                        fieldModeCount && `${fieldModeCount} จากคำตอบ`,
                        levelModeCount && `${levelModeCount} เลือกระดับ`,
                      ]
                        .filter(Boolean)
                        .join(", ")
                    : "ยังไม่มีชุดเกณฑ์"
                  : undefined
              }
            />
          </Grid>
          <Grid size={kpiSize}>
            {showReadiness ? (
              <KpiCard
                label={`ความพร้อม v${draftVersion?.version_no}`}
                value={
                  readiness.loading ? (
                    <Skeleton width={90} />
                  ) : readiness.blocking.length ? (
                    `ต้องแก้ ${readiness.blocking.length}`
                  ) : (
                    "เผยแพร่ได้"
                  )
                }
                icon={
                  readiness.blocking.length
                    ? ErrorOutlineRoundedIcon
                    : VerifiedOutlinedIcon
                }
                color={
                  readiness.blocking.length
                    ? ACCENT.red
                    : readiness.warnings.length
                      ? ACCENT.amber
                      : ACCENT.green
                }
                caption={
                  readiness.error
                    ? "ตรวจไม่สำเร็จ"
                    : readiness.warnings.length
                      ? `คำเตือน ${readiness.warnings.length} ข้อ`
                      : readiness.blocking.length
                        ? "ดูรายการด้านล่าง"
                        : "ไม่พบปัญหา"
                }
              />
            ) : (
              <KpiCard
                label={
                  version ? `การเผยแพร่ v${version.version_no}` : "การเผยแพร่"
                }
                value={
                  !version ? (
                    <Skeleton width={90} />
                  ) : version.published_at ? (
                    "เผยแพร่แล้ว"
                  ) : (
                    "ยังไม่เผยแพร่"
                  )
                }
                icon={
                  version?.published_at
                    ? RocketLaunchOutlinedIcon
                    : HistoryRoundedIcon
                }
                color={version?.published_at ? ACCENT.indigo : ACCENT.slate}
                caption={
                  version?.published_at
                    ? formatIsoDateTime(version.published_at)
                    : version
                      ? `สร้างเมื่อ ${formatIsoDateTime(version.created_at)}`
                      : undefined
                }
              />
            )}
          </Grid>
        </Grid>
        {showReadiness &&
          draftVersion &&
          !readiness.loading &&
          (readiness.error || readiness.blocking.length > 0) && (
            <Card sx={[softCard, { mt: 2.5 }]}>
              <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                <SectionHeader
                  title={`สิ่งที่ต้องตรวจก่อนเผยแพร่ v${draftVersion.version_no}`}
                  meta={
                    readiness.error
                      ? "ตรวจความพร้อมไม่สำเร็จ"
                      : `ต้องแก้ ${readiness.blocking.length} ข้อก่อนเผยแพร่`
                  }
                  action={
                    readiness.error ? (
                      <Button
                        variant="soft"
                        size="sm"
                        data-testid="form-detail-readiness-retry-button"
                        onClick={() => setReadinessKey((value) => value + 1)}
                      >
                        ลองอีกครั้ง
                      </Button>
                    ) : undefined
                  }
                />
                <Box sx={{ mt: 1.5 }} />
                <ReadinessIssueList
                  issues={readiness.blocking}
                  builderHref={editHref(draftVersion.id)}
                  onOpenRubric={openRubricTab}
                />
              </CardContent>
            </Card>
          )}
      </Box>

      <Box
        sx={{
          display: "grid",
          gap: 2.5,
          gridTemplateColumns: {
            xs: "1fr",
            lg: "minmax(0, 3fr) minmax(0, 2fr)",
          },
          alignItems: "stretch",
        }}
      >
        <Card sx={[softCard, { height: "100%" }]}>
          <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
            <SectionHeader title="รายละเอียดแบบฟอร์ม" />
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.75, whiteSpace: "pre-wrap", lineHeight: 1.7 }}
            >
              {form.description || "ยังไม่มีคำอธิบายสำหรับแบบฟอร์มนี้"}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Grid container spacing={2}>
              {meta.map((item) => (
                <Grid key={item.label} size={{ xs: 6, md: 3 }}>
                  <Typography variant="caption" color="text.secondary">
                    {item.label}
                  </Typography>
                  <Box
                    sx={{
                      typography: "body2",
                      fontWeight: 500,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {item.value}
                  </Box>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>

        <Card sx={[softCard, { height: "100%" }]}>
          <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
            <Box sx={{ mb: 1.5 }}>
              <SectionHeader
                title="เวอร์ชัน"
                meta={`${form.versions.length} เวอร์ชัน กดเพื่อดูชุดเกณฑ์ของเวอร์ชันนั้น`}
              />
            </Box>
            {form.versions.length ? (
              <Stack
                spacing={1.25}
                sx={{
                  maxHeight: { lg: 400 },
                  overflowY: "auto",
                  "& > *": { flexShrink: 0 },
                  // Room for the selected card's ring and hover shadow inside the scroller.
                  py: 0.5,
                  mx: -0.5,
                  px: 0.5,
                }}
              >
                {form.versions.map((item) => {
                  const tone =
                    item.statuses?.code === INACTIVE_STATUS_CODE
                      ? ACCENT.red
                      : item.published_at
                        ? ACCENT.green
                        : ACCENT.slate;
                  return (
                    <Stack
                      key={item.id}
                      direction="row"
                      spacing={1.5}
                      role="button"
                      tabIndex={0}
                      aria-pressed={version?.id === item.id}
                      data-testid="form-detail-version-item"
                      onClick={() => showVersionPreview(item.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          showVersionPreview(item.id);
                        }
                      }}
                      sx={[
                        selectableCard(version?.id === item.id),
                        {
                          alignItems: "center",
                          py: 1.5,
                          px: 1.75,
                          cursor: "pointer",
                          "&:focus-visible": {
                            outline: `2px solid ${alpha(ACCENT.violet, 0.6)}`,
                            outlineOffset: 1,
                          },
                        },
                      ]}
                    >
                      <Avatar
                        sx={{
                          width: uiPx(36),
                          height: uiPx(36),
                          fontSize: 12,
                          fontWeight: 600,
                          bgcolor: alpha(tone, 0.12),
                          color: tone,
                        }}
                      >
                        v{item.version_no}
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ fontWeight: 500 }}
                        >
                          {item.name}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          noWrap
                          sx={{ display: "block" }}
                        >
                          {item.published_at ? "เผยแพร่" : "สร้าง"}{" "}
                          {formatIsoDateTime(
                            item.published_at ?? item.created_at,
                          )}
                          {item.description ? ` - ${item.description}` : ""}
                        </Typography>
                      </Box>
                      <VersionStatusChip version={item} variant="plain" />
                      <Button
                        variant="quiet"
                        color={ACCENT.indigo}
                        size="sm"
                        iconOnly
                        startIcon={MoreHorizRoundedIcon}
                        aria-label={`คำสั่งของ v${item.version_no}`}
                        data-testid="form-detail-version-menu-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setVersionMenu({
                            anchor: event.currentTarget,
                            id: item.id,
                          });
                        }}
                      />
                    </Stack>
                  );
                })}
              </Stack>
            ) : (
              <Typography variant="body2" color="text.secondary">
                ยังไม่มีเวอร์ชัน
              </Typography>
            )}
          </CardContent>
        </Card>
      </Box>

      <Box ref={rubricRef} sx={{ scrollMarginTop: 96 }}>
        {version && versionStatus !== "loading" ? (
          <RubricWorkspace
            embedded
            initialFormId={form.id}
            initialVersionId={version.id}
            hostForm={form}
            hostVersion={version}
            focusRubric={focusRubric}
            onChanged={(rubrics) => {
              setEditedRubrics({ versionId: version.id, rubrics });
              setReadinessKey((value) => value + 1);
            }}
          />
        ) : (
          <Skeleton variant="rounded" height={320} />
        )}
      </Box>
      <Menu
        anchorEl={versionMenu?.anchor ?? null}
        open={Boolean(versionMenu)}
        onClose={() => setVersionMenu(null)}
        data-testid="form-detail-version-menu"
      >
        {menuVersion && [
          <MenuItem
            key="preview"
            data-testid="form-detail-version-menu-preview-item"
            onClick={() => {
              setVersionMenu(null);
              openPreview(menuVersion.id);
            }}
          >
            <ListItemIcon>
              <VisibilityOutlinedIcon fontSize="small" />
            </ListItemIcon>
            ดูตัวอย่าง
          </MenuItem>,
          canManageRecord && !menuVersion.published_at && (
            <MenuItem
              key="edit"
              data-testid="form-detail-version-menu-edit-item"
              component={Link}
              href={editHref(menuVersion.id)}
            >
              <ListItemIcon>
                <EditOutlinedIcon fontSize="small" />
              </ListItemIcon>
              แก้ไขคำถาม
            </MenuItem>
          ),
          canManageRecord &&
            !archived &&
            !menuVersion.published_at &&
            publishedVersions.length > 0 && (
              <MenuItem
                key="delete"
                data-testid="form-detail-version-menu-delete-item"
                sx={{ color: "error.main" }}
                onClick={() => {
                  setVersionMenu(null);
                  void handleDeleteVersion(menuVersion.id);
                }}
              >
                <ListItemIcon sx={{ color: "error.main" }}>
                  <DeleteOutlineIcon fontSize="small" />
                </ListItemIcon>
                ลบฉบับร่าง
              </MenuItem>
            ),
          canManageRecord &&
            !archived &&
            menuVersion.published_at &&
            isLiveVersion(menuVersion) && (
              <MenuItem
                key="deactivate"
                data-testid="form-detail-version-menu-deactivate-item"
                sx={{ color: "error.main" }}
                onClick={() => {
                  setVersionMenu(null);
                  void handleDeactivateVersion(menuVersion.id);
                }}
              >
                <ListItemIcon sx={{ color: "error.main" }}>
                  <NotInterestedOutlinedIcon fontSize="small" />
                </ListItemIcon>
                หยุดใช้งาน
              </MenuItem>
            ),
          canManageRecord &&
            !archived &&
            menuVersion.published_at &&
            menuVersion.statuses?.code === INACTIVE_STATUS_CODE && (
              <MenuItem
                key="reactivate"
                data-testid="form-detail-version-menu-reactivate-item"
                onClick={() => {
                  setVersionMenu(null);
                  void handleReactivateVersion(menuVersion.id);
                }}
              >
                <ListItemIcon>
                  <RestoreOutlinedIcon fontSize="small" />
                </ListItemIcon>
                นำกลับมาใช้งาน
              </MenuItem>
            ),
        ]}
      </Menu>

      {previewDraft && (
        <FormPreviewDrawer
          key={version?.id}
          open={previewOpen && versionStatus !== "loading"}
          draft={previewDraft}
          rubrics={shownRubrics.filter((item) => item.is_active)}
          onClose={() => setPreviewOpen(false)}
        />
      )}

      <Dialog
        open={createDialogOpen}
        onClose={creatingVersion ? undefined : () => setCreateDialogOpen(false)}
        fullWidth
        maxWidth="sm"
        data-testid="form-detail-new-version-dialog"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>สร้าง Version ใหม่</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                p: 1.5,
                borderRadius: 1.25,
                bgcolor: alpha(ACCENT.violet, 0.07),
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">
                  เลข Version ใหม่
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                  ระบบกำหนดให้อัตโนมัติ
                </Typography>
              </Box>
              <Chip
                label={`v${nextVersionNo}`}
                color={CATEGORY_COLORS.info.VERSION}
                variant="plain"
              />
            </Box>

            <TextField
              select
              label="คัดลอกโครงสร้างจาก"
              value={sourceVersionId}
              onChange={(event) => setSourceVersionId(event.target.value)}
              slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'form-detail-new-version-source-select' } as React.HTMLAttributes<HTMLDivElement> } }}
              required
              error={Boolean(versionErrors.sourceVersionId)}
              helperText={versionErrors.sourceVersionId}
            >
              {publishedVersions.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  v{item.version_no} {item.name}
                  {item.id === latestPublishedVersion?.id ? " (ล่าสุด)" : ""}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="ชื่อฉบับ"
              value={versionName}
              onChange={(event) => setVersionName(event.target.value)}
              placeholder="เช่น ปรับเกณฑ์คะแนน ภาคเรียน 1/2569"
              slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'form-detail-new-version-name-input' } }}
              required
              error={Boolean(versionErrors.versionName)}
              helperText={versionErrors.versionName}
            />

            <TextField
              label="สรุปการเปลี่ยนแปลง"
              value={changeSummary}
              onChange={(event) => setChangeSummary(event.target.value)}
              placeholder="เช่น ปรับน้ำหนักคะแนนและเพิ่มหัวข้อความคิดเห็น"
              slotProps={{ htmlInput: { 'data-testid': 'form-detail-new-version-summary-input' } }}
              multiline
              minRows={3}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="solid"
            color={ACCENT.red}
            data-testid="form-detail-new-version-cancel-button"
            onClick={() => setCreateDialogOpen(false)}
            disabled={creatingVersion}
          >
            ยกเลิก
          </Button>
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={AddRoundedIcon}
            data-testid="form-detail-new-version-confirm-button"
            onClick={() => void handleCreateVersion()}
            loading={creatingVersion}
          >
            สร้างและแก้ไข
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={templateDialogOpen}
        onClose={
          cloningTemplate ? undefined : () => setTemplateDialogOpen(false)
        }
        fullWidth
        maxWidth="sm"
        data-testid="form-detail-template-dialog"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>
          สร้างแม่แบบจากแบบฟอร์มนี้
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25} sx={{ pt: 0.5 }}>
            <Alert severity="info">
              ระบบจะคัดลอกโครงสร้างเป็นแม่แบบฉบับร่างใหม่
              แบบฟอร์มต้นฉบับและการเผยแพร่เดิมจะไม่เปลี่ยนแปลง
            </Alert>
            <TextField
              select
              label="คัดลอกโครงสร้างจาก"
              value={templateSourceVersionId}
              onChange={(event) =>
                setTemplateSourceVersionId(event.target.value)
              }
              slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'form-detail-template-source-select' } as React.HTMLAttributes<HTMLDivElement> } }}
              required
              error={Boolean(templateErrors.sourceVersionId)}
              helperText={templateErrors.sourceVersionId}
            >
              {form.versions.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  v{item.version_no} {item.name}
                  {item.published_at ? " (เผยแพร่แล้ว)" : " (ฉบับร่าง)"}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="ชื่อแม่แบบ"
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              placeholder="เช่น แม่แบบประเมินผลการทำงานกลุ่ม"
              required
              error={Boolean(templateErrors.name)}
              helperText={templateErrors.name}
              slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'form-detail-template-name-input' } }}
            />
            <TextField
              label="คำอธิบายแม่แบบ"
              value={templateDescription}
              onChange={(event) => setTemplateDescription(event.target.value)}
              placeholder="อธิบายกรณีใช้งานของแม่แบบนี้"
              slotProps={{ htmlInput: { 'data-testid': 'form-detail-template-description-input' } }}
              multiline
              minRows={3}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="ghost"
            color={ACCENT.slate}
            data-testid="form-detail-template-cancel-button"
            onClick={() => setTemplateDialogOpen(false)}
            disabled={cloningTemplate}
          >
            ยกเลิก
          </Button>
          <Button
            variant="solid"
            startIcon={ContentCopyRoundedIcon}
            loading={cloningTemplate}
            data-testid="form-detail-template-confirm-button"
            onClick={() => void handleCloneAsTemplate()}
          >
            สร้างแม่แบบฉบับร่าง
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
