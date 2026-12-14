"use client";

import { ToastMessage } from '@/components/common/AppToast';
import * as React from "react";
import type { GridSortModel } from "@mui/x-data-grid";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardActionArea,
  CardContent,
  Dialog,
  DialogContent,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import DraftsOutlinedIcon from "@mui/icons-material/DraftsOutlined";
import FolderCopyOutlinedIcon from "@mui/icons-material/FolderCopyOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import type { SvgIconComponent } from "@mui/icons-material";
import AppPagination from "@/components/common/AppPagination";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import FilterBar from "@/components/common/FilterBar";
import ViewModeToggle, { type ViewMode } from "@/components/common/ViewModeToggle";
import FormListTable, {
  LIST_PAGE_SIZE,
} from "@/components/form-management/FormListTable";
import KpiCard from "@/components/common/KpiCard";
import PageSkeleton from "@/components/common/PageSkeleton";
import PageHeader from "@/components/common/PageHeader";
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
import FormRenderer from "@/components/form-management/renderer/FormRenderer";
import TagLabel from "@/components/form-management/TagLabel";
import TagManagementDialog from "@/components/form-management/TagManagementDialog";
import CreateFormChooser from "@/components/form-management/CreateFormChooser";
import type { FormDto, FormListQuery } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  fetchFormBuilderLookups,
  fetchForms,
  fetchFormsSummary,
  selectFormBuilderLookups,
  selectFormDetailStatus,
  selectFormVersionDetailStatus,
  selectForms,
  selectFormsError,
  selectFormsStatus,
  selectFormsSummary,
  selectFormsSummaryStatus,
  selectFormsTotal,
  selectSelectedForm,
  selectSelectedFormVersion,
} from "@/redux/slices/formManagementSlice";
import FormPublicationStatus, {
  VersionStatusChip,
  VersionLine,
} from "@/components/form-management/FormPublicationStatus";
import { ACCENT } from "@/theme/accents";
import {  } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";
import { CATEGORY_COLORS } from '@/config';
import EmptyState from '@/components/common/EmptyState';
import LoadErrorState from '@/components/common/LoadErrorState';
import { uiPx } from '@/lib/fontScale';

// Three cards per row on wide screens, so a page fills two rows.

const SORT_OPTIONS = sortOptions();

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

