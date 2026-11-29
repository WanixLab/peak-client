"use client";

import * as React from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Alert, Stack } from "@mui/material";
import CloseIcon from "@mui/icons-material/CloseRounded";
import DynamicFormOutlinedIcon from "@mui/icons-material/DynamicFormOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { alert } from "@/components/alert/AlertProvider";
import Button from "@/components/common/Button";
import PageHeader from "@/components/common/PageHeader";
import { HeaderActionGroup, HeaderBackAction } from "@/components/common/PageHeaderActions";
import FormActionBar from "@/components/common/FormActionBar";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
import PageSkeleton from "@/components/common/PageSkeleton";
import { usePagePermission } from "@/components/layout/PagePermission";
import BuilderWorkflowGuide from "@/components/form-management/builder/BuilderWorkflowGuide";
import FormBuilderCanvas from "@/components/form-management/builder/FormBuilderCanvas";
import FormPreviewDrawer from "@/components/form-management/builder/FormPreviewDrawer";
import {
  builderDraftStats,
  builderWorkflowSteps,
} from "@/components/form-management/builder/builderDraftStats";
import {
  emptyFormDraft,
  formDraftSchema,
} from "@/components/form-management/builder/formBuilder";
import { zodFieldErrors, type FieldErrors } from "@/components/form-management/formValidation";
import { versionToDraft } from "@/components/form-management/builder/formDraftAdapter";
import { useUnsavedDraftGuard } from "@/hooks/useUnsavedDraftGuard";
import type { FormDraft, FormDto, FormVersionDetailDto } from "@/models";
import { ARCHIVED_STATUS_CODE } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  clearCreatedForm,
  fetchFormBuilderLookups,
  selectFormBuilderLookups,
  selectFormBuilderLookupsStatus,
  selectFormManagementError,
  selectFormSaving,
  updateFormWithSchema,
} from "@/redux/slices/formManagementSlice";
import { getForm, getFormVersion } from "@/services/formManagementService";
import { ACCENT } from "@/theme/accents";
import { useBreadcrumbLabel } from "@/components/layout/breadcrumbLabels";

/**
 * Edit the schema of an existing form's **unpublished** draft version.
 *
 * The version is picked by `?versionId=`, falling back to the form's only
 * draft. A published version is refused rather than edited — its schema is
 * frozen so past responses keep their meaning; the detail page offers "create a
 * new version" for that case. Creating a form from scratch lives in
 * `builder/add`.
 */
