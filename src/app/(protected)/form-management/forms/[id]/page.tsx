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
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import DraftsOutlinedIcon from "@mui/icons-material/DraftsOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FolderCopyOutlinedIcon from "@mui/icons-material/FolderCopyOutlined";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import NotInterestedOutlinedIcon from "@mui/icons-material/NotInterestedOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import RestoreOutlinedIcon from "@mui/icons-material/RestoreOutlined";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import { alert } from "@/components/alert/AlertProvider";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import KpiCard from "@/components/common/KpiCard";
import PageHeader from "@/components/common/PageHeader";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
import { usePagePermission } from "@/components/layout/PagePermission";
import { versionToDraft } from "@/components/form-management/builder/formDraftAdapter";
import FormRenderer from "@/components/form-management/renderer/FormRenderer";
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
  publishFormVersion,
  reactivateFormVersion,
  restoreForm,
} from "@/services/formManagementService";
import FormPublicationStatus, {
  VersionStatusChip,
} from "@/components/form-management/FormPublicationStatus";
import FormSetupPanel from "@/components/form-management/FormSetupPanel";
import RubricWorkspace from "@/components/form-management/rubric/RubricWorkspace";
import {
  isBlockingIssue,
  issueLabel,
} from "@/components/form-management/readinessIssues";
import { isLiveVersion } from "@/components/form-management/formVersions";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";
import {
  ACTIVE_STATUS_CODE,
  ARCHIVED_STATUS_CODE,
  DRAFT_STATUS_CODE,
  INACTIVE_STATUS_CODE,
  type RubricDto,
} from "@/models";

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

type DetailTab = "overview" | "rubric" | "preview";
const DETAIL_TABS: DetailTab[] = ["overview", "rubric", "preview"];

/** Only same-app paths are followed after publishing (no open redirects). */
const safeReturnTo = (value: string | null) =>
  value && value.startsWith("/") && !value.startsWith("//") ? value : null;

function MetaItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof CategoryOutlinedIcon;
}) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          width: 38,
          height: 38,
          borderRadius: 1.75,
          color: ACCENT.violet,
          bgcolor: alpha(ACCENT.violet, 0.08),
          flexShrink: 0,
        }}
      >
        <Icon sx={{ fontSize: 19 }} />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography
          variant="body2"
          sx={{ fontWeight: 500, overflowWrap: "anywhere" }}
        >
          {value}
        </Typography>
      </Box>
    </Stack>
  );
}

