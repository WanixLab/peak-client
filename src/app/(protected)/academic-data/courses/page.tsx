"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Avatar,
  Box,
  Card,
  Grid,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  type GridColDef,
  type GridPaginationModel,
  type GridRenderCellParams,
  type GridSortModel,
} from "@mui/x-data-grid";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import GroupsIcon from "@mui/icons-material/Groups";
import DraftIcon from "@mui/icons-material/EditNoteOutlined";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import FilterBar from "@/components/common/FilterBar";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { EVAL_MODE_META, type EvaluationMode } from "@/data/academicData";
import { DRAFT_STATUS_CODE, toCourseAssessmentType, type CourseDto } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  deleteCourse,
  fetchCourses,
  selectCourseError,
  selectCourses,
  selectCoursesStatus,
  selectCoursesSummary,
  selectCoursesTotal,
} from "@/redux/slices/courseSlice";
import { listDepartments } from "@/services/organizationService";
import DataTable, { orderColumn } from "@/components/common/DataTable";
import { usePagePermission } from "@/components/layout/PagePermission";
import PageSkeleton from "@/components/common/PageSkeleton";
import { STATUS_COLORS, CATEGORY_COLORS } from '@/config';

type Subject = CourseDto;
const isDraft = (course: CourseDto) => course.status.code === DRAFT_STATUS_CODE;

