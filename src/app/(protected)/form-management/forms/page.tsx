"use client";

import * as React from "react";
import Link from "next/link";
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
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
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
import NotInterestedOutlinedIcon from "@mui/icons-material/NotInterestedOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import SellOutlinedIcon from "@mui/icons-material/SellOutlined";
import ViewQuiltOutlinedIcon from "@mui/icons-material/ViewQuiltOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import type { SvgIconComponent } from "@mui/icons-material";
import AppPagination from "@/components/common/AppPagination";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import FilterBar from "@/components/common/FilterBar";
import KpiCard from "@/components/common/KpiCard";
import PageLoadingOverlay from "@/components/common/PageLoadingOverlay";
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
import {
  isPublished,
  latestVersion,
} from "@/components/form-management/formVersions";
import FormRenderer from "@/components/form-management/renderer/FormRenderer";
import TagManagementDialog from "@/components/form-management/TagManagementDialog";
import type { FormDto, FormListQuery } from "@/models";
import { ARCHIVED_STATUS_CODE } from "@/models";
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
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { formatIsoDateTime } from "@/utils/dateTime";

const PAGE_SIZE = 8;

const SORT_OPTIONS = sortOptions();

function StatusChip({
  published,
  draftVersionNo,
  archived,
}: {
  published: boolean;
  draftVersionNo?: number;
  archived?: boolean;
}) {
  const hasDraft = draftVersionNo !== undefined;
  return (
    <Chip
      label={
        archived
          ? "เก็บถาวรแล้ว"
          : hasDraft
            ? `ฉบับร่าง v${draftVersionNo}`
            : published
              ? "พร้อมใช้งาน"
              : "ไม่มีเวอร์ชันใช้งาน"
      }
      icon={
        archived
          ? Inventory2OutlinedIcon
          : hasDraft
            ? DraftsOutlinedIcon
            : published
              ? CheckCircleRoundedIcon
              : NotInterestedOutlinedIcon
      }
      color={
        archived
          ? ACCENT.slate
          : hasDraft
            ? ACCENT.amber
            : published
              ? ACCENT.green
              : ACCENT.red
      }
      variant="soft"
      size="sm"
    />
  );
}

function FormCard({ form }: { form: FormDto }) {
  const version = latestVersion(form);
  const published = isPublished(form);
  const draftVersion = form.versions.find((item) => !item.published_at);
  const archived = form.statuses.code === ARCHIVED_STATUS_CODE;
  const accent = form.is_template ? ACCENT.indigo : ACCENT.violet;

  return (
    <Card
      sx={(theme) => ({
        ...softCard(theme),
        height: "100%",
        overflow: "hidden",
        transition: "transform .2s ease, box-shadow .2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: `0 20px 46px -24px ${alpha(accent, 0.58)}`,
        },
      })}
    >
      <CardActionArea
        component={Link}
        href={`/form-management/forms/${form.id}`}
        sx={{ height: "100%", alignItems: "stretch" }}
      >
        <CardContent
          sx={{
            p: { xs: 2.25, sm: 2.5 },
            height: "100%",
            display: "flex",
            flexDirection: "column",
            "&:last-child": { pb: { xs: 2.25, sm: 2.5 } },
          }}
        >
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "flex-start" }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2.25,
                bgcolor: alpha(accent, 0.11),
                color: accent,
              }}
            >
              {form.is_template ? (
                <ViewQuiltOutlinedIcon />
              ) : (
                <DescriptionOutlinedIcon />
              )}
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
                {form.name}
              </Typography>
              <Typography
                variant="caption"
                color="text.disabled"
                sx={{ fontFamily: "monospace" }}
              >
                {form.code}
              </Typography>
            </Box>
            <ArrowForwardRoundedIcon
              sx={{ mt: 0.5, fontSize: 21, color: accent }}
            />
          </Stack>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mt: 1.75,
              lineHeight: 1.55,
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {form.description || "ยังไม่มีคำอธิบายสำหรับแบบฟอร์มนี้"}
          </Typography>

          <Stack direction="row" sx={{ mt: 1.75, flexWrap: "wrap", gap: 0.75 }}>
            {form.is_template && (
              <Chip
                label="แม่แบบ"
                icon={AutoAwesomeRoundedIcon}
                color={ACCENT.indigo}
                variant="smooth"
                size="sm"
              />
            )}
            <Chip
              label={form.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
              icon={form.is_private ? LockOutlinedIcon : PublicOutlinedIcon}
              color={form.is_private ? ACCENT.slate : ACCENT.teal}
              variant="plain"
              size="sm"
            />
            {form.form_categories && (
              <Chip
                label={form.form_categories.name}
                color={ACCENT.blue}
                variant="plain"
                size="sm"
              />
            )}
            {form.tags.slice(0, 2).map((tag) => (
              <Chip
                key={tag.id}
                label={tag.name}
                color={ACCENT.cyan}
                variant="outlined"
                size="sm"
              />
            ))}
            {form.tags.length > 2 && (
              <Chip
                label={`+${form.tags.length - 2}`}
                color={ACCENT.slate}
                variant="plain"
                size="sm"
              />
            )}
          </Stack>

          <Grid container spacing={1.5} sx={{ mt: 2 }}>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary">
                หน่วยงาน
              </Typography>
              <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
                {form.departments?.name ?? "ทุกหน่วยงาน"}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary">
                เวอร์ชันล่าสุด
              </Typography>
              <Typography variant="body2" noWrap sx={{ fontWeight: 500 }}>
                v{version?.version_no ?? 0} ·{" "}
                {version?.name ?? "ยังไม่มีเวอร์ชัน"}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary">
                สร้างเมื่อ
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}
              >
                {formatIsoDateTime(form.created_at)}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary">
                แก้ไขล่าสุด
              </Typography>
              <Typography
                variant="body2"
                sx={{ fontWeight: 500, fontVariantNumeric: "tabular-nums" }}
              >
                {formatIsoDateTime(form.updated_at ?? form.created_at)}
              </Typography>
            </Grid>
          </Grid>

          <Box sx={{ flexGrow: 1, minHeight: 10 }} />

          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              mt: 2,
              pt: 1.75,
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid",
              borderColor: "divider",
            }}
          >
            <StatusChip
              published={published}
              draftVersionNo={draftVersion?.version_no}
              archived={archived}
            />
            <Stack
              direction="row"
              spacing={1.25}
              sx={{ alignItems: "center", color: "text.secondary" }}
            >
              <Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>
                v{version?.version_no ?? 0}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatIsoDateTime(form.updated_at ?? form.created_at)}
              </Typography>
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

