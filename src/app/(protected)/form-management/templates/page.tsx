"use client";

import { ToastMessage } from '@/components/common/AppToast';
import * as React from "react";
import type { GridSortModel } from "@mui/x-data-grid";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Box,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DraftsOutlinedIcon from "@mui/icons-material/DraftsOutlined";
import FolderCopyOutlinedIcon from "@mui/icons-material/FolderCopyOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { alert } from "@/components/alert/AlertProvider";
import AppPagination from "@/components/common/AppPagination";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import FilterBar from "@/components/common/FilterBar";
import ViewModeToggle, { type ViewMode } from "@/components/common/ViewModeToggle";
import FormListTable, {
  LIST_PAGE_SIZE,
} from "@/components/form-management/FormListTable";
import KpiCard from "@/components/common/KpiCard";
import PageHeader from "@/components/common/PageHeader";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
import PageSkeleton from "@/components/common/PageSkeleton";
import { usePagePermission } from "@/components/layout/PagePermission";
import { versionToDraft } from "@/components/form-management/builder/formDraftAdapter";
import {
  RECORD_STATE_OPTIONS,
  SORT_QUERY,
  VISIBILITY_OPTIONS,
  sortOptions,
  visibilityQuery,
  type RecordState,
  type SortValue,
  type Visibility,
} from "@/components/form-management/formListQuery";
import {
  activeVersions,
  generateFormCode,
  latestPreviewVersion,
} from "@/components/form-management/formVersions";
import FormRenderer from "@/components/form-management/renderer/FormRenderer";
import TagLabel from "@/components/form-management/TagLabel";
import TagManagementDialog from "@/components/form-management/TagManagementDialog";
import { zodFieldErrors, type FieldErrors } from "@/components/form-management/formValidation";
import type {
  FormDto,
  FormListQuery,
  FormVersionDetailDto,
  TemplateLibrarySummaryDto,
} from "@/models";
import { ARCHIVED_STATUS_CODE, DRAFT_STATUS_CODE } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  fetchFormBuilderLookups,
  selectFormBuilderLookups,
  selectFormBuilderLookupsStatus,
} from "@/redux/slices/formManagementSlice";
import {
  getFormVersion,
  getTemplateSummary,
  instantiateTemplate,
  listTemplates,
} from "@/services/formManagementService";
import { ACCENT } from "@/theme/accents";
import {  } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";
import { CATEGORY_COLORS } from '@/config';
import EmptyState from '@/components/common/EmptyState';
import LoadErrorState from '@/components/common/LoadErrorState';
import { uiPx } from '@/lib/fontScale';


const instantiateTemplateSchema = z.object({
  sourceVersionId: z.string().min(1, "กรุณาเลือก Version ต้นฉบับ"),
  formName: z.string().trim().min(1, "กรุณากรอกชื่อแบบฟอร์มใหม่").max(500, "ชื่อแบบฟอร์มต้องไม่เกิน 500 ตัวอักษร"),
});

const SORT_OPTIONS = sortOptions([
  "updated_desc",
  "created_desc",
  "name_asc",
]);

/** Label/value pair in the card's details grid. */
function CardField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "block" }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        noWrap
        sx={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}
      >
        {children}
      </Typography>
    </Box>
  );
}