function FormCard({ form }: { form: FormDto }) {
  const accent = form.is_template ? ACCENT.indigo : ACCENT.violet;

  return (
    <Card
      variant="outlined"
      data-testid="forms-card"
      sx={(theme) => ({
        // Drawn like a sheet of paper: small corners and a coloured header strip.
        height: "100%",
        borderRadius: 1,
        borderColor: "divider",
        borderTop: `4px solid ${accent}`,
        transition: "border-color .15s ease, box-shadow .15s ease",
        "&:hover": {
          borderColor: alpha(accent, 0.4),
          boxShadow: `0 14px 32px -18px ${alpha(accent, 0.45)}`,
          "& .form-card-arrow": { color: accent, transform: "translateX(2px)" },
        },
        ...theme.applyStyles("dark", { bgcolor: "background.paper" }),
      })}
    >
      <CardActionArea
        component={Link}
        href={`/form-management/forms/${form.id}`}
        data-testid="forms-card-open-link"
        sx={{ height: "100%", alignItems: "stretch" }}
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
          {/* Icon and live/draft status. */}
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
                bgcolor: alpha(accent, 0.1),
                color: accent,
                flexShrink: 0,
              }}
            >
              {form.is_template ? (
                <ViewQuiltOutlinedIcon sx={{ fontSize: 21 }} />
              ) : (
                <DescriptionOutlinedIcon sx={{ fontSize: 21 }} />
              )}
            </Box>
            <FormPublicationStatus form={form} />
          </Stack>

          {/* Name, code, description. */}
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
            {form.name}
          </Typography>
          <Typography
            variant="caption"
            color="text.disabled"
            sx={{ fontFamily: "monospace" }}
          >
            {form.code}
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
            {form.description || "ยังไม่มีคำอธิบาย"}
          </Typography>

          {/* Details as label/value pairs, two per row. */}
          <Box
            sx={{
              mt: 1.75,
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              columnGap: 2,
              rowGap: 1.25,
            }}
          >
            <CardField label="หน่วยงาน">
              {form.departments?.name ?? "ทุกหน่วยงาน"}
            </CardField>
            <CardField label="หมวด">
              {form.form_categories?.name ?? "ไม่ระบุ"}
            </CardField>
            <CardField label="การมองเห็น">
              <Box
                component="span"
                sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
              >
                {form.is_private ? (
                  <LockOutlinedIcon sx={{ fontSize: 15 }} />
                ) : (
                  <PublicOutlinedIcon sx={{ fontSize: 15 }} />
                )}
                {form.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
              </Box>
            </CardField>
            <CardField label="เวอร์ชัน">
              <VersionLine form={form} />
            </CardField>
            <CardField label="สร้างเมื่อ">
              {formatIsoDateTime(form.created_at)}
            </CardField>
            <CardField label="แก้ไขล่าสุด">
              {formatIsoDateTime(form.updated_at ?? form.created_at)}
            </CardField>
          </Box>

          <Box sx={{ flexGrow: 1, minHeight: 12 }} />

          {/* Tags (always shown), with a hover arrow. */}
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
              {form.is_template && (
                <Chip
                  label="แม่แบบ"
                  icon={AutoAwesomeRoundedIcon}
                  color={CATEGORY_COLORS.info.TEMPLATE}
                  variant="plain"
                  size="sm"
                />
              )}
              {form.tags.slice(0, 3).map((tag) => (
                <TagLabel key={tag.id} name={tag.name} />
              ))}
              {form.tags.length > 3 && (
                <Chip
                  label={`+${form.tags.length - 3}`}
                  color={CATEGORY_COLORS.info.MORE}
                  variant="plain"
                  size="sm"
                />
              )}
              {!form.tags.length && !form.is_template && (
                <Typography variant="caption" color="text.disabled">
                  ไม่มีแท็ก
                </Typography>
              )}
            </Stack>
            <ChevronRightRoundedIcon className="form-card-arrow" aria-hidden sx={{ fontSize: 22, color: "text.disabled", flexShrink: 0, transition: "color .15s ease, transform .15s ease" }} />
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

function CardSkeleton() {
  return (
    <Card
      variant="outlined"
      sx={{ height: 300, borderRadius: 1, borderTopWidth: 4 }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack direction="row" sx={{ justifyContent: "space-between" }}>
          <Skeleton variant="rounded" width={40} height={40} />
          <Skeleton variant="rounded" width={84} height={24} />
        </Stack>
        <Skeleton sx={{ mt: 2 }} width="80%" />
        <Skeleton width="40%" />
        <Skeleton sx={{ mt: 1 }} />
        <Skeleton width="70%" />
        <Skeleton sx={{ mt: 2 }} width="55%" />
        <Skeleton width="45%" />
        <Skeleton sx={{ mt: 3 }} />
      </CardContent>
    </Card>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: SvgIconComponent;
  label: string;
  value: string;
}) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
      <Box
        sx={{
          display: "grid",
          placeItems: "center",
          width: uiPx(34),
          height: uiPx(34),
          borderRadius: 1.5,
          bgcolor: "action.hover",
          color: "text.secondary",
          flexShrink: 0,
        }}
      >
        <Icon sx={{ fontSize: 18 }} />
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

function FormDetailsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const form = useAppSelector(selectSelectedForm);
  const status = useAppSelector(selectFormDetailStatus);
  const version = useAppSelector(selectSelectedFormVersion);
  const versionStatus = useAppSelector(selectFormVersionDetailStatus);
  const [tab, setTab] = React.useState(0);
  const loading = status === "loading";
  const previewDraft = React.useMemo(
    () => (form && version ? versionToDraft(form, version) : null),
    [form, version],
  );

  const handleClose = () => {
    setTab(0);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="lg"
      scroll="paper"
      slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: "hidden" } } }}
    >
      <Box
        sx={(theme) => ({
          position: "relative",
          px: { xs: 2.5, sm: 3.5 },
          py: 3,
          background: alpha(theme.palette.primary.main, 0.1),
          borderBottom: "1px solid",
          borderColor: "divider",
        })}
      >
        <IconButton
          onClick={handleClose}
          aria-label="ปิด"
          sx={{ position: "absolute", top: 14, right: 14 }}
        >
          <CloseRoundedIcon />
        </IconButton>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center", pr: 5 }}
        >
          <Avatar
            variant="rounded"
            sx={{
              bgcolor: alpha(ACCENT.violet, 0.12),
              color: ACCENT.violet,
              borderRadius: 1.5,
            }}
          >
            {form?.is_template ? (
              <ViewQuiltOutlinedIcon />
            ) : (
              <DescriptionOutlinedIcon />
            )}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            {loading ? (
              <Skeleton width={260} height={30} />
            ) : (
              <Typography variant="h6" sx={{ fontWeight: 600 }}>
                {form?.name ?? "รายละเอียดแบบฟอร์ม"}
              </Typography>
            )}
            <Typography variant="body2" color="text.secondary">
              {form?.code ?? "กำลังโหลดข้อมูลจากระบบ"}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Tabs
        value={tab}
        onChange={(_, nextTab: number) => setTab(nextTab)}
        sx={{
          px: { xs: 1.5, sm: 3 },
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Tab label="รายละเอียดทั่วไป" />
        <Tab
          label="ตัวอย่างแบบฟอร์ม"
          icon={<VisibilityOutlinedIcon />}
          iconPosition="start"
        />
      </Tabs>

      <DialogContent sx={{ p: { xs: 2.5, sm: 3.5 } }}>
        {loading ? (
          <Stack spacing={1.5}>
            <Skeleton height={26} />
            <Skeleton />
            <Skeleton width="78%" />
            <Skeleton variant="rounded" height={150} sx={{ mt: 1 }} />
          </Stack>
        ) : form && tab === 0 ? (
          <Stack spacing={3}>
            <Box>
              <Stack
                direction="row"
                sx={{ mb: 1.25, flexWrap: "wrap", gap: 0.75 }}
              >
                <FormPublicationStatus form={form} explain />
                {form.is_template && (
                  <Chip
                    label="แม่แบบ"
                    color={CATEGORY_COLORS.info.TEMPLATE}
                    variant="smooth"
                    size="sm"
                  />
                )}
                <Chip
                  label={form.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
                  color={form.is_private ? CATEGORY_COLORS.visibility.PRIVATE : CATEGORY_COLORS.visibility.SHARED}
                  variant="plain"
                  size="sm"
                />
              </Stack>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ lineHeight: 1.7 }}
              >
                {form.description || "ยังไม่มีคำอธิบายสำหรับแบบฟอร์มนี้"}
              </Typography>
            </Box>

            <Grid container spacing={2.25}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  icon={CategoryOutlinedIcon}
                  label="หมวดแบบฟอร์ม"
                  value={form.form_categories?.name ?? "ไม่ระบุ"}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  icon={FolderCopyOutlinedIcon}
                  label="หน่วยงาน"
                  value={form.departments?.name ?? "ทุกหน่วยงาน"}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  icon={HistoryRoundedIcon}
                  label="แก้ไขล่าสุด"
                  value={formatIsoDateTime(form.updated_at ?? form.created_at)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  icon={SellOutlinedIcon}
                  label="จำนวนแท็ก"
                  value={`${form.tags.length.toLocaleString("th-TH")} แท็ก`}
                />
              </Grid>
            </Grid>

            {form.tags.length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  แท็ก
                </Typography>
                <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.75 }}>
                  {form.tags.map((tag) => (
                    <Chip
                      key={tag.id}
                      label={tag.name}
                      color={CATEGORY_COLORS.info.TAG}
                      variant="plain"
                      size="sm"
                    />
                  ))}
                </Stack>
              </Box>
            )}

            <Box>
              <Stack
                direction="row"
                sx={{
                  mb: 1.25,
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  ประวัติเวอร์ชัน
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {form.versions.length} เวอร์ชัน
                </Typography>
              </Stack>
              <Stack
                divider={<Divider flexItem />}
                sx={{
                  border: "1px solid",
                  borderColor: "divider",
                  borderRadius: 1.25,
                  px: 2,
                }}
              >
                {form.versions.length === 0 ? (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ py: 2.5 }}
                  >
                    ยังไม่มีเวอร์ชัน
                  </Typography>
                ) : (
                  form.versions.map((version) => (
                    <Stack
                      key={version.id}
                      direction="row"
                      spacing={1.5}
                      sx={{ py: 1.75, alignItems: "center" }}
                    >
                      <Box
                        sx={{
                          display: "grid",
                          placeItems: "center",
                          width: uiPx(36),
                          height: uiPx(36),
                          borderRadius: "50%",
                          bgcolor: "action.hover",
                          fontWeight: 500,
                          fontSize: 12,
                        }}
                      >
                        v{version.version_no}
                      </Box>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {version.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          สร้างเมื่อ {formatIsoDateTime(version.created_at)}
                        </Typography>
                      </Box>
                      <VersionStatusChip version={version} />
                    </Stack>
                  ))
                )}
              </Stack>
            </Box>
          </Stack>
        ) : form && tab === 1 ? (
          versionStatus === "loading" ? (
            <Stack spacing={1.5}>
              <Skeleton variant="rounded" height={190} />
              <Skeleton variant="rounded" height={280} />
            </Stack>
          ) : previewDraft ? (
            <FormRenderer
              draft={previewDraft}
              formData={{}}
              onChange={() => undefined}
              readOnly
              beforeForm={
                <Alert severity="info">
                  ตัวอย่างนี้เป็นโหมดอ่านอย่างเดียว
                  แสดงหน้าตาเดียวกับที่ผู้ประเมินจะเห็นและไม่สามารถกรอกคำตอบได้
                </Alert>
              }
            />
          ) : (
            <Alert severity={versionStatus === "failed" ? "error" : "info"}>
              {versionStatus === "failed"
                ? "ไม่สามารถโหลดตัวอย่างแบบฟอร์มได้"
                : "แบบฟอร์มนี้ยังไม่มีเวอร์ชันสำหรับแสดงตัวอย่าง"}
            </Alert>
          )
        ) : (
          <LoadErrorState message="ไม่สามารถโหลดรายละเอียดแบบฟอร์มได้" />
        )}
      </DialogContent>
    </Dialog>
  );
}