export default function CoursesPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { canManage, scope } = usePagePermission();
  // ตัวเลือกสาขาในตัวกรอง — โหลดแยก เพราะตารางมีแค่หน้าที่แสดง
  const [departments, setDepartments] = React.useState<{ id: string; name: string }[]>([]);
  React.useEffect(() => {
    void listDepartments()
      // เฉพาะสาขาในขอบเขตของกลุ่มสิทธิ์
      .then((items) => setDepartments(scope.filterByDepartment([...items], (item) => item.id).sort((a, b) => a.name.localeCompare(b.name, "th"))))
      .catch(() => setDepartments([]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope.all, scope.departmentIds.join(",")]);
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [mode, setMode] = React.useState("all");
  const courses = useAppSelector(selectCourses);
  const totalCount = useAppSelector(selectCoursesTotal);
  const courseSummary = useAppSelector(selectCoursesSummary);
  const loadStatus = useAppSelector(selectCoursesStatus);
  const loadError = useAppSelector(selectCourseError);
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  // เรียงที่ server ตามหัวคอลัมน์ที่กด
  const [sortModel, setSortModel] = React.useState<GridSortModel>([{ field: "course_code", sort: "asc" }]);
  const firstPage = () => setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
  /** Change a filter and start again from the first page. */
  const withFirstPage = (set: (value: string) => void) => (value: string) => { set(value); firstPage(); };

  React.useEffect(() => {
    // A new search starts again from the first page.
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  // ดึงเฉพาะหน้าที่แสดง — ค้นหา กรอง เรียง ทำที่ server
  const reload = React.useCallback(() => dispatch(fetchCourses({
    page: pagination.page,
    page_size: pagination.pageSize,
    keyword: debouncedSearch || undefined,
    department_id: dept === "all" ? undefined : dept,
    status_code: status === "all" ? undefined : status === "draft" ? DRAFT_STATUS_CODE : "ACTIVE",
    assessment_type: mode === "all" ? undefined : mode,
    sort_field: sortModel[0]?.field,
    sort_dir: sortModel[0]?.sort ?? undefined,
  })), [debouncedSearch, dept, dispatch, mode, pagination, sortModel, status]);

  React.useEffect(() => {
    // Drop the result of a superseded request (fast paging / typing).
    const request = reload();
    return () => request.abort();
  }, [reload]);

  const summary = {
    total: courseSummary.total,
    published: courseSummary.published,
    groupMode: courseSummary.group_mode,
    drafts: courseSummary.drafts,
  };

  const openAdd = () => router.push('/academic-data/courses/add');
  const openEdit = (item: Subject) => router.push(`/academic-data/courses/edit/${encodeURIComponent(item.id)}`);

  const requestDelete = async (subject: Subject) => {
    if (!canManage) return;
    if (
      !(await alert.confirm(
        "ลบรายวิชา",
        `ลบ “${subject.course_code} — ${subject.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
      ))
    )
      return;
    try {
      await dispatch(deleteCourse(subject.id)).unwrap();
      void reload();
    } catch (message) {
      await alert.error("ลบไม่สำเร็จ", String(message));
      return;
    }
    await alert.success("ลบแล้ว", `ลบรายวิชา “${subject.course_code}” เรียบร้อย`);
  };

  const columns: GridColDef<Subject>[] = [
      orderColumn<Subject>(pagination.page * pagination.pageSize),
      {
        field: "course_code",
        headerName: "รหัส",
        width: 110,
        renderCell: (params: GridRenderCellParams<Subject>) => (
          <Stack
            sx={{
              height: "100%",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Chip
              size="sm"
              label={params.row.course_code}
              testId="courses-row-code"
              variant="plain"
              color={CATEGORY_COLORS.info.CODE}
            />
          </Stack>
        ),
      },
      {
        field: "name",
        headerName: "ชื่อวิชา",
        flex: 1.4,
        minWidth: 240,
        renderCell: (params: GridRenderCellParams<Subject>) => (
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ height: "100%", alignItems: "center" }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 34,
                height: 34,
                borderRadius: 2.25,
                bgcolor: alpha(ACCENT.violet, 0.12),
                color: ACCENT.violet,
              }}
            >
              <MenuBookIcon sx={{ fontSize: 18 }} />
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" noWrap data-testid="courses-row-name">
                {params.row.name}
              </Typography>

            </Box>
          </Stack>
        ),
      },
      {
        field: "department",
        headerName: "สาขา",
        flex: 1,
        minWidth: 170,
        valueGetter: (_, row) => row.department.name,
      },
      {
        field: "assessment_type",
        headerName: "ประเภทการประเมิน",
        width: 140,
        renderCell: (params: GridRenderCellParams<Subject>) => {
          const type = toCourseAssessmentType(params.row.assessment_type);
          // ค่าที่ไม่รู้จักให้แสดงตามที่เก็บไว้ แทนที่จะทำให้ทั้งตารางพัง
          const meta = type
            ? EVAL_MODE_META[type]
            : { label: params.row.assessment_type, color: ACCENT.gray };
          return (
            <Stack
              sx={{
                height: "100%",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Chip
                size="sm"
                label={meta.label}
                color={meta.color}
                testId="courses-row-assessment-type"
                variant="plain"
              />
            </Stack>
          );
        },
      },
      {
        field: "description",
        headerName: "รายละเอียด",
        flex: 1.5,
        minWidth: 240,
        renderCell: (params: GridRenderCellParams<Subject>) => (
          <Stack sx={{ height: "100%", justifyContent: "center", minWidth: 0, width: "100%" }}>
            <Tooltip title={params.row.description || ""}>
              <Typography variant="body2" color="text.secondary" noWrap data-testid="courses-row-description">
                {params.row.description?.trim() || "—"}
              </Typography>
            </Tooltip>
          </Stack>
        ),
      },
      {
        field: "status",
        headerName: "สถานะ",
        valueGetter: (_, row) => (isDraft(row) ? "draft" : "published"),
        width: 120,
        renderCell: (params: GridRenderCellParams<Subject>) =>
          !isDraft(params.row) ? (
            <Chip
              size="sm"
              label="เผยแพร่แล้ว"
              testId="courses-row-status"
              color={STATUS_COLORS.status.PUBLISHED}
              variant="plain"
            />
          ) : (
            <Chip
              size="sm"
              label="ฉบับร่าง"
              testId="courses-row-status"
              color={STATUS_COLORS.status.DRAFT}
              variant="plain"
            />
          ),
      },
      ...(!canManage ? [] : [{
        field: "actions",
        headerName: "จัดการ",
        width: 120,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<Subject>) => (
          <Stack
            direction="row"
            spacing={0.25}
            sx={{
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {canManage && (
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={() => openEdit(params.row)}
                data-testid="courses-row-edit-button"
                sx={{
                  color: "text.secondary",
                  "&:hover": {
                    color: ACCENT.amber,
                    bgcolor: alpha(ACCENT.amber, 0.08),
                  },
                }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            )}
            {canManage && (
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                onClick={() => requestDelete(params.row)}
                data-testid="courses-row-delete-button"
                sx={{
                  color: "text.secondary",
                  "&:hover": {
                    color: "error.main",
                    bgcolor: alpha(ACCENT.red, 0.08),
                  },
                }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            )}
          </Stack>
        ),
      } satisfies GridColDef<Subject>]),
    ];

  const filtersActive =
    dept !== "all" ||
    status !== "all" ||
    mode !== "all" ||
    search.trim() !== "";
  const resetFilters = () => {
    setDept("all");
    setStatus("all");
    setMode("all");
    setSearch("");
    firstPage();
  };

  if (loadStatus === "idle" || (loadStatus === "loading" && courses.length === 0)) return <PageSkeleton variant="list" />;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        testId="courses-header"
        eyebrow="ข้อมูลวิชาการ"
        icon={MenuBookIcon}
        gradientTo={ACCENT.violet}
        title="รายวิชา"
        description="ข้อมูลจากตาราง courses — รหัสวิชา ชื่อวิชา ภาควิชา ประเภทการประเมิน และสถานะ"
        actions={canManage ? (
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd} data-testid="courses-add-button">
            เพิ่มวิชา
          </Button>
        ) : undefined}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="courses-total-kpi"
            label="วิชาทั้งหมด"
            value={summary.total}
            icon={MenuBookIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="courses-published-kpi"
            label="เผยแพร่แล้ว"
            value={summary.published}
            icon={CheckCircleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="courses-group-mode-kpi"
            label="ประเมินเป็นกลุ่ม"
            value={summary.groupMode}
            icon={GroupsIcon}
            color={ACCENT.cyan}
            caption="รวมโหมด “ได้ทั้งสองแบบ”"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="courses-drafts-kpi"
            label="รายวิชาฉบับร่าง"
            value={summary.drafts}
            icon={DraftIcon}
            color={ACCENT.amber}
          />
        </Grid>
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", lg: "row" },
            alignItems: { xs: "stretch", lg: "center" },
            justifyContent: "space-between",
            gap: 1.5,
            mb: 2,
          }}
        >
          <Typography variant="subtitle2" data-testid="courses-total">
            รายการรายวิชา {totalCount} รายการ
          </Typography>
          <FilterBar
            testId="courses"
            align="right"
            disableCard
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "ค้นหารหัส ชื่อวิชา หรือรายละเอียด…",
            }}
            filters={[
              {
                key: "dept",
                label: "สาขา",
                value: dept,
                onChange: withFirstPage(setDept),
                minWidth: 190,
                options: [
                  { value: "all", label: "ทุกสาขา" },
                  ...departments.map((d) => ({ value: d.id, label: d.name })),
                ],
              },
              {
                key: "mode",
                label: "รูปแบบประเมิน",
                value: mode,
                onChange: withFirstPage(setMode),
                minWidth: 170,
                options: [
                  { value: "all", label: "ทุกรูปแบบ" },
                  ...(Object.keys(EVAL_MODE_META) as EvaluationMode[]).map(
                    (m) => ({ value: m, label: EVAL_MODE_META[m].label }),
                  ),
                ],
              },
              {
                key: "status",
                label: "สถานะ",
                value: status,
                onChange: withFirstPage(setStatus),
                minWidth: 150,
                options: [
                  { value: "all", label: "ทุกสถานะ" },
                  { value: "published", label: "เผยแพร่แล้ว" },
                  { value: "draft", label: "ฉบับร่าง" },
                ],
              },
            ]}
            onReset={resetFilters}
            active={filtersActive}
          />
        </Box>
        {loadError && (
          <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>
        )}
        <DataTable<Subject>
          testId="courses-table"
          rows={courses}
          columns={columns}
          getRowId={(row) => row.id}
          loading={loadStatus === "loading"}
          rowCount={totalCount}
          paginationMode="server"
          paginationModel={pagination}
          onPaginationModelChange={setPagination}
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={(model) => { setSortModel(model); firstPage(); }}
          noRowsLabel={filtersActive ? "ไม่พบรายวิชาที่ตรงกับเงื่อนไขการค้นหา" : "ยังไม่มีข้อมูลรายวิชา"}
          columnHeaderHeight={64}
          rowHeight={64}
        />
      </Card>

    </Stack>
  );
}