function CardSkeleton() {
  return (
    <Card sx={[softCard, { height: 270 }]}>
      <CardContent sx={{ p: 2.5 }}>
        <Stack direction="row" spacing={1.5}>
          <Skeleton variant="rounded" width={48} height={48} />
          <Box sx={{ flexGrow: 1 }}>
            <Skeleton width="72%" />
            <Skeleton width="35%" />
          </Box>
        </Stack>
        <Skeleton sx={{ mt: 2 }} />
        <Skeleton width="82%" />
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          <Skeleton variant="rounded" width={88} height={24} />
          <Skeleton variant="rounded" width={106} height={24} />
        </Stack>
        <Skeleton sx={{ mt: 4 }} />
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
          width: 34,
          height: 34,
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
      slotProps={{ paper: { sx: { borderRadius: 3, overflow: "hidden" } } }}
    >
      <Box
        sx={(theme) => ({
          position: "relative",
          px: { xs: 2.5, sm: 3.5 },
          py: 3,
          background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.14)}, ${alpha(ACCENT.indigo, 0.06)})`,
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
              borderRadius: 2.25,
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
                <StatusChip published={isPublished(form)} />
                {form.is_template && (
                  <Chip
                    label="แม่แบบ"
                    color={ACCENT.indigo}
                    variant="smooth"
                    size="sm"
                  />
                )}
                <Chip
                  label={form.is_private ? "เฉพาะผู้เกี่ยวข้อง" : "ใช้ร่วมกัน"}
                  color={form.is_private ? ACCENT.slate : ACCENT.teal}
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
                      color={ACCENT.blue}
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
                  borderRadius: 2,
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
                          width: 36,
                          height: 36,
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
                      <StatusChip published={Boolean(version.published_at)} />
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
            <Box sx={{ maxWidth: 900, mx: "auto" }}>
              <Alert severity="info" sx={{ mb: 2.5 }}>
                ตัวอย่างนี้เป็นโหมดอ่านอย่างเดียว
                แสดงหน้าตาเดียวกับที่ผู้ประเมินจะเห็นและไม่สามารถกรอกคำตอบได้
              </Alert>
              <FormRenderer
                draft={previewDraft}
                formData={{}}
                onChange={() => undefined}
                readOnly
              />
            </Box>
          ) : (
            <Alert severity={versionStatus === "failed" ? "error" : "info"}>
              {versionStatus === "failed"
                ? "ไม่สามารถโหลดตัวอย่างแบบฟอร์มได้"
                : "แบบฟอร์มนี้ยังไม่มีเวอร์ชันสำหรับแสดงตัวอย่าง"}
            </Alert>
          )
        ) : (
          <Alert severity="error">ไม่สามารถโหลดรายละเอียดแบบฟอร์มได้</Alert>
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

  const [search, setSearch] = React.useState("");
  const [keyword, setKeyword] = React.useState("");
  const [recordState, setRecordState] = React.useState<RecordState>("current");
  const [visibility, setVisibility] = React.useState<Visibility>("all");
  const [categoryId, setCategoryId] = React.useState("all");
  const [sort, setSort] = React.useState<SortValue>("updated_desc");
  const [page, setPage] = React.useState(1);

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
      page_size: PAGE_SIZE,
      keyword: keyword || undefined,
      ...SORT_QUERY[sort],
      form_category_id: categoryId === "all" ? undefined : categoryId,
      is_template: false,
      is_private: visibilityQuery(visibility),
      archived: recordState === "archived",
    };
  }, [categoryId, keyword, page, recordState, sort, visibility]);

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
  const firstLoad = loading && forms.length === 0;
  const filtersActive =
    Boolean(keyword) ||
    recordState !== "current" ||
    visibility !== "all" ||
    categoryId !== "all" ||
    sort !== "updated_desc";

  return (
    <>
      <PageLoadingOverlay
        open={firstLoad}
        title="กำลังโหลดรายการแบบฟอร์ม"
        description="ระบบกำลังดึงข้อมูลแบบฟอร์มล่าสุดจากเซิร์ฟเวอร์"
      />

      <Stack spacing={3}>
        <PageHeader
          eyebrow="FORM MANAGEMENT"
          title="รายการแบบฟอร์ม"
          description="ค้นหาแบบฟอร์ม ดูสถานะเวอร์ชัน และเตรียมแบบฟอร์มให้พร้อมสำหรับนำไปมอบหมายในขั้นตอนถัดไป"
          icon={DescriptionOutlinedIcon}
          gradientTo={ACCENT.violet}
          actions={
            canManagePage ? (
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1}
                sx={{ alignItems: "stretch" }}
              >
                <TagManagementDialog color="#ffffff" onChanged={refresh} />
                <Box
                  component={Link}
                  href="/form-management/builder/add"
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
                    สร้างแบบฟอร์มใหม่
                  </Button>
                </Box>
              </Stack>
            ) : undefined
          }
        />

        <Grid container spacing={2}>
          <Grid size={{ xs: 6, lg: 3 }}>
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
          <Grid size={{ xs: 6, lg: 3 }}>
            <KpiCard
              label="เผยแพร่แล้ว"
              value={
                summaryStatus === "loading" ? (
                  <Skeleton width={44} />
                ) : (
                  (summary?.published ?? 0)
                )
              }
              caption="พร้อมนำไปใช้งาน"
              icon={CheckCircleRoundedIcon}
              color={ACCENT.green}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
            <KpiCard
              label="ยังไม่เผยแพร่"
              value={
                summaryStatus === "loading" ? (
                  <Skeleton width={44} />
                ) : (
                  (summary?.draft ?? 0)
                )
              }
              caption="อยู่ระหว่างจัดเตรียม"
              icon={DraftsOutlinedIcon}
              color={ACCENT.amber}
            />
          </Grid>
          <Grid size={{ xs: 6, lg: 3 }}>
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
              color={ACCENT.slate}
            />
          </Grid>
        </Grid>

        <Box>
          <FilterBar
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "ค้นหาชื่อ รหัส หรือคำอธิบาย…",
              minWidth: 300,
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
                  พบ {total.toLocaleString("th-TH")} รายการ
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

        {loading && forms.length === 0 ? (
          <Grid container spacing={2}>
            {Array.from({ length: 4 }).map((_, index) => (
              <Grid key={index} size={{ xs: 12, md: 6 }}>
                <CardSkeleton />
              </Grid>
            ))}
          </Grid>
        ) : forms.length === 0 ? (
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
                    color: ACCENT.violet,
                    bgcolor: alpha(ACCENT.violet, 0.1),
                  }}
                >
                  <DescriptionOutlinedIcon sx={{ fontSize: 32 }} />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  {filtersActive
                    ? "ไม่พบแบบฟอร์มที่ตรงกับตัวกรอง"
                    : "ยังไม่มีแบบฟอร์มในระบบ"}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ maxWidth: 440 }}
                >
                  {filtersActive
                    ? "ลองเปลี่ยนคำค้น หมวด หรือการมองเห็น แล้วค้นหาอีกครั้ง"
                    : canManagePage
                      ? "เริ่มสร้างแบบฟอร์มแรก เพื่อเตรียมไว้ใช้กับการมอบหมายในขั้นตอนถัดไป"
                      : "ยังไม่มีแบบฟอร์มที่คุณสามารถดูได้"}
                </Typography>
                {filtersActive ? (
                  <Button
                    variant="soft"
                    color={ACCENT.violet}
                    onClick={resetFilters}
                  >
                    ล้างตัวกรอง
                  </Button>
                ) : canManagePage ? (
                  <Box
                    component={Link}
                    href="/form-management/builder/add"
                    sx={{ textDecoration: "none" }}
                  >
                    <Button
                      variant="solid"
                      color={ACCENT.violet}
                      startIcon={AddRoundedIcon}
                    >
                      สร้างแบบฟอร์ม
                    </Button>
                  </Box>
                ) : null}
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Grid container spacing={2}>
            {forms.map((form) => (
              <Grid key={form.id} size={{ xs: 12, md: 6 }}>
                <FormCard form={form} />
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
    </>
  );
}
