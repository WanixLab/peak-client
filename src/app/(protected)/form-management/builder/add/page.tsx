"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Stack } from "@mui/material";
import CloseIcon from "@mui/icons-material/CloseRounded";
import DynamicFormOutlinedIcon from "@mui/icons-material/DynamicFormOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { alert } from "@/components/alert/AlertProvider";
import Button from "@/components/common/Button";
import PageHeader from "@/components/common/PageHeader";
import { HeaderAction, HeaderActionGroup, HeaderBackAction } from "@/components/common/PageHeaderActions";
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
import type { FormDraft } from "@/models";
import { DRAFT_STATUS_CODE } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  clearCreatedForm,
  createFormWithSchema,
  fetchFormBuilderLookups,
  selectFormBuilderLookups,
  selectFormBuilderLookupsStatus,
  selectFormManagementError,
  selectFormSaving,
} from "@/redux/slices/formManagementSlice";
import { useUnsavedDraftGuard } from "@/hooks/useUnsavedDraftGuard";
import { ACCENT } from "@/theme/accents";
import LoadErrorState from '@/components/common/LoadErrorState';

/**
 * Create a new form (or, with `?type=template`, a new template).
 *
 * Everything is born blank here — there is nothing to load beyond the builder
 * lookups — and saving always produces a DRAFT form plus its first DRAFT
 * version. Editing an existing draft lives in `builder/edit/[id]`.
 */