function TemplateCard({
  template,
  onPreview,
  onUse,
  canUse,
}: {
  template: FormDto;
  onPreview: () => void;
  onUse: () => void;
  canUse: boolean;
}) {
  const readyVersions = activeVersions(template);
  const latest = latestPreviewVersion(template);
  const ready = readyVersions.length > 0;
  const archived = template.statuses.code === ARCHIVED_STATUS_CODE;
  const stateColor = archived
    ? ACCENT.red
    : ready
      ? ACCENT.green
      : ACCENT.slate;
  const router = useRouter();
  const StateIcon = archived
    ? Inventory2OutlinedIcon
    : ready
      ? CheckCircleRoundedIcon
      : DraftsOutlinedIcon;

  return (
    <Card
      variant="outlined"
      // The whole card opens the template detail; its buttons stop the click.
      data-testid="templates-card"
      onClick={() => router.push(`/form-management/forms/${template.id}`)}
      sx={(theme) => ({
        // Same paper sheet as the form list cards.
        height: "100%",
        cursor: "pointer",
        borderRadius: 1,
        borderColor: "divider",
        borderTop: `4px solid ${ACCENT.indigo}`,
        transition: "border-color .15s ease, box-shadow .15s ease",
        "&:hover": {
          borderColor: alpha(ACCENT.indigo, 0.4),
          boxShadow: `0 14px 32px -18px ${alpha(ACCENT.indigo, 0.45)}`,
        },
        ...theme.applyStyles("dark", { bgcolor: "background.paper" }),
      })}
    >
      <CardContent
        sx={{
          p: 2.25,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          "&:last-child": { pb: 2.25 },
        }}
      >
        {/* Icon and ready/draft status. */}
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Box
            sx={{
              display: "grid",
              placeItems: "center",
              width: uiPx(40),
              height: uiPx(40),
              borderRadius: 1.25,
              bgcolor: alpha(ACCENT.indigo, 0.1),
              color: ACCENT.indigo,
              flexShrink: 0,
            }}
          >
            <ViewQuiltOutlinedIcon sx={{ fontSize: 21 }} />
          </Box>
          <Chip
            label={
              archived
                ? "เก็บถาวรแล้ว"
                : ready
                  ? "พร้อมใช้งาน"
                  : "ยังไม่พร้อมใช้"
            }
            icon={StateIcon}
            color={stateColor}
            variant="plain"
            size="sm"
          />
        </Stack>

        <Typography
          variant="subtitle1"
          sx={{
            mt: 1.75,
            fontWeight: 600,
            lineHeight: 1.4,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {template.name}
        </Typography>
        <Typography
          variant="caption"
          color="text.disabled"
          sx={{ fontFamily: "monospace" }}
        >
          {template.code}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mt: 1,
            lineHeight: 1.55,
            minHeight: "3.1em",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {template.description || "ยังไม่มีคำอธิบาย"}
        </Typography>

        <Box
          sx={{
            mt: 1.75,
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            columnGap: 2,
            rowGap: 1.25,
          }}
        >
          <CardField label="หมวด">
            {template.form_categories?.name ?? "ไม่ระบุหมวด"}
          </CardField>
          <CardField label="การมองเห็น">
            <Box
              component="span"
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
            >
              {template.is_private ? (
                <LockOutlinedIcon sx={{ fontSize: 15 }} />
              ) : (
                <PublicOutlinedIcon sx={{ fontSize: 15 }} />
              )}
              {template.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
            </Box>
          </CardField>
          <CardField label="อัปเดตล่าสุด">
            {formatIsoDateTime(
              latest?.published_at ??
                template.updated_at ??
                template.created_at,
            )}
          </CardField>
          <CardField label="เวอร์ชันพร้อมใช้">
            {ready ? `${readyVersions.length} เวอร์ชัน` : "ยังไม่มี"}
          </CardField>
        </Box>

        <Box sx={{ flexGrow: 1, minHeight: 12 }} />

        {/* Tags. */}
        <Stack
          direction="row"
          spacing={1}
          sx={{
            mt: 1.75,
            pt: 1.5,
            alignItems: "center",
            borderTop: "1px solid",
            borderColor: "divider",
          }}
        >
          <SellOutlinedIcon
            sx={{ fontSize: 16, color: "text.secondary", flexShrink: 0 }}
          />
          <Stack
            direction="row"
            sx={{ flex: 1, minWidth: 0, flexWrap: "wrap", gap: 0.5 }}
          >
            {template.tags.slice(0, 3).map((tag) => (
              <TagLabel key={tag.id} name={tag.name} />
            ))}
            {template.tags.length > 3 && (
              <Chip
                label={`+${template.tags.length - 3}`}
                color={CATEGORY_COLORS.info.MORE}
                variant="plain"
                size="sm"
              />
            )}
            {!template.tags.length && (
              <Typography variant="caption" color="text.disabled">
                ไม่มีแท็ก
              </Typography>
            )}
          </Stack>
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          sx={{ mt: 1.5 }}
          onClick={(event) => event.stopPropagation()}
        >
          <Button
            fullWidth
            variant="soft"
            color={ACCENT.indigo}
            startIcon={VisibilityOutlinedIcon}
            data-testid="templates-card-preview-button"
            onClick={onPreview}
            disabled={!latest}
          >
            ดูตัวอย่าง
          </Button>
          {canUse && (
            <Button
              fullWidth
              variant="solid"
              color={ACCENT.indigo}
              startIcon={ContentCopyRoundedIcon}
              data-testid="templates-card-use-button"
              onClick={onUse}
              disabled={!ready || archived}
            >
              ใช้แม่แบบ
            </Button>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function TemplateSkeleton() {
  return (
    <Card
      variant="outlined"
      sx={{ height: 360, borderRadius: 1, borderTopWidth: 4 }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between" }}>
          <Skeleton variant="rounded" width={40} height={40} />
          <Skeleton variant="rounded" width={96} height={24} />
        </Stack>
        <Skeleton sx={{ mt: 2 }} width="80%" />
        <Skeleton width="40%" />
        <Skeleton sx={{ mt: 1 }} />
        <Skeleton width="70%" />
        <Skeleton sx={{ mt: 2 }} width="55%" />
        <Skeleton width="45%" />
        <Stack direction="row" spacing={1} sx={{ mt: 3 }}>
          <Skeleton variant="rounded" height={36} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" height={36} sx={{ flex: 1 }} />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function TemplateLibraryPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canManage, isViewOnly } = usePagePermission();
  const canManageTemplates = canManage && !isViewOnly;
  const { canManage: canManageForms } = usePagePermission(
    "/form-management/forms",
  );
  const lookups = useAppSelector(selectFormBuilderLookups);
  const lookupsStatus = useAppSelector(selectFormBuilderLookupsStatus);
  const requestSequence = React.useRef(0);
  const [templates, setTemplates] = React.useState<FormDto[]>([]);
  const [total, setTotal] = React.useState(0);
  const [summary, setSummary] =
    React.useState<TemplateLibrarySummaryDto | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [keyword, setKeyword] = React.useState("");
  const [categoryId, setCategoryId] = React.useState("all");
  const [visibility, setVisibility] = React.useState<Visibility>("all");
  const [recordState, setRecordState] = React.useState<RecordState>("current");
  const [sort, setSort] = React.useState<SortValue>("updated_desc");
  const [page, setPage] = React.useState(1);
  const [viewMode, setViewMode] = React.useState<ViewMode>("card");
  const pageSize = LIST_PAGE_SIZE;
  const [previewTarget, setPreviewTarget] = React.useState<FormDto | null>(
    null,
  );
  const [previewVersion, setPreviewVersion] =
    React.useState<FormVersionDetailDto | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [previewError, setPreviewError] = React.useState<string | null>(null);
  const [useTarget, setUseTarget] = React.useState<FormDto | null>(null);
  const [sourceVersionId, setSourceVersionId] = React.useState("");
  const [formName, setFormName] = React.useState("");
  const [formDescription, setFormDescription] = React.useState("");
  const [isPrivate, setIsPrivate] = React.useState(true);
  const [instantiating, setInstantiating] = React.useState(false);
  const [useErrors, setUseErrors] = React.useState<FieldErrors>({});

  React.useEffect(() => {
    const timeout = window.setTimeout(() => {
      setKeyword(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  React.useEffect(() => {
    if (lookupsStatus === "idle") void dispatch(fetchFormBuilderLookups());
  }, [dispatch, lookupsStatus]);

  // หัวคอลัมน์ในแบบรายการ — ถ้ากดเรียงจะใช้แทนตัวเลือก "เรียงตาม"
  const [gridSort, setGridSort] = React.useState<GridSortModel>([]);

  const query = React.useMemo<Omit<FormListQuery, "is_template">>(
    () => ({
      page: page - 1,
      page_size: pageSize,
      keyword: keyword || undefined,
      form_category_id: categoryId === "all" ? undefined : categoryId,
      is_private: visibilityQuery(visibility),
      archived: recordState === "archived",
      ...(gridSort[0]?.sort
        ? { sort_field: gridSort[0].field, sort_dir: gridSort[0].sort }
        : SORT_QUERY[sort]),
    }),
    [categoryId, gridSort, keyword, page, pageSize, recordState, sort, visibility],
  );

  React.useEffect(() => {
    const requestId = ++requestSequence.current;
    void Promise.resolve()
      .then(() => {
        if (requestSequence.current !== requestId) return null;
        setLoading(true);
        setError(null);
        return listTemplates(query);
      })
      .then((result) => {
        if (!result || requestSequence.current !== requestId) return;
        setTemplates(result.items);
        setTotal(result.total_count);
      })
      .catch((loadError: unknown) => {
        if (requestSequence.current !== requestId) return;
        setError(
          loadError instanceof Error ? loadError.message : String(loadError),
        );
      })
      .finally(() => {
        if (requestSequence.current === requestId) setLoading(false);
      });
  }, [query, refreshKey]);

  React.useEffect(() => {
    void getTemplateSummary()
      .then(setSummary)
      .catch(() => setSummary(null));
  }, [refreshKey]);

  const refresh = () => setRefreshKey((current) => current + 1);
  const filtersActive =
    Boolean(keyword) ||
    categoryId !== "all" ||
    visibility !== "all" ||
    recordState !== "current" ||
    sort !== "updated_desc";
  const resetFilters = () => {
    setSearch("");
    setKeyword("");
    setCategoryId("all");
    setVisibility("all");
    setRecordState("current");
    setSort("updated_desc");
    setPage(1);
  };

  const openPreview = async (template: FormDto) => {
    const source = latestPreviewVersion(template);
    setPreviewTarget(template);
    setPreviewVersion(null);
    setPreviewError(null);
    if (!source) {
      setPreviewError("แม่แบบนี้ยังไม่มี Version สำหรับแสดงตัวอย่าง");
      return;
    }
    setPreviewLoading(true);
    try {
      setPreviewVersion(await getFormVersion(source.id));
    } catch (loadError) {
      setPreviewError(
        loadError instanceof Error ? loadError.message : String(loadError),
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const openUseDialog = (template: FormDto) => {
    const source = activeVersions(template)[0];
    if (!source) {
      void alert.warning(
        "ยังใช้แม่แบบนี้ไม่ได้",
        "ต้องมีแม่แบบที่เปิดใช้งานอย่างน้อย 1 Version ก่อนนำไปสร้างแบบฟอร์ม",
      );
      return;
    }
    setUseTarget(template);
    setSourceVersionId(source.id);
    setFormName(template.name);
    setFormDescription(template.description ?? "");
    setIsPrivate(true);
    setUseErrors({});
  };

  const handleInstantiate = async () => {
    if (!useTarget) return;
    const result = instantiateTemplateSchema.safeParse({ sourceVersionId, formName });
    if (!result.success) {
      setUseErrors(zodFieldErrors(result.error));
      return;
    }
    setUseErrors({});
    setInstantiating(true);
    try {
      const created = await instantiateTemplate(useTarget.id, {
        status_code: DRAFT_STATUS_CODE,
        version_status_code: DRAFT_STATUS_CODE,
        source_version_id: sourceVersionId,
        code: generateFormCode(),
        name: formName.trim(),
        description: formDescription.trim() || undefined,
        version_name: "ฉบับร่างครั้งที่ 1",
        is_private: isPrivate,
      });
      setUseTarget(null);
      await alert.success(
        "สร้างแบบฟอร์มจากแม่แบบแล้ว",
        "ระบบคัดลอกโครงสร้างเป็นฉบับร่างใหม่เรียบร้อย",
      );
      router.push(
        `/form-management/builder/edit/${created.form.id}?versionId=${created.version.id}`,
      );
    } catch (createError) {
      await alert.error(
        "ใช้แม่แบบไม่สำเร็จ",
        createError instanceof Error
          ? createError.message
          : String(createError),
      );
    } finally {
      setInstantiating(false);
    }
  };

  const previewDraft = React.useMemo(
    () =>
      previewTarget && previewVersion
        ? versionToDraft(previewTarget, previewVersion)
        : null,
    [previewTarget, previewVersion],
  );
  // โครงหน้าแสดงเฉพาะตอนโหลดครั้งแรก — ถ้าดูจากรายการว่าง หน้าที่ไม่มีข้อมูลจะกลายเป็นโครงทุกครั้งที่โหลดใหม่
  // และถอดกล่องที่เปิดค้างอยู่ (เช่น จัดการแท็ก) ทิ้งไปด้วย
  const [loadedOnce, setLoadedOnce] = React.useState(false);
  if (!loadedOnce && (!loading)) setLoadedOnce(true);
  const firstLoad = loading && templates.length === 0 && !loadedOnce;

  if (firstLoad) return <PageSkeleton filter={{ fields: 4, toggle: true }} variant="cards" kpis={4} />;

  return (
    <>
      <PageLoadingOverlay
        open={instantiating}
        title={
          instantiating ? "กำลังสร้างแบบฟอร์มจากแม่แบบ" : "กำลังโหลดคลังแม่แบบ"
        }
        description={
          instantiating
            ? "ระบบกำลังคัดลอก Section คำถาม ตัวเลือก และการตั้งค่าคะแนน"
            : "กำลังดึงแม่แบบล่าสุดจากระบบ"
        }
      />
      <Stack spacing={3}>
        <PageHeader
          testId="templates-header"
          eyebrow="คลังแม่แบบ"
          title="คลังแม่แบบฟอร์ม"
          description="เลือกแม่แบบที่พร้อมใช้งานเพื่อสร้างแบบฟอร์มฉบับร่างใหม่ โดยต้นฉบับจะไม่ถูกแก้ไข"
          icon={ViewQuiltOutlinedIcon}
          gradientTo={ACCENT.indigo}
          actions={
            canManageTemplates ? (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{ alignItems: "stretch" }}
              >
                <TagManagementDialog color="#ffffff" onChanged={refresh} />
                <Box
                  component={Link}
                  href="/form-management/builder/add?type=template"
                  sx={{
                    textDecoration: "none",
                    alignSelf: { xs: "stretch", sm: "center" },
                  }}
                >
                  <Button
                    variant="solid"
                    color="#ffffff"
                    startIcon={AddRoundedIcon}
                    fullWidth
                    data-testid="templates-add-button"
                  >
                    สร้างแม่แบบใหม่
                  </Button>
                </Box>
              </Stack>
            ) : undefined
          }
        />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="แม่แบบทั้งหมด"
              value={summary?.total ?? <Skeleton width={44} />}
              caption="โครงสร้างที่บันทึกไว้"
              icon={ViewQuiltOutlinedIcon}
              color={ACCENT.indigo}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="พร้อมใช้งาน"
              value={summary?.ready ?? <Skeleton width={44} />}
              caption="มี Version ที่เปิดใช้งาน"
              icon={CheckCircleRoundedIcon}
              color={ACCENT.green}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="กำลังจัดเตรียม"
              value={summary?.draft ?? <Skeleton width={44} />}
              caption="ยังไม่มี Version ที่เปิดใช้งาน"
              icon={DraftsOutlinedIcon}
              color={ACCENT.slate}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="เก็บถาวร"
              value={summary?.archived ?? <Skeleton width={44} />}
              caption="ซ่อนจากคลังปกติ"
              icon={Inventory2OutlinedIcon}
              color={ACCENT.red}
            />
          </Grid>
        </Grid>

        <Box>
          <FilterBar
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "ค้นหาชื่อ รหัส คำอธิบาย หรือแท็ก…",
              minWidth: 320,
            }}
            filters={[
              {
                key: "category",
                label: "หมวด",
                value: categoryId,
                onChange: (value) => {
                  setCategoryId(value);
                  setPage(1);
                },
                options: [
                  { value: "all", label: "ทุกหมวด" },
                  ...lookups.categories.map((category) => ({
                    value: category.id,
                    label: category.name,
                  })),
                ],
                minWidth: 180,
              },
              {
                key: "recordState",
                label: "รายการ",
                value: recordState,
                onChange: (value) => {
                  setRecordState(value as RecordState);
                  setPage(1);
                },
                options: RECORD_STATE_OPTIONS,
                minWidth: 155,
              },
              {
                key: "visibility",
                label: "การมองเห็น",
                value: visibility,
                onChange: (value) => {
                  setVisibility(value as Visibility);
                  setPage(1);
                },
                options: VISIBILITY_OPTIONS,
                minWidth: 170,
              },
              {
                key: "sort",
                label: "เรียงตาม",
                value: sort,
                onChange: (value) => {
                  setSort(value as SortValue);
                  setGridSort([]);
                  setPage(1);
                },
                options: SORT_OPTIONS,
                minWidth: 150,
              },
            ]}
            actions={
              <ViewModeToggle
                testId="templates-view-mode"
                value={viewMode}
                // ข้อมูลหน้าเดียวกันใช้ได้ทั้งสองมุมมอง สลับแล้วไม่ต้องโหลดใหม่
                onChange={setViewMode}
              />
            }
            onReset={resetFilters}
            active={filtersActive}
            testId="templates"
          />
          {loading && !firstLoad && (
            <LinearProgress sx={{ mx: 1, mt: -0.5, borderRadius: 99 }} />
          )}
        </Box>

        {error && (
          <ToastMessage message={error} testId="templates-error" onRetry={refresh} />
        )}

        {!loading && templates.length === 0 && error ? (
          <LoadErrorState panel onRetry={refresh} testId="templates-load-error" />
        ) : !loading && templates.length === 0 ? (
          <EmptyState
            panel
            testId="templates-empty"
            icon={FolderCopyOutlinedIcon}
            color={ACCENT.indigo}
            title={filtersActive
                    ? "ไม่พบแม่แบบที่ตรงกับตัวกรอง"
                    : "ยังไม่มีแม่แบบในระบบ"}
            description={filtersActive
                    ? "ลองเปลี่ยนคำค้น หมวด หรือการมองเห็น แล้วค้นหาอีกครั้ง"
                    : canManageTemplates
                      ? "สร้างแม่แบบจาก Builder แล้วเผยแพร่ Version เพื่อให้ผู้ใช้คนอื่นนำไปสร้างแบบฟอร์มได้"
                      : "ยังไม่มีแม่แบบที่คุณสามารถดูได้"}
            actions={filtersActive ? (
                  <Button
                    variant="soft"
                    color={ACCENT.indigo}
                    data-testid="templates-empty-reset-button"
                    onClick={resetFilters}
                  >
                    ล้างตัวกรอง
                  </Button>
                ) : canManageTemplates ? (
                  <Box
                    component={Link}
                    href="/form-management/builder/add?type=template"
                    sx={{ textDecoration: "none" }}
                  >
                    <Button
                      variant="solid"
                      color={ACCENT.indigo}
                      startIcon={AddRoundedIcon}
                      data-testid="templates-empty-add-button"
                    >
                      สร้างแม่แบบแรก
                    </Button>
                  </Box>
                ) : null}
          />
        ) : viewMode === "list" ? (
          <FormListTable
            rows={templates}
            total={total}
            page={page}
            loading={loading}
            onPageChange={setPage}
            sortModel={gridSort}
            onSortModelChange={(model) => {
              setGridSort(model);
              setPage(1);
            }}
            onRowClick={(row) =>
              router.push(`/form-management/forms/${row.id}`)
            }
            empty={{
              loadError: templates.length ? undefined : error,
              onRetry: refresh,
              noRowsDescription: filtersActive
                    ? "ลองเปลี่ยนคำค้น หมวด หรือการมองเห็น แล้วค้นหาอีกครั้ง"
                    : canManageTemplates
                      ? "สร้างแม่แบบจาก Builder แล้วเผยแพร่ Version เพื่อให้ผู้ใช้คนอื่นนำไปสร้างแบบฟอร์มได้"
                      : "ยังไม่มีแม่แบบที่คุณสามารถดูได้",
              noRowsIcon: FolderCopyOutlinedIcon,
              noRowsActions: filtersActive ? (
                  <Button
                    variant="soft"
                    color={ACCENT.indigo}
                    data-testid="templates-empty-reset-button"
                    onClick={resetFilters}
                  >
                    ล้างตัวกรอง
                  </Button>
                ) : canManageTemplates ? (
                  <Box
                    component={Link}
                    href="/form-management/builder/add?type=template"
                    sx={{ textDecoration: "none" }}
                  >
                    <Button
                      variant="solid"
                      color={ACCENT.indigo}
                      startIcon={AddRoundedIcon}
                      data-testid="templates-empty-add-button"
                    >
                      สร้างแม่แบบแรก
                    </Button>
                  </Box>
                ) : null,
              noRowsTestId: "templates-empty",
            }}
            noRowsLabel={
              filtersActive ? "ไม่พบแม่แบบที่ตรงกับตัวกรอง" : "ยังไม่มีแม่แบบ"
            }
            actionsWidth={110}
            testId="templates-table"
            renderActions={(row) => (
              <Stack direction="row" spacing={0.5}>
                <Tooltip title="ดูตัวอย่าง">
                  <span>
                    <Button
                      variant="quiet"
                      iconOnly
                      color={ACCENT.indigo}
                      startIcon={VisibilityOutlinedIcon}
                      data-testid="templates-row-preview-button"
                      onClick={() => void openPreview(row)}
                      disabled={!latestPreviewVersion(row)}
                    />
                  </span>
                </Tooltip>
                {canManageForms && (
                  <Tooltip title="ใช้แม่แบบ">
                    <span>
                      <Button
                        variant="quiet"
                        iconOnly
                        color={ACCENT.indigo}
                        startIcon={ContentCopyRoundedIcon}
                        data-testid="templates-row-use-button"
                        onClick={() => openUseDialog(row)}
                        disabled={
                          !activeVersions(row).length ||
                          row.statuses.code === ARCHIVED_STATUS_CODE
                        }
                      />
                    </span>
                  </Tooltip>
                )}
              </Stack>
            )}
          />
        ) : loading && templates.length === 0 ? (
          <Grid container spacing={2}>
            {Array.from({ length: 6 }).map((_, index) => (
              <Grid key={index} size={{ xs: 12, sm: 6, wide: 4 }}>
                <TemplateSkeleton />
              </Grid>
            ))}
          </Grid>
        ) : (
          <Grid container spacing={2}>
            {templates.map((template) => (
              <Grid key={template.id} size={{ xs: 12, sm: 6, wide: 4 }}>
                <TemplateCard
                  template={template}
                  onPreview={() => void openPreview(template)}
                  onUse={() => openUseDialog(template)}
                  canUse={canManageForms}
                />
              </Grid>
            ))}
          </Grid>
        )}

        {viewMode === "card" && (
          <AppPagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={(nextPage) => {
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            testId="templates-pagination"
          />
        )}
      </Stack>

      <Dialog
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        fullWidth
        maxWidth="lg"
        data-testid="templates-preview-dialog"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>
          ตัวอย่างแม่แบบ
          {previewTarget && (
            <Typography
              component="span"
              variant="body2"
              color="text.secondary"
              sx={{ display: "block" }}
            >
              {previewTarget.name}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: "action.hover" }}>
          {previewLoading ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={170} />
              <Skeleton variant="rounded" height={260} />
            </Stack>
          ) : previewError ? (
            <LoadErrorState message={previewError} />
          ) : previewDraft ? (
            <FormRenderer
              draft={previewDraft}
              formData={{}}
              onChange={() => undefined}
              readOnly
            />
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="solid"
            color={ACCENT.slate}
            data-testid="templates-preview-close-button"
            onClick={() => setPreviewTarget(null)}
          >
            ปิด
          </Button>
          {canManageForms &&
            previewTarget &&
            activeVersions(previewTarget).length > 0 &&
            previewTarget.statuses.code !== ARCHIVED_STATUS_CODE && (
              <Button
                variant="solid"
                color={ACCENT.green}
                startIcon={ContentCopyRoundedIcon}
                data-testid="templates-preview-use-button"
                onClick={() => {
                  const target = previewTarget;
                  setPreviewTarget(null);
                  openUseDialog(target);
                }}
              >
                ใช้แม่แบบนี้
              </Button>
            )}
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(useTarget)}
        onClose={instantiating ? undefined : () => setUseTarget(null)}
        fullWidth
        maxWidth="sm"
        data-testid="templates-use-dialog"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>
          สร้างแบบฟอร์มจากแม่แบบ
        </DialogTitle>
        <DialogContent dividers>
          {useTarget && (
            <Stack spacing={2.25} sx={{ pt: 0.5 }}>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 1.25,
                  bgcolor: alpha(ACCENT.indigo, 0.07),
                }}
              >
                <Stack
                  direction="row"
                  spacing={1.25}
                  sx={{ alignItems: "center" }}
                >
                  <AutoAwesomeRoundedIcon sx={{ color: ACCENT.indigo }} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {useTarget.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      ระบบจะคัดลอกเป็นฟอร์มใหม่ รหัสฟอร์มและเลข Version
                      กำหนดให้อัตโนมัติ
                    </Typography>
                  </Box>
                </Stack>
              </Box>
              <TextField
                select
                label="Version ต้นฉบับ"
                value={sourceVersionId}
                onChange={(event) => setSourceVersionId(event.target.value)}
                slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'templates-use-version-select' } as React.HTMLAttributes<HTMLDivElement> } }}
                required
                error={Boolean(useErrors.sourceVersionId)}
                helperText={useErrors.sourceVersionId}
              >
                {activeVersions(useTarget).map((version) => (
                  <MenuItem key={version.id} value={version.id}>
                    <Box component="span" sx={{ fontWeight: 600, mr: 1 }}>
                      v{version.version_no}
                    </Box>
                    {version.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="ชื่อแบบฟอร์มใหม่"
                value={formName}
                onChange={(event) => setFormName(event.target.value)}
                placeholder="เช่น แบบประเมินผลการทำงานกลุ่ม ภาคเรียน 1/2569"
                slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'templates-use-name-input' } }}
                required
                error={Boolean(useErrors.formName)}
                helperText={useErrors.formName}
              />
              <TextField
                label="คำอธิบายและวัตถุประสงค์"
                value={formDescription}
                onChange={(event) => setFormDescription(event.target.value)}
                placeholder="อธิบายวัตถุประสงค์ของแบบฟอร์มใหม่"
                slotProps={{ htmlInput: { 'data-testid': 'templates-use-description-input' } }}
                multiline
                minRows={3}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={isPrivate}
                    onChange={(_, checked) => setIsPrivate(checked)}
                    slotProps={{ input: { 'data-testid': 'templates-use-private-switch' } as React.InputHTMLAttributes<HTMLInputElement> }}
                  />
                }
                label={
                  isPrivate
                    ? "จำกัดการเข้าถึงเฉพาะผู้เกี่ยวข้อง"
                    : "ใช้ร่วมกันตามสิทธิ์ของระบบ"
                }
              />
              {lookupsStatus === "failed" && (
                <ToastMessage message="โหลดสถานะสำหรับสร้างแบบฟอร์มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" position="top-center" />
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="solid"
            color={ACCENT.red}
            data-testid="templates-use-cancel-button"
            onClick={() => setUseTarget(null)}
            disabled={instantiating}
          >
            ยกเลิก
          </Button>
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={ContentCopyRoundedIcon}
            loading={instantiating}
            data-testid="templates-use-confirm-button"
            onClick={() => void handleInstantiate()}
          >
            สร้างและแก้ไขต่อ
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