export default function FormDetailPage() {
  const { id: formId } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeReturnTo(searchParams.get("returnTo"));
  const returnQuery = returnTo
    ? `&returnTo=${encodeURIComponent(returnTo)}`
    : "";
  const [tab, setTab] = React.useState<DetailTab>(
    () =>
      DETAIL_TABS.find((item) => item === searchParams.get("tab")) ??
      "overview",
  );
  // Bumped after a rubric save or a failed publish so the setup panel re-checks.
  const [readinessKey, setReadinessKey] = React.useState(0);
  const setupRef = React.useRef<HTMLDivElement>(null);
  const tabsRef = React.useRef<HTMLDivElement>(null);
  // Rubrics of the draft after an edit in the Rubric tab — keeps the setup
  // panel current without reloading the whole version schema.
  const [editedRubrics, setEditedRubrics] = React.useState<{
    versionId: string;
    rubrics: Array<Pick<RubricDto, "id" | "name" | "scoring_mode">>;
  } | null>(null);
  const dispatch = useAppDispatch();
  const form = useAppSelector(selectSelectedForm);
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
      const created = await createFormVersion({
        form_id: form.id,
        status_code: DRAFT_STATUS_CODE,
        name: versionName.trim(),
        description: changeSummary.trim() || undefined,
        source_version_id: sourceVersionId,
      });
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
        // The setup panel lists every issue with a link to where it is fixed.
        changeTab("overview");
        setReadinessKey((value) => value + 1);
        requestAnimationFrame(() =>
          setupRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        );
        await alert.warning(
          "ฉบับร่างยังไม่พร้อมเผยแพร่",
          `ยังต้องแก้ ${readiness.issues.filter(isBlockingIssue).length} รายการ ดูรายละเอียดและกดไปแก้ได้ที่แผง “เตรียมฉบับร่าง”`,
        );
        return;
      }
      const warnings = readiness.issues.filter(
        (issue) => !isBlockingIssue(issue),
      );
      const confirmed = await alert.confirm(
        "เผยแพร่ Version นี้?",
        [
          "เมื่อเผยแพร่แล้วจะไม่สามารถแก้ไข schema และ Rubric เดิมได้ และการแก้ไขครั้งถัดไปต้องสร้าง Version ใหม่",
          ...(warnings.length
            ? [
                "",
                "คำเตือน:",
                ...warnings.map((issue) => `• ${issueLabel(issue)}`),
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
      const publishedVersion = await publishFormVersion(
        versionId,
        ACTIVE_STATUS_CODE,
      );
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

  const changeTab = (next: DetailTab) => {
    setTab(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === "overview") params.delete("tab");
    else params.set("tab", next);
    const query = params.toString();
    router.replace(
      `/form-management/forms/${formId}${query ? `?${query}` : ""}`,
      { scroll: false },
    );
  };

  const showVersionPreview = (versionId: string) => {
    if (version?.id === versionId) return;
    void dispatch(fetchFormVersionDetails(versionId));
  };
  const openPreview = (versionId: string) => {
    showVersionPreview(versionId);
    changeTab("preview");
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
      await deactivateFormVersion(versionId);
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
      await archiveForm(form.id);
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
      await restoreForm(form.id);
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
      const created = await cloneFormAsTemplate(form.id, {
        source_version_id: templateSourceVersionId,
        name: templateName.trim(),
        description: templateDescription.trim() || undefined,
        is_private: form.is_private,
      });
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
      <PageLoadingOverlay
        title="กำลังโหลดรายละเอียดแบบฟอร์ม"
        description="ระบบกำลังโหลดข้อมูล เวอร์ชัน และตัวอย่างแบบฟอร์ม"
      />
    );
  }

  if (formStatus === "failed" || !form) {
    return (
      <Stack spacing={2.5}>
        <PageHeader
          title="ไม่พบแบบฟอร์ม"
          description="ไม่สามารถเปิดรายละเอียดแบบฟอร์มรายการนี้ได้"
          variant="plain"
        />
        <Alert severity="error">
          {error ?? "โหลดรายละเอียดแบบฟอร์มไม่สำเร็จ"}
        </Alert>
        <Box
          component={Link}
          href="/form-management/forms"
          sx={{ textDecoration: "none", alignSelf: "flex-start" }}
        >
          <Button variant="soft" startIcon={ArrowBackRoundedIcon}>
            กลับหน้ารายการ
          </Button>
        </Box>
      </Stack>
    );
  }

  const selectedVersionSummary =
    form.versions.find((item) => item.id === version?.id) ??
    draftVersion ??
    latestPublishedVersion ??
    form.versions[0] ??
    null;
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

  return (
    <Stack spacing={3}>
      <PageHeader
        eyebrow="FORM DETAILS"
        wrapActions
        title={form.name}
        description={`${form.code} · ดูข้อมูลและหน้าตาแบบฟอร์มก่อนนำไปใช้งาน`}
        icon={
          form.is_template ? ViewQuiltOutlinedIcon : DescriptionOutlinedIcon
        }
        actions={
          <>
            <Box
              component={Link}
              href={listHref}
              sx={{ textDecoration: "none" }}
            >
              <Button
                variant="soft"
                color="#ffffff"
                startIcon={ArrowBackRoundedIcon}
              >
                กลับหน้ารายการ
              </Button>
            </Box>
            {canCreateTemplate && (
              <Button
                variant="outlined"
                color="#ffffff"
                startIcon={ContentCopyRoundedIcon}
                onClick={openTemplateDialog}
              >
                สร้างแม่แบบจากฟอร์มนี้
              </Button>
            )}
            {canManageRecord &&
              (archived ? (
                <Button
                  variant="solid"
                  color={ACCENT.green}
                  startIcon={RestoreOutlinedIcon}
                  loading={lifecycleAction === "restore"}
                  onClick={() => void handleRestore()}
                >
                  นำกลับมาใช้งาน
                </Button>
              ) : draftVersion ? (
                <>
                  <Box
                    component={Link}
                    href={`/form-management/builder/edit/${form.id}?versionId=${draftVersion.id}${returnQuery}`}
                    sx={{ textDecoration: "none" }}
                  >
                    <Button
                      variant="solid"
                      color="#ffffff"
                      startIcon={EditOutlinedIcon}
                    >
                      แก้ไขฉบับร่าง v{draftVersion.version_no}
                    </Button>
                  </Box>
                  <Button
                    variant="solid"
                    color={ACCENT.green}
                    startIcon={RocketLaunchOutlinedIcon}
                    loading={publishingVersionId === draftVersion.id}
                    onClick={() => void handlePublishVersion(draftVersion.id)}
                  >
                    ตรวจสอบและเผยแพร่
                  </Button>
                </>
              ) : (
                <Button
                  variant="solid"
                  color="#ffffff"
                  startIcon={AddRoundedIcon}
                  onClick={openNewVersionDialog}
                >
                  สร้าง Version ใหม่
                </Button>
              ))}
            {canManageRecord && !archived && (
              <Button
                variant="solid"
                color={ACCENT.red}
                startIcon={ArchiveOutlinedIcon}
                loading={lifecycleAction === "archive"}
                onClick={() => void handleArchive()}
              >
                เก็บถาวร
              </Button>
            )}
          </>
        }
      />

      {returnTo && (
        <Alert severity="info">
          กำลังเตรียมแบบฟอร์มสำหรับงานประเมิน —
          เผยแพร่เสร็จแล้วระบบจะพากลับไปหน้าสร้างงานประเมินให้
        </Alert>
      )}

      {canManageRecord && !archived && draftVersion && (
        <Box ref={setupRef} sx={{ scrollMarginTop: 96 }}>
          <FormSetupPanel
            formId={form.id}
            versionId={draftVersion.id}
            versionNo={draftVersion.version_no}
            returnQuery={returnQuery}
            rubricsPending={
              versionStatus === "loading" || versionStatus === "idle"
            }
            refreshKey={readinessKey}
            rubrics={
              editedRubrics?.versionId === draftVersion.id
                ? editedRubrics.rubrics
                : version?.id === draftVersion.id
                  ? version.rubrics
                  : undefined
            }
            publishing={publishingVersionId === draftVersion.id}
            onPublish={() => void handlePublishVersion(draftVersion.id)}
            onOpenRubric={() => {
              if (version?.id !== draftVersion.id)
                showVersionPreview(draftVersion.id);
              changeTab("rubric");
              requestAnimationFrame(() =>
                tabsRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                }),
              );
            }}
          />
        </Box>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="สถานะการใช้งาน"
            value={<FormPublicationStatus form={form} />}
            icon={
              archived
                ? ArchiveOutlinedIcon
                : draftVersion
                  ? DraftsOutlinedIcon
                  : activeVersion
                    ? CheckCircleRoundedIcon
                    : NotInterestedOutlinedIcon
            }
            color={
              archived
                ? ACCENT.slate
                : draftVersion
                  ? ACCENT.amber
                  : activeVersion
                    ? ACCENT.green
                    : ACCENT.red
            }
            caption={
              archived
                ? "ซ่อนจากรายการปกติ"
                : draftVersion
                  ? activeVersion
                    ? `v${activeVersion.version_no} ยังใช้งานอยู่ · v${draftVersion.version_no} ยังไม่เผยแพร่`
                    : "แก้ไขและตรวจสอบก่อนเผยแพร่"
                  : activeVersion
                    ? form.is_template
                      ? "พร้อมนำไปสร้างแบบฟอร์มใหม่"
                      : "พร้อมนำไปมอบหมาย"
                    : "ต้องเผยแพร่เวอร์ชันก่อนใช้งาน"
            }
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="ประเภท"
            value={form.is_template ? "แม่แบบ" : "แบบฟอร์ม"}
            icon={
              form.is_template ? ViewQuiltOutlinedIcon : DescriptionOutlinedIcon
            }
            color={ACCENT.indigo}
            caption={
              form.is_template
                ? "ใช้เป็นต้นแบบในการสร้าง"
                : "พร้อมเตรียมไปใช้งาน"
            }
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="การมองเห็น"
            value={form.is_private ? "จำกัดสิทธิ์" : "ใช้ร่วมกัน"}
            icon={form.is_private ? LockOutlinedIcon : PublicOutlinedIcon}
            color={form.is_private ? ACCENT.slate : ACCENT.teal}
            caption={
              form.is_private
                ? "เฉพาะผู้เกี่ยวข้อง"
                : "ผู้ใช้ที่มีสิทธิ์เข้าถึงได้"
            }
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            label="เวอร์ชัน"
            value={form.versions.length}
            icon={HistoryRoundedIcon}
            color={ACCENT.blue}
            caption={`ล่าสุด v${form.versions[0]?.version_no ?? 0}`}
          />
        </Grid>
      </Grid>

      <Stack
        ref={tabsRef}
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{
          borderBottom: 1,
          borderColor: "divider",
          justifyContent: "space-between",
          alignItems: { sm: "center" },
          scrollMarginTop: 96,
        }}
      >
        <Tabs
          value={tab}
          onChange={(_, next: DetailTab) => changeTab(next)}
          variant="scrollable"
          allowScrollButtonsMobile
        >
          <Tab value="overview" label="ภาพรวม" />
          <Tab value="rubric" label="Rubric และคะแนน" />
          <Tab value="preview" label="ตัวอย่างแบบฟอร์ม" />
        </Tabs>
        {tab !== "overview" && form.versions.length > 0 && (
          <TextField
            select
            size="small"
            label="Version"
            value={version?.id ?? ""}
            onChange={(event) => showVersionPreview(event.target.value)}
            sx={{ minWidth: 220, mb: { xs: 1, sm: 0 } }}
          >
            {form.versions.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                v{item.version_no} ·{" "}
                {item.published_at ? "เผยแพร่แล้ว" : "ฉบับร่าง"}
              </MenuItem>
            ))}
          </TextField>
        )}
      </Stack>

      {tab === "rubric" &&
        (version && versionStatus !== "loading" ? (
          <Stack spacing={1.5}>
            {version.published_at && (
              <Alert severity="info" icon={<LockOutlinedIcon />}>
                v{version.version_no} เผยแพร่แล้ว ดู Rubric ได้อย่างเดียว
                ถ้าต้องการแก้ให้สร้าง Version ใหม่
              </Alert>
            )}
            <RubricWorkspace
              embedded
              initialFormId={form.id}
              initialVersionId={version.id}
              hostForm={form}
              hostVersion={version}
              onChanged={(rubrics) => {
                setEditedRubrics({ versionId: version.id, rubrics });
                setReadinessKey((value) => value + 1);
              }}
            />
          </Stack>
        ) : (
          <Skeleton variant="rounded" height={320} />
        ))}

      {tab === "overview" && (
        <>
          <Grid container spacing={2.5}>
            <Grid size={{ xs: 12, lg: 8 }}>
              <Card sx={[softCard, { height: "100%", overflow: "hidden" }]}>
                <Box
                  sx={{
                    height: 6,
                    background: `linear-gradient(90deg, ${ACCENT.violet}, ${ACCENT.cyan})`,
                  }}
                />
                <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    ข้อมูลทั่วไป
                  </Typography>
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{ mt: 1, lineHeight: 1.75, whiteSpace: "pre-wrap" }}
                  >
                    {form.description || "ยังไม่มีคำอธิบายสำหรับแบบฟอร์มนี้"}
                  </Typography>
                  <Divider sx={{ my: 2.5 }} />
                  <Grid container spacing={2.5}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <MetaItem
                        icon={CategoryOutlinedIcon}
                        label="หมวดแบบฟอร์ม"
                        value={form.form_categories?.name ?? "ไม่ระบุ"}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <MetaItem
                        icon={FolderCopyOutlinedIcon}
                        label="หน่วยงานเจ้าของ"
                        value={form.departments?.name ?? "ฟอร์มส่วนกลาง"}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <MetaItem
                        icon={CalendarMonthOutlinedIcon}
                        label="วันที่สร้าง"
                        value={formatIsoDateTime(form.created_at)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <MetaItem
                        icon={HistoryRoundedIcon}
                        label="แก้ไขล่าสุด"
                        value={formatIsoDateTime(
                          form.updated_at ?? form.created_at,
                        )}
                      />
                    </Grid>
                  </Grid>
                  <Divider sx={{ my: 2.5 }} />
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center", mb: 1.25 }}
                  >
                    <SellOutlinedIcon sx={{ color: ACCENT.blue }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      แท็ก
                    </Typography>
                  </Stack>
                  <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
                    {form.tags.length ? (
                      form.tags.map((tag) => (
                        <Chip
                          key={tag.id}
                          label={tag.name}
                          color={ACCENT.blue}
                          variant="plain"
                        />
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        ยังไม่ได้กำหนดแท็ก
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 4 }}>
              <Card sx={[softCard, { height: "100%" }]}>
                <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                  <Stack
                    direction="row"
                    sx={{
                      justifyContent: "space-between",
                      alignItems: "center",
                      mb: 1.5,
                    }}
                  >
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>
                      ประวัติเวอร์ชัน
                    </Typography>
                    <Chip
                      label={`${form.versions.length} เวอร์ชัน`}
                      color={ACCENT.blue}
                      variant="plain"
                      size="sm"
                    />
                  </Stack>
                  <Stack spacing={1}>
                    {form.versions.length ? (
                      form.versions.map((item) => (
                        <Box
                          key={item.id}
                          sx={(theme) => ({
                            p: 1.5,
                            border: "1px solid",
                            borderColor:
                              version?.id === item.id
                                ? alpha(theme.palette.primary.main, 0.42)
                                : "divider",
                            borderRadius: 2,
                            bgcolor:
                              version?.id === item.id
                                ? alpha(theme.palette.primary.main, 0.045)
                                : "transparent",
                          })}
                        >
                          <Stack
                            direction="row"
                            spacing={1.25}
                            sx={{ alignItems: "center" }}
                          >
                            <Avatar
                              sx={{
                                width: 38,
                                height: 38,
                                bgcolor: alpha(
                                  item.statuses?.code === INACTIVE_STATUS_CODE
                                    ? ACCENT.red
                                    : item.published_at
                                      ? ACCENT.green
                                      : ACCENT.amber,
                                  0.1,
                                ),
                                color:
                                  item.statuses?.code === INACTIVE_STATUS_CODE
                                    ? ACCENT.red
                                    : item.published_at
                                      ? ACCENT.green
                                      : ACCENT.amber,
                                fontSize: 12,
                                fontWeight: 500,
                              }}
                            >
                              v{item.version_no}
                            </Avatar>
                            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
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
                                sx={{ display: "block" }}
                              >
                                {item.published_at ? "เผยแพร่" : "สร้าง"}{" "}
                                {formatIsoDateTime(
                                  item.published_at ?? item.created_at,
                                )}
                              </Typography>
                            </Box>
                            <VersionStatusChip version={item} />
                          </Stack>
                          {item.description && (
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{ display: "block", mt: 1, lineHeight: 1.55 }}
                            >
                              {item.description}
                            </Typography>
                          )}
                          <Stack
                            direction="row"
                            spacing={0.75}
                            sx={{
                              mt: 1,
                              justifyContent: "flex-end",
                              flexWrap: "wrap",
                            }}
                          >
                            <Button
                              variant={
                                version?.id === item.id ? "soft" : "ghost"
                              }
                              color={ACCENT.violet}
                              size="sm"
                              startIcon={VisibilityOutlinedIcon}
                              onClick={() => openPreview(item.id)}
                              disabled={
                                versionStatus === "loading" &&
                                version?.id !== item.id
                              }
                            >
                              {version?.id === item.id
                                ? "กำลังแสดง"
                                : "ดูตัวอย่าง"}
                            </Button>
                            {canManageRecord && !item.published_at && (
                              <Box
                                component={Link}
                                href={`/form-management/builder/edit/${form.id}?versionId=${item.id}${returnQuery}`}
                                sx={{ textDecoration: "none" }}
                              >
                                <Button
                                  variant="ghost"
                                  color={ACCENT.blue}
                                  size="sm"
                                  startIcon={EditOutlinedIcon}
                                >
                                  แก้ไข
                                </Button>
                              </Box>
                            )}
                            {canManageRecord &&
                              !archived &&
                              item.published_at &&
                              isLiveVersion(item) && (
                                <Button
                                  variant="ghost"
                                  color={ACCENT.red}
                                  size="sm"
                                  startIcon={NotInterestedOutlinedIcon}
                                  loading={
                                    lifecycleAction === `deactivate:${item.id}`
                                  }
                                  onClick={() =>
                                    void handleDeactivateVersion(item.id)
                                  }
                                >
                                  หยุดใช้งาน
                                </Button>
                              )}
                            {canManageRecord &&
                              !archived &&
                              item.published_at &&
                              item.statuses?.code === INACTIVE_STATUS_CODE && (
                                <Button
                                  variant="ghost"
                                  color={ACCENT.green}
                                  size="sm"
                                  startIcon={RestoreOutlinedIcon}
                                  loading={
                                    lifecycleAction === `reactivate:${item.id}`
                                  }
                                  onClick={() =>
                                    void handleReactivateVersion(item.id)
                                  }
                                >
                                  นำกลับมาใช้งาน
                                </Button>
                              )}
                          </Stack>
                        </Box>
                      ))
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        ยังไม่มีเวอร์ชัน
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </>
      )}

      {tab === "preview" && (
        <Box>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            sx={{
              mb: 2,
              justifyContent: "space-between",
              alignItems: { sm: "flex-end" },
            }}
          >
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                ตัวอย่างแบบฟอร์ม
              </Typography>
              <Typography variant="body2" color="text.secondary">
                หน้าตาเดียวกับที่ผู้ประเมินจะเห็น แสดงแบบอ่านอย่างเดียว
              </Typography>
            </Box>
            {selectedVersionSummary && (
              <Chip
                label={`กำลังแสดง v${selectedVersionSummary.version_no}`}
                color={ACCENT.violet}
                variant="smooth"
              />
            )}
          </Stack>
          {versionStatus === "loading" || versionStatus === "idle" ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={190} />
              <Skeleton variant="rounded" height={320} />
            </Stack>
          ) : previewDraft ? (
            <FormRenderer
              draft={previewDraft}
              formData={{}}
              onChange={() => undefined}
              readOnly
            />
          ) : (
            <Alert severity={versionStatus === "failed" ? "error" : "info"}>
              {versionStatus === "failed"
                ? "โหลดตัวอย่างแบบฟอร์มไม่สำเร็จ"
                : "ยังไม่มีเวอร์ชันสำหรับแสดงตัวอย่าง"}
            </Alert>
          )}
        </Box>
      )}

      <Dialog
        open={createDialogOpen}
        onClose={creatingVersion ? undefined : () => setCreateDialogOpen(false)}
        fullWidth
        maxWidth="sm"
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
                borderRadius: 2,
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
                color={ACCENT.violet}
                variant="smooth"
              />
            </Box>

            <TextField
              select
              label="คัดลอกโครงสร้างจาก"
              value={sourceVersionId}
              onChange={(event) => setSourceVersionId(event.target.value)}
              required
              error={Boolean(versionErrors.sourceVersionId)}
              helperText={versionErrors.sourceVersionId}
            >
              {publishedVersions.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  v{item.version_no} · {item.name}
                  {item.id === latestPublishedVersion?.id ? " · ล่าสุด" : ""}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="ชื่อฉบับ"
              value={versionName}
              onChange={(event) => setVersionName(event.target.value)}
              placeholder="เช่น ปรับเกณฑ์คะแนน ภาคเรียน 1/2569"
              slotProps={{ htmlInput: { maxLength: 500 } }}
              required
              error={Boolean(versionErrors.versionName)}
              helperText={versionErrors.versionName}
            />

            <TextField
              label="สรุปการเปลี่ยนแปลง"
              value={changeSummary}
              onChange={(event) => setChangeSummary(event.target.value)}
              placeholder="เช่น ปรับน้ำหนักคะแนนและเพิ่มหัวข้อความคิดเห็น"
              multiline
              minRows={3}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="solid"
            color={ACCENT.red}
            onClick={() => setCreateDialogOpen(false)}
            disabled={creatingVersion}
          >
            ยกเลิก
          </Button>
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={AddRoundedIcon}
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
              required
              error={Boolean(templateErrors.sourceVersionId)}
              helperText={templateErrors.sourceVersionId}
            >
              {form.versions.map((item) => (
                <MenuItem key={item.id} value={item.id}>
                  v{item.version_no} · {item.name}
                  {item.published_at ? " · เผยแพร่แล้ว" : " · ฉบับร่าง"}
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
              slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            <TextField
              label="คำอธิบายแม่แบบ"
              value={templateDescription}
              onChange={(event) => setTemplateDescription(event.target.value)}
              placeholder="อธิบายกรณีใช้งานของแม่แบบนี้"
              multiline
              minRows={3}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="solid"
            color={ACCENT.red}
            onClick={() => setTemplateDialogOpen(false)}
            disabled={cloningTemplate}
          >
            ยกเลิก
          </Button>
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={ContentCopyRoundedIcon}
            loading={cloningTemplate}
            onClick={() => void handleCloneAsTemplate()}
          >
            สร้างแม่แบบฉบับร่าง
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