export default function AddFormBuilderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { canManage, isViewOnly } = usePagePermission();
  const createAsTemplate = searchParams.get("type") === "template";
  const dispatch = useAppDispatch();
  const lookups = useAppSelector(selectFormBuilderLookups);
  const lookupsStatus = useAppSelector(selectFormBuilderLookupsStatus);
  const saving = useAppSelector(selectFormSaving);
  const loadError = useAppSelector(selectFormManagementError);

  const [draft, setDraft] = React.useState<FormDraft>(() => ({
    ...emptyFormDraft(),
    is_template: createAsTemplate,
    version_name: createAsTemplate ? "แม่แบบ v1" : "ฉบับร่างครั้งที่ 1",
  }));
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [previewSession, setPreviewSession] = React.useState(0);
  const [hasPreviewed, setHasPreviewed] = React.useState(false);
  const [draftErrors, setDraftErrors] = React.useState<FieldErrors>({});
  const fieldSequenceRef = React.useRef(0);
  const noun = draft.is_template ? "แม่แบบ" : "แบบฟอร์ม";

  const { navigateAway, markSaved, allowNavigation } = useUnsavedDraftGuard(draft);

  React.useEffect(() => {
    if (lookupsStatus === "idle") void dispatch(fetchFormBuilderLookups());
    return () => {
      dispatch(clearCreatedForm());
    };
  }, [dispatch, lookupsStatus]);

  const openPreview = () => {
    setPreviewSession((current) => current + 1);
    setHasPreviewed(true);
    setPreviewOpen(true);
  };

  const leave = () =>
    void navigateAway(draft.is_template ? "/form-management/templates" : "/form-management/forms");

  const save = async () => {
    const result = formDraftSchema.safeParse(draft);
    if (!result.success) {
      setDraftErrors(zodFieldErrors(result.error));
      await alert.warning("ข้อมูลยังไม่พร้อมบันทึก", result.error.issues.slice(0, 5).map((issue) => issue.message).join("\n"));
      return;
    }
    setDraftErrors({});
    const confirmed = await alert.confirm(
      `สร้าง${noun}นี้?`,
      `ระบบจะสร้าง “${draft.name.trim()}” พร้อม ${draft.sections.length} ส่วนและ ${draft.sections.flatMap((section) => section.fields).length} คำถาม`,
      { confirmText: `สร้าง${noun}`, cancelText: "ตรวจสอบอีกครั้ง", icon: "success" },
    );
    if (!confirmed) return;
    try {
      const result = await dispatch(
        createFormWithSchema({
          form_status_code: DRAFT_STATUS_CODE,
          version_status_code: DRAFT_STATUS_CODE,
          draft,
        }),
      ).unwrap();
      await alert.success(
        `สร้าง${noun}สำเร็จ`,
        `บันทึก ${result.section_count} ส่วน ${result.field_count} คำถามเป็นฉบับร่างแล้ว`,
      );
      markSaved();
      allowNavigation();
      // Next step is the rubric and publishing, which live on the detail page.
      const returnTo = searchParams.get("returnTo");
      router.push(
        `/form-management/forms/${result.form.id}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`,
      );
    } catch (error) {
      await alert.error("สร้างแบบฟอร์มไม่สำเร็จ", String(error));
    }
  };

  if (!canManage || isViewOnly) {
    return (
      <Stack spacing={3}>
        <PageHeader
          testId="builder-header"
          eyebrow="สร้างแบบฟอร์ม"
          title="สร้างแบบฟอร์ม"
          description="หน้านี้ใช้สำหรับสร้างโครงสร้างแบบฟอร์ม"
          icon={DynamicFormOutlinedIcon}
        />
        <Alert
          severity="warning"
          action={
            <Button
              variant="ghost"
              color={ACCENT.amber}
              data-testid="builder-add-forbidden-back-button"
              onClick={() => router.replace("/form-management/forms")}
            >
              กลับหน้ารายการ
            </Button>
          }
        >
          บัญชีของคุณมีสิทธิ์ดูข้อมูลเท่านั้น จึงไม่สามารถสร้างแบบฟอร์มได้
        </Alert>
      </Stack>
    );
  }

  if (lookupsStatus === "loading" || lookupsStatus === "idle") {
    return (
      <PageSkeleton variant="form" />
    );
  }

  if (lookupsStatus === "failed") {
    return (
      <Stack spacing={3}>
        <PageHeader
          testId="builder-header"
          eyebrow="สร้างแบบฟอร์ม"
          title={`สร้าง${noun}`}
          description="ออกแบบโครงสร้างคำถามและบันทึกเป็นฉบับร่าง"
          icon={DynamicFormOutlinedIcon}
        />
        <LoadErrorState message={loadError ?? "โหลดข้อมูลสำหรับสร้างฟอร์มไม่สำเร็จ"} onRetry={() => dispatch(fetchFormBuilderLookups())} />
      </Stack>
    );
  }

  const stats = builderDraftStats(draft);
  const steps = builderWorkflowSteps(stats, hasPreviewed);

  return (
    <>
      <PageLoadingOverlay
        open={saving}
        title={`กำลังสร้าง${noun}`}
        description="ระบบกำลังบันทึกส่วน คำถาม ตัวเลือก และการตั้งค่าคะแนน กรุณารอสักครู่"
      />
      <Stack spacing={3}>
        <PageHeader
          testId="builder-header"
          eyebrow="สร้างแบบฟอร์ม"
          title={`สร้าง${noun}`}
          description={
            draft.is_template
              ? "ออกแบบโครงสร้างมาตรฐานสำหรับนำไปสร้างแบบฟอร์มใหม่ โดยไม่กระทบแม่แบบต้นฉบับ"
              : "สร้างฉบับร่าง ลากเพื่อจัดลำดับคำถาม และทดลองกรอกก่อนบันทึก"
          }
          icon={DynamicFormOutlinedIcon}
          actions={
            <HeaderActionGroup>
              <HeaderAction intent="preview" icon={VisibilityOutlinedIcon} onClick={openPreview} disabled={saving || !stats.fieldCount} testId="builder-add-header-preview-button">
                ตัวอย่างแบบฟอร์ม
              </HeaderAction>
              <HeaderBackAction label="กลับหน้ารายการ" onClick={leave} disabled={saving} testId="builder-add-back-button" />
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

        <FormActionBar message={`“${draft.is_template ? "บันทึกแม่แบบฉบับร่าง" : "บันทึกฉบับร่าง"}” เก็บไว้ก่อน แล้วไปตั้งค่าเกณฑ์คะแนนและเผยแพร่ในหน้ารายละเอียด`}>
          <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} data-testid="builder-add-cancel-button" onClick={leave} disabled={saving}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.cyan} startIcon={VisibilityOutlinedIcon} data-testid="builder-add-preview-button" onClick={openPreview} disabled={!stats.fieldCount}>
            ตัวอย่างแบบฟอร์ม
          </Button>
          <Button variant="solid" color={ACCENT.green} startIcon={SaveOutlinedIcon} data-testid="builder-add-save-button" onClick={save} loading={saving}>
            {draft.is_template ? "บันทึกแม่แบบฉบับร่าง" : "บันทึกฉบับร่าง"}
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
