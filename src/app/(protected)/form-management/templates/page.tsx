"use client";

import * as React from "react";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Skeleton,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DraftsOutlinedIcon from "@mui/icons-material/DraftsOutlined";
import FolderCopyOutlinedIcon from "@mui/icons-material/FolderCopyOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { alert } from "@/components/alert/AlertProvider";
import AppPagination from "@/components/common/AppPagination";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import FilterBar from "@/components/common/FilterBar";
import KpiCard from "@/components/common/KpiCard";
import PageHeader from "@/components/common/PageHeader";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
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
import { softCard } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";

const PAGE_SIZE = 9;

const instantiateTemplateSchema = z.object({
  sourceVersionId: z.string().min(1, "กรุณาเลือก Version ต้นฉบับ"),
  formName: z.string().trim().min(1, "กรุณากรอกชื่อแบบฟอร์มใหม่").max(500, "ชื่อแบบฟอร์มต้องไม่เกิน 500 ตัวอักษร"),
});

const SORT_OPTIONS = sortOptions([
  "updated_desc",
  "created_desc",
  "name_asc",
]);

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
    ? ACCENT.slate
    : ready
      ? ACCENT.green
      : ACCENT.amber;

  return (
    <Card
      sx={(theme) => ({
        ...softCard(theme),
        height: "100%",
        overflow: "hidden",
        transition: "transform .2s ease, box-shadow .2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: `0 20px 46px -24px ${alpha(ACCENT.indigo, 0.52)}`,
        },
      })}
    >
      <Box
        sx={{
          height: 5,
          background: `linear-gradient(90deg, ${ACCENT.indigo}, ${ACCENT.cyan})`,
        }}
      />
      <CardContent
        sx={{
          p: { xs: 2.25, sm: 2.5 },
          height: "calc(100% - 5px)",
          display: "flex",
          flexDirection: "column",
          "&:last-child": { pb: { xs: 2.25, sm: 2.5 } },
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
          <Avatar
            variant="rounded"
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2.25,
              color: ACCENT.indigo,
              bgcolor: alpha(ACCENT.indigo, 0.11),
            }}
          >
            <ViewQuiltOutlinedIcon />
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 600,
                lineHeight: 1.35,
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
          </Box>
          <Box
            component={Link}
            href={`/form-management/forms/${template.id}`}
            sx={{ display: "inline-flex" }}
          >
            <IconButton
              aria-label="ดูรายละเอียดแม่แบบ"
              size="small"
              sx={{ color: ACCENT.indigo }}
            >
              <ArrowForwardRoundedIcon fontSize="small" />
            </IconButton>
          </Box>
        </Stack>

        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mt: 1.75,
            minHeight: 66,
            lineHeight: 1.55,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {template.description || "แม่แบบนี้ยังไม่มีคำอธิบายการใช้งาน"}
        </Typography>

        <Stack direction="row" sx={{ mt: 1.5, flexWrap: "wrap", gap: 0.75 }}>
          <Chip
            label={template.form_categories?.name ?? "ไม่ระบุหมวด"}
            icon={SellOutlinedIcon}
            color={ACCENT.violet}
            variant="plain"
            size="sm"
          />
          <Chip
            label={template.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
            icon={template.is_private ? LockOutlinedIcon : PublicOutlinedIcon}
            color={template.is_private ? ACCENT.slate : ACCENT.teal}
            variant="plain"
            size="sm"
          />
        </Stack>

        {template.tags.length > 0 && (
          <Stack direction="row" sx={{ mt: 1.25, flexWrap: "wrap", gap: 0.6 }}>
            {template.tags.slice(0, 3).map((tag) => (
              <Chip
                key={tag.id}
                label={tag.name}
                color={ACCENT.indigo}
                variant="outlined"
                size="sm"
              />
            ))}
            {template.tags.length > 3 && (
              <Chip
                label={`+${template.tags.length - 3}`}
                color={ACCENT.slate}
                variant="outlined"
                size="sm"
              />
            )}
          </Stack>
        )}

        <Box sx={{ flexGrow: 1, minHeight: 20 }} />
        <Box
          sx={{
            mt: 2,
            p: 1.25,
            borderRadius: 2,
            bgcolor: alpha(stateColor, 0.07),
          }}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
            }}
          >
            <Stack
              direction="row"
              spacing={0.75}
              sx={{ alignItems: "center", minWidth: 0 }}
            >
              {archived ? (
                <Inventory2OutlinedIcon
                  sx={{ color: ACCENT.slate, fontSize: 18 }}
                />
              ) : ready ? (
                <CheckCircleRoundedIcon
                  sx={{ color: ACCENT.green, fontSize: 18 }}
                />
              ) : (
                <DraftsOutlinedIcon
                  sx={{ color: ACCENT.amber, fontSize: 18 }}
                />
              )}
              <Typography
                variant="caption"
                sx={{ fontWeight: 500, color: stateColor }}
              >
                {archived
                  ? "เก็บถาวรแล้ว"
                  : ready
                    ? `พร้อมใช้ · v${readyVersions[0].version_no}`
                    : "ยังไม่พร้อมใช้"}
              </Typography>
            </Stack>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ whiteSpace: "nowrap" }}
            >
              {formatIsoDateTime(
                latest?.published_at ??
                  template.updated_at ??
                  template.created_at,
              )}
            </Typography>
          </Stack>
        </Box>

        <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
          <Button
            fullWidth
            variant="outlined"
            color={ACCENT.indigo}
            startIcon={VisibilityOutlinedIcon}
            onClick={onPreview}
            disabled={!latest}
          >
            ดูตัวอย่าง
          </Button>
          {canUse && (
            <Button
              fullWidth
              variant="solid"
              color={ACCENT.green}
              startIcon={ContentCopyRoundedIcon}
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
    <Card sx={softCard}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1.5}>
            <Skeleton variant="rounded" width={48} height={48} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton width="75%" />
              <Skeleton width="38%" />
            </Box>
          </Stack>
          <Skeleton height={66} />
          <Skeleton variant="rounded" height={46} />
          <Stack direction="row" spacing={1}>
            <Skeleton variant="rounded" height={40} sx={{ flex: 1 }} />
            <Skeleton variant="rounded" height={40} sx={{ flex: 1 }} />
          </Stack>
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

  const query = React.useMemo<Omit<FormListQuery, "is_template">>(
    () => ({
      page: page - 1,
      page_size: PAGE_SIZE,
      keyword: keyword || undefined,
      form_category_id: categoryId === "all" ? undefined : categoryId,
      is_private: visibilityQuery(visibility),
      archived: recordState === "archived",
      ...SORT_QUERY[sort],
    }),
    [categoryId, keyword, page, recordState, sort, visibility],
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
        "ต้องเผยแพร่แม่แบบอย่างน้อย 1 Version ก่อนนำไปสร้างแบบฟอร์ม",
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
    const draftStatus = lookups.statuses.find(
      (status) => status.code === DRAFT_STATUS_CODE,
    );
    if (!draftStatus) {
      await alert.error(
        "สร้างแบบฟอร์มไม่ได้",
        "ไม่พบสถานะ DRAFT ในระบบ กรุณาตรวจสอบ master statuses",
      );
      return;
    }
    setInstantiating(true);
    try {
      const created = await instantiateTemplate(useTarget.id, {
        status_id: draftStatus.id,
        version_status_id: draftStatus.id,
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
  const firstLoad = loading && templates.length === 0;

  return (
    <>
      <PageLoadingOverlay
        open={firstLoad || instantiating}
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
          eyebrow="TEMPLATE LIBRARY"
          title="คลังแม่แบบฟอร์ม"
          description="เลือกแม่แบบที่เผยแพร่แล้วเพื่อสร้างแบบฟอร์มฉบับร่างใหม่ โดยต้นฉบับจะไม่ถูกแก้ไข"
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
                  >
                    สร้างแม่แบบใหม่
                  </Button>
                </Box>
              </Stack>
            ) : undefined
          }
        />

        <Grid container spacing={2}>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KpiCard
              label="แม่แบบทั้งหมด"
              value={summary?.total ?? <Skeleton width={44} />}
              caption="โครงสร้างที่บันทึกไว้"
              icon={ViewQuiltOutlinedIcon}
              color={ACCENT.indigo}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KpiCard
              label="พร้อมใช้งาน"
              value={summary?.ready ?? <Skeleton width={44} />}
              caption="มี Version เผยแพร่แล้ว"
              icon={CheckCircleRoundedIcon}
              color={ACCENT.green}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KpiCard
              label="กำลังจัดเตรียม"
              value={summary?.draft ?? <Skeleton width={44} />}
              caption="ยังไม่มี Version เผยแพร่"
              icon={DraftsOutlinedIcon}
              color={ACCENT.amber}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KpiCard
              label="เก็บถาวร"
              value={summary?.archived ?? <Skeleton width={44} />}
              caption="ซ่อนจากคลังปกติ"
              icon={Inventory2OutlinedIcon}
              color={ACCENT.slate}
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
                  setPage(1);
                },
                options: SORT_OPTIONS,
                minWidth: 150,
              },
            ]}
            onReset={resetFilters}
            active={filtersActive}
            actions={
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ whiteSpace: "nowrap" }}
                >
                  พบ {total.toLocaleString("th-TH")} แม่แบบ
                </Typography>
                <IconButton
                  onClick={refresh}
                  disabled={loading}
                  aria-label="โหลดข้อมูลใหม่"
                  sx={{
                    border: "1px solid",
                    borderColor: "divider",
                    borderRadius: 1.5,
                  }}
                >
                  <RefreshRoundedIcon />
                </IconButton>
              </Stack>
            }
          />
          {loading && !firstLoad && (
            <LinearProgress sx={{ mx: 1, mt: -0.5, borderRadius: 99 }} />
          )}
        </Box>

        {error && (
          <Alert
            severity="error"
            action={
              <Button
                variant="ghost"
                color={ACCENT.red}
                size="sm"
                onClick={refresh}
              >
                ลองใหม่
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {loading && templates.length === 0 ? (
          <Grid container spacing={2}>
            {Array.from({ length: 6 }).map((_, index) => (
              <Grid key={index} size={{ xs: 12, md: 6, xl: 4 }}>
                <TemplateSkeleton />
              </Grid>
            ))}
          </Grid>
        ) : templates.length === 0 ? (
          <Card
            sx={[softCard, { border: "1px dashed", borderColor: "divider" }]}
          >
            <CardContent>
              <Stack
                spacing={1.25}
                sx={{
                  py: { xs: 5, sm: 7 },
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    placeItems: "center",
                    width: 64,
                    height: 64,
                    borderRadius: 3,
                    color: ACCENT.indigo,
                    bgcolor: alpha(ACCENT.indigo, 0.1),
                  }}
                >
                  <FolderCopyOutlinedIcon sx={{ fontSize: 32 }} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {filtersActive
                    ? "ไม่พบแม่แบบที่ตรงกับตัวกรอง"
                    : "ยังไม่มีแม่แบบในระบบ"}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ maxWidth: 460 }}
                >
                  {filtersActive
                    ? "ลองเปลี่ยนคำค้น หมวด หรือการมองเห็น แล้วค้นหาอีกครั้ง"
                    : canManageTemplates
                      ? "สร้างแม่แบบจาก Builder แล้วเผยแพร่ Version เพื่อให้ผู้ใช้คนอื่นนำไปสร้างแบบฟอร์มได้"
                      : "ยังไม่มีแม่แบบที่คุณสามารถดูได้"}
                </Typography>
                {filtersActive ? (
                  <Button
                    variant="soft"
                    color={ACCENT.indigo}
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
                    >
                      สร้างแม่แบบแรก
                    </Button>
                  </Box>
                ) : null}
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={2}>
            {templates.map((template) => (
              <Grid key={template.id} size={{ xs: 12, md: 6, xl: 4 }}>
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

        <AppPagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={(nextPage) => {
            setPage(nextPage);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      </Stack>

      <Dialog
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        fullWidth
        maxWidth="lg"
      >
        <DialogTitle sx={{ fontWeight: 600 }}>
          ตัวอย่างแม่แบบ{previewTarget ? ` · ${previewTarget.name}` : ""}
        </DialogTitle>
        <DialogContent dividers sx={{ bgcolor: "action.hover" }}>
          {previewLoading ? (
            <Stack spacing={2}>
              <Skeleton variant="rounded" height={170} />
              <Skeleton variant="rounded" height={260} />
            </Stack>
          ) : previewError ? (
            <Alert severity="error">{previewError}</Alert>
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
            variant="ghost"
            color={ACCENT.red}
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
                  borderRadius: 2,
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
                required
                error={Boolean(useErrors.sourceVersionId)}
                helperText={useErrors.sourceVersionId}
              >
                {activeVersions(useTarget).map((version) => (
                  <MenuItem key={version.id} value={version.id}>
                    v{version.version_no} · {version.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="ชื่อแบบฟอร์มใหม่"
                value={formName}
                onChange={(event) => setFormName(event.target.value)}
                placeholder="เช่น แบบประเมินผลการทำงานกลุ่ม ภาคเรียน 1/2569"
                slotProps={{ htmlInput: { maxLength: 500 } }}
                required
                error={Boolean(useErrors.formName)}
                helperText={useErrors.formName}
              />
              <TextField
                label="คำอธิบายและวัตถุประสงค์"
                value={formDescription}
                onChange={(event) => setFormDescription(event.target.value)}
                placeholder="อธิบายวัตถุประสงค์ของแบบฟอร์มใหม่"
                multiline
                minRows={3}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={isPrivate}
                    onChange={(_, checked) => setIsPrivate(checked)}
                  />
                }
                label={
                  isPrivate
                    ? "จำกัดการเข้าถึงเฉพาะผู้เกี่ยวข้อง"
                    : "ใช้ร่วมกันตามสิทธิ์ของระบบ"
                }
              />
              {lookupsStatus === "failed" && (
                <Alert severity="error">
                  โหลดสถานะสำหรับสร้างแบบฟอร์มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง
                </Alert>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button
            variant="solid"
            color={ACCENT.red}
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
            onClick={() => void handleInstantiate()}
          >
            สร้างและแก้ไขต่อ
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