export default function EditFormBuilderPage() {
  const router = useRouter();
  const { id: formId } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const requestedVersionId = searchParams.get("versionId");
  const { canManage, isViewOnly } = usePagePermission();
  const dispatch = useAppDispatch();
  const lookups = useAppSelector(selectFormBuilderLookups);
  const lookupsStatus = useAppSelector(selectFormBuilderLookupsStatus);
  const saving = useAppSelector(selectFormSaving);
  const loadError = useAppSelector(selectFormManagementError);

  const [draft, setDraft] = React.useState<FormDraft>(emptyFormDraft);
  useBreadcrumbLabel(formId, draft.name.trim() || undefined);
  const [source, setSource] = React.useState<{
    form: FormDto;
    version: FormVersionDetailDto;
  } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [editLoadError, setEditLoadError] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [previewSession, setPreviewSession] = React.useState(0);
  const [hasPreviewed, setHasPreviewed] = React.useState(false);
  const [draftErrors, setDraftErrors] = React.useState<FieldErrors>({});
  const fieldSequenceRef = React.useRef(0);

  const { navigateAway, markSaved, allowNavigation } = useUnsavedDraftGuard(draft);
  // Keep ?returnTo= (from creating an assignment) so publishing still goes back there.
  const returnTo = searchParams.get("returnTo");
  const backHref = `/form-management/forms/${formId}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`;

  React.useEffect(() => {
    if (lookupsStatus === "idle") void dispatch(fetchFormBuilderLookups());
    return () => {
      dispatch(clearCreatedForm());
    };
  }, [dispatch, lookupsStatus]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const form = await getForm(formId);
        if (form.can_manage !== true) {
          throw new Error("คุณมีสิทธิ์ดูรายการนี้ แต่ไม่มีสิทธิ์แก้ไข");
        }
        if (form.statuses.code === ARCHIVED_STATUS_CODE) {
          throw new Error("รายการนี้ถูกเก็บถาวรแล้ว กรุณานำกลับมาใช้งานก่อนแก้ไข");
        }
        const versionSummary = requestedVersionId
          ? form.versions.find((item) => item.id === requestedVersionId)
          : form.versions.find((item) => !item.published_at);
        if (!versionSummary) throw new Error("ไม่พบฉบับร่างสำหรับแก้ไข");
        if (versionSummary.published_at) {
          throw new Error(
            `v${versionSummary.version_no} เผยแพร่แล้วและไม่สามารถแก้ไข schema เดิมได้`,
          );
        }
        const version = await getFormVersion(versionSummary.id);
        if (version.form_id !== form.id) {
          throw new Error("Version ที่เลือกไม่ได้อยู่ในแบบฟอร์มนี้");
        }
        if (cancelled) return;
        const loadedDraft = versionToDraft(form, version);
        // Start generated codes past the highest `FIELD_n` already in use, so a
        // newly added question can never collide with a loaded one.
        const maxSequence = loadedDraft.sections
          .flatMap((section) => section.fields)
          .reduce((maximum, field) => {
            const sequence = Number(field.field_code.match(/FIELD_(\d+)/)?.[1] ?? 0);
            return Math.max(maximum, sequence);
          }, 0);
        fieldSequenceRef.current = Math.max(
          maxSequence,
          loadedDraft.sections.flatMap((section) => section.fields).length,
        );
        setDraft(loadedDraft);
        markSaved(loadedDraft);
        setSource({ form, version });
      } catch (error) {
        if (!cancelled) {
          setEditLoadError(
            error instanceof Error ? error.message : "โหลดแบบฟอร์มสำหรับแก้ไขไม่สำเร็จ",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // `markSaved` changes identity with the draft; re-running would refetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId, requestedVersionId]);

  const openPreview = () => {
    setPreviewSession((current) => current + 1);
    setHasPreviewed(true);
    setPreviewOpen(true);
  };

  const save = async () => {
    const result = formDraftSchema.safeParse(draft);
    if (!result.success) {
      setDraftErrors(zodFieldErrors(result.error));
      await alert.warning("ข้อมูลยังไม่พร้อมบันทึก", result.error.issues.slice(0, 5).map((issue) => issue.message).join("\n"));
      return;
    }
    setDraftErrors({});
    if (!source) {
      await alert.error("บันทึกไม่ได้", "ยังโหลดข้อมูลฉบับร่างสำหรับแก้ไขไม่สำเร็จ");
      return;
    }
    const confirmed = await alert.confirm(
      "บันทึกการแก้ไข?",
      `ระบบจะอัปเดต “${draft.name.trim()}” พร้อม ${draft.sections.length} ส่วนและ ${draft.sections.flatMap((section) => section.fields).length} คำถาม`,
      { confirmText: "บันทึกการแก้ไข", cancelText: "ตรวจสอบอีกครั้ง", icon: "success" },
    );
    if (!confirmed) return;
    try {
      const result = await dispatch(
        updateFormWithSchema({
          form_id: source.form.id,
          version_id: source.version.id,
          draft,
        }),
      ).unwrap();
      await alert.success(
        "บันทึกการแก้ไขสำเร็จ",
        `บันทึก ${result.section_count} ส่วน ${result.field_count} คำถามเป็นฉบับร่างแล้ว`,
      );
      markSaved();
      allowNavigation();
      router.push(backHref);
    } catch (error) {
      await alert.error("แก้ไขแบบฟอร์มไม่สำเร็จ", String(error));
    }
  };

  if (!canManage || isViewOnly) {
    return (
      <Stack spacing={3}>
        <PageHeader
          testId="builder-header"
          eyebrow="สร้างแบบฟอร์ม"
          title="แก้ไขแบบฟอร์ม"
          description="หน้านี้ใช้สำหรับแก้ไขโครงสร้างแบบฟอร์ม"
          icon={DynamicFormOutlinedIcon}
        />
        <Alert
          severity="warning"
          action={
            <Button
              variant="ghost"
              color={ACCENT.amber}
              data-testid="builder-edit-forbidden-back-button"
              onClick={() => router.replace("/form-management/forms")}
            >
              กลับหน้ารายการ
            </Button>
          }
        >
          บัญชีของคุณมีสิทธิ์ดูข้อมูลเท่านั้น จึงไม่สามารถแก้ไขแบบฟอร์มได้
        </Alert>
      </Stack>
    );
  }

  if (lookupsStatus === "loading" || lookupsStatus === "idle" || loading) {
    return (
      <PageSkeleton variant="form" />
    );
  }

  if (lookupsStatus === "failed" || editLoadError) {
    return (
      <Stack spacing={3}>
        <PageHeader
          testId="builder-header"
          eyebrow="สร้างแบบฟอร์ม"
          title="แก้ไขแบบฟอร์ม"
          description="ออกแบบโครงสร้างคำถามและบันทึกเป็นฉบับร่าง"
          icon={DynamicFormOutlinedIcon}
        />
        <Alert
          severity="error"
          action={
            editLoadError ? (
              <Button
                variant="ghost"
                color={ACCENT.red}
                data-testid="builder-edit-error-back-button"
                onClick={() => router.replace(backHref)}
              >
                กลับหน้ารายละเอียด
              </Button>
            ) : (
              <Button
                variant="ghost"
                color={ACCENT.red}
                data-testid="builder-edit-retry-button"
                onClick={() => dispatch(fetchFormBuilderLookups())}
              >
                ลองใหม่
              </Button>
            )
          }
        >
          {editLoadError ?? loadError ?? "โหลดข้อมูลสำหรับแก้ไขฟอร์มไม่สำเร็จ"}
        </Alert>
      </Stack>
    );
  }

  const stats = builderDraftStats(draft);
  const steps = builderWorkflowSteps(stats, hasPreviewed);

  return (
    <>
      <PageLoadingOverlay
        open={saving}
        title="กำลังบันทึกการแก้ไข"
        description="ระบบกำลังบันทึกส่วน คำถาม ตัวเลือก และการตั้งค่าคะแนน กรุณารอสักครู่"
      />
      <Stack spacing={3}>
        <PageHeader
          testId="builder-header"
          eyebrow="สร้างแบบฟอร์ม"
          title="แก้ไขแบบฟอร์ม"
          description={
            source
              ? `กำลังแก้ไข v${source.version.version_no} ฉบับร่างที่ยังไม่เผยแพร่`
              : "ออกแบบโครงสร้างคำถามและบันทึกเป็นฉบับร่าง"
          }
          icon={DynamicFormOutlinedIcon}
          actions={
            <HeaderActionGroup>
              <HeaderBackAction label="กลับหน้ารายการ" onClick={() => void navigateAway(backHref)} disabled={saving} testId="builder-edit-back-button" />
            </HeaderActionGroup>
          }
        />

        <BuilderWorkflowGuide
          steps={steps}
          activeStep={Math.max(0, steps.findIndex((step) => !step.done))}
        />

        <FormBuilderCanvas
          draft={draft}
          setDraft={setDraft}
          lookups={lookups}
          fieldSequenceRef={fieldSequenceRef}
          errors={draftErrors}
        />

        <FormActionBar message="บันทึกการแก้ไขโครงสร้างคำถามของฉบับร่างนี้ ตรวจสอบด้วยตัวอย่างแบบฟอร์มก่อนบันทึก">
          <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} data-testid="builder-edit-cancel-button" onClick={() => void navigateAway(backHref)} disabled={saving}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.cyan} startIcon={VisibilityOutlinedIcon} data-testid="builder-edit-preview-button" onClick={openPreview} disabled={!stats.fieldCount}>
            ตัวอย่างแบบฟอร์ม
          </Button>
          <Button variant="solid" color={ACCENT.green} startIcon={SaveOutlinedIcon} data-testid="builder-edit-save-button" onClick={save} loading={saving}>
            บันทึกการแก้ไข
          </Button>
        </FormActionBar>
      </Stack>

      <FormPreviewDrawer
        key={previewSession}
        open={previewOpen}
        draft={draft}
        onClose={() => setPreviewOpen(false)}
      />
    </>
  );
}