void FormDetailsDialog;

export default function FormListPage() {
  const dispatch = useAppDispatch();
  const { canManage, isViewOnly } = usePagePermission();
  const canManagePage = canManage && !isViewOnly;
  const forms = useAppSelector(selectForms);
  const total = useAppSelector(selectFormsTotal);
  const status = useAppSelector(selectFormsStatus);
  const error = useAppSelector(selectFormsError);
  const summary = useAppSelector(selectFormsSummary);
  const summaryStatus = useAppSelector(selectFormsSummaryStatus);
  const lookups = useAppSelector(selectFormBuilderLookups);
  const router = useRouter();

  const [search, setSearch] = React.useState("");
  const [keyword, setKeyword] = React.useState("");
  const [recordState, setRecordState] = React.useState<RecordState>("current");
  const [visibility, setVisibility] = React.useState<Visibility>("all");
  const [categoryId, setCategoryId] = React.useState("all");
  const [sort, setSort] = React.useState<SortValue>("updated_desc");
  // หัวคอลัมน์ในแบบรายการ — ถ้ากดเรียงจะใช้แทนตัวเลือก "เรียงตาม"
  const [gridSort, setGridSort] = React.useState<GridSortModel>([]);
  const [page, setPage] = React.useState(1);
  const [viewMode, setViewMode] = React.useState<ViewMode>("card");
  const [pageSize, setPageSize] = React.useState(LIST_PAGE_SIZE);

  React.useEffect(() => {
    const timeout = window.setTimeout(() => {
      setKeyword(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const query = React.useMemo<FormListQuery>(() => {
    return {
      page: page - 1,
      page_size: pageSize,
      keyword: keyword || undefined,
      ...(gridSort[0]?.sort
        ? { sort_field: gridSort[0].field, sort_dir: gridSort[0].sort }
        : SORT_QUERY[sort]),
      form_category_id: categoryId === "all" ? undefined : categoryId,
      is_template: false,
      is_private: visibilityQuery(visibility),
      archived: recordState === "archived",
    };
  }, [categoryId, gridSort, keyword, page, pageSize, recordState, sort, visibility]);

  React.useEffect(() => {
    void dispatch(fetchForms(query));
  }, [dispatch, query]);

  React.useEffect(() => {
    void dispatch(fetchFormsSummary());
    void dispatch(fetchFormBuilderLookups());
  }, [dispatch]);

  const refresh = React.useCallback(() => {
    void dispatch(fetchForms(query));
    void dispatch(fetchFormsSummary());
  }, [dispatch, query]);

  const resetFilters = () => {
    setSearch("");
    setKeyword("");
    setRecordState("current");
    setVisibility("all");
    setCategoryId("all");
    setSort("updated_desc");
    setPage(1);
  };

  const loading = status === "loading";
  // โครงหน้าแสดงเฉพาะตอนโหลดครั้งแรก — ถ้าดูจากรายการว่าง หน้าที่ไม่มีข้อมูลจะกลายเป็นโครงทุกครั้งที่โหลดใหม่
  // และถอดกล่องที่เปิดค้างอยู่ (เช่น จัดการแท็ก) ทิ้งไปด้วย
  const [loadedOnce, setLoadedOnce] = React.useState(false);
  if (!loadedOnce && (status === "succeeded" || status === "failed")) setLoadedOnce(true);
  const firstLoad = loading && forms.length === 0 && !loadedOnce;
  const filtersActive =
    Boolean(keyword) ||
    recordState !== "current" ||
    visibility !== "all" ||
    categoryId !== "all" ||
    sort !== "updated_desc";

  if (firstLoad) return <PageSkeleton filter={{ fields: 4, toggle: true }} variant="list" kpis={4} />;

  return (
    <>

      <Stack spacing={3}>
        <PageHeader
          testId="forms-header"
          eyebrow="จัดการแบบฟอร์ม"
          title="รายการแบบฟอร์ม"
          description="ค้นหาแบบฟอร์ม ดูสถานะเวอร์ชัน และเตรียมแบบฟอร์มให้พร้อมสำหรับนำไปมอบหมายในขั้นตอนถัดไป"
          icon={DescriptionOutlinedIcon}
          gradientTo={ACCENT.violet}
          actions={
            canManagePage ? (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{
                  alignItems: "stretch",
                  width: { xs: "100%", sm: "auto" },
                  "& > *, & button": { width: { xs: "100%", sm: "auto" } },
                }}
              >
                <TagManagementDialog color="#ffffff" onChanged={refresh} />
                <Box sx={{ alignSelf: { xs: "stretch", sm: "center" } }}>
                  <CreateFormChooser
                    label="สร้างแบบฟอร์มใหม่"
                    variant="solid"
                    color="#ffffff"
                    fullWidth
                    testId="forms-create"
                  />
                </Box>
              </Stack>
            ) : undefined
          }
        />

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="แบบฟอร์มทั้งหมด"
              value={
                summaryStatus === "loading" ? (
                  <Skeleton width={44} />
                ) : (
                  (summary?.total ?? 0)
                )
              }
              caption="รายการที่ใช้งานอยู่"
              icon={DescriptionOutlinedIcon}
              color={ACCENT.violet}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="พร้อมใช้งาน"
              value={
                summaryStatus === "loading" ? (
                  <Skeleton width={44} />
                ) : (
                  (summary?.active ?? 0)
                )
              }
              caption="มีเวอร์ชันที่เปิดใช้งาน"
              icon={CheckCircleRoundedIcon}
              color={ACCENT.green}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="มีฉบับร่าง"
              value={
                summaryStatus === "loading" ? (
                  <Skeleton width={44} />
                ) : (
                  (summary?.draft ?? 0)
                )
              }
              caption="รวมฟอร์มที่มีเวอร์ชันเดิมใช้งานอยู่"
              icon={DraftsOutlinedIcon}
              color={ACCENT.slate}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <KpiCard
              label="เก็บถาวร"
              value={
                summaryStatus === "loading" ? (
                  <Skeleton width={44} />
                ) : (
                  (summary?.archived ?? 0)
                )
              }
              caption="ซ่อนจากรายการใช้งาน"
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
              placeholder: "ค้นหาชื่อ รหัส หรือคำอธิบาย…",
              minWidth: 320,
            }}
            filters={[
              {
                key: "recordState",
                label: "รายการ",
                value: recordState,
                onChange: (value) => {
                  setRecordState(value as RecordState);
                  setPage(1);
                },
                options: RECORD_STATE_OPTIONS,
              },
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
                key: "visibility",
                label: "การมองเห็น",
                value: visibility,
                onChange: (value) => {
                  setVisibility(value as Visibility);
                  setPage(1);
                },
                options: VISIBILITY_OPTIONS,
                minWidth: 160,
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
                testId="forms-view-mode"
                value={viewMode}
                // ข้อมูลหน้าเดียวกันใช้ได้ทั้งสองมุมมอง สลับแล้วไม่ต้องโหลดใหม่
                onChange={setViewMode}
              />
            }
            onReset={resetFilters}
            active={filtersActive}
            testId="forms"
          />
          {loading && !firstLoad && (
            <LinearProgress sx={{ mx: 1, mt: -0.5, borderRadius: 99 }} />
          )}
        </Box>

        {error && (
          <ToastMessage message={error} testId="forms-error" onRetry={refresh} />
        )}

        {!loading && forms.length === 0 && error ? (
          <LoadErrorState panel onRetry={refresh} testId="forms-load-error" />
        ) : !loading && forms.length === 0 ? (
          <EmptyState
            panel
            testId="forms-empty"
            icon={DescriptionOutlinedIcon}
            color={ACCENT.violet}
            title={filtersActive
                    ? "ไม่พบแบบฟอร์มที่ตรงกับตัวกรอง"
                    : "ยังไม่มีแบบฟอร์มในระบบ"}
            description={filtersActive
                    ? "ลองเปลี่ยนคำค้น หมวด หรือการมองเห็น แล้วค้นหาอีกครั้ง"
                    : canManagePage
                      ? "เริ่มสร้างแบบฟอร์มแรก เพื่อเตรียมไว้ใช้กับการมอบหมายในขั้นตอนถัดไป"
                      : "ยังไม่มีแบบฟอร์มที่คุณสามารถดูได้"}
            actions={filtersActive ? (
                  <Button
                    variant="soft"
                    color={ACCENT.violet}
                    data-testid="forms-empty-reset-button"
                    onClick={resetFilters}
                  >
                    ล้างตัวกรอง
                  </Button>
                ) : canManagePage ? (
                  <CreateFormChooser variant="solid" color={ACCENT.violet} testId="forms-empty-create" />
                ) : null}
          />
        ) : viewMode === "list" ? (
          <FormListTable
            rows={forms}
            total={total}
            page={page}
            loading={loading}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            sortModel={gridSort}
            onSortModelChange={(model) => {
              setGridSort(model);
              setPage(1);
            }}
            onRowClick={(row) => router.push(`/form-management/forms/${row.id}`)}
            testId="forms-table"
            empty={{
              loadError: forms.length ? undefined : error,
              onRetry: refresh,
              noRowsDescription: filtersActive
                    ? "ลองเปลี่ยนคำค้น หมวด หรือการมองเห็น แล้วค้นหาอีกครั้ง"
                    : canManagePage
                      ? "เริ่มสร้างแบบฟอร์มแรก เพื่อเตรียมไว้ใช้กับการมอบหมายในขั้นตอนถัดไป"
                      : "ยังไม่มีแบบฟอร์มที่คุณสามารถดูได้",
              noRowsIcon: DescriptionOutlinedIcon,
              noRowsActions: filtersActive ? (
                  <Button
                    variant="soft"
                    color={ACCENT.violet}
                    data-testid="forms-empty-reset-button"
                    onClick={resetFilters}
                  >
                    ล้างตัวกรอง
                  </Button>
                ) : canManagePage ? (
                  <CreateFormChooser variant="solid" color={ACCENT.violet} testId="forms-empty-create" />
                ) : null,
              noRowsTestId: "forms-empty",
            }}
            noRowsLabel={
              filtersActive
                ? "ไม่พบแบบฟอร์มที่ตรงกับตัวกรอง"
                : "ยังไม่มีแบบฟอร์มในระบบ"
            }
          />
        ) : loading && forms.length === 0 ? (
          <Grid container spacing={2}>
            {Array.from({ length: 6 }).map((_, index) => (
              <Grid key={index} size={{ xs: 12, sm: 6, wide: 4 }}>
                <CardSkeleton />
              </Grid>
            ))}
          </Grid>
        ) : (
          <Grid container spacing={2}>
            {forms.map((form) => (
              <Grid key={form.id} size={{ xs: 12, sm: 6, wide: 4 }}>
                <FormCard form={form} />
              </Grid>
            ))}
          </Grid>
        )}

        {viewMode === "card" && (
          <AppPagination
            page={page}
            pageSize={pageSize}
            total={total}
            // Stay where the reader is; the cards just swap in place.
            onPageChange={setPage}
            testId="forms-pagination"
          />
        )}
      </Stack>
    </>
  );
}
