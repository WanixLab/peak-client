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
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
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
import { dataGridSx } from "@/theme/dataGrid";
import { EVAL_MODE_META, type EvaluationMode } from "@/data/academicData";
import { DRAFT_STATUS_CODE, toCourseAssessmentType, type CourseDto } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  deleteCourse,
  fetchCourses,
  selectCourseError,
  selectCourses,
  selectCoursesStatus,
} from "@/redux/slices/courseSlice";

type Subject = CourseDto;
const isDraft = (course: CourseDto) => course.status.code === DRAFT_STATUS_CODE;

export default function CoursesPage() {
  const dispatch = useAppDispatch();
  const subjects = useAppSelector(selectCourses);
  const loadStatus = useAppSelector(selectCoursesStatus);
  const loadError = useAppSelector(selectCourseError);
  const router = useRouter();
  React.useEffect(() => {
    void dispatch(fetchCourses());
  }, [dispatch]);
  // ตัวเลือกสาขาในตัวกรอง — เอาเฉพาะสาขาที่มีรายวิชาอยู่จริง
  const departments = React.useMemo(
    () =>
      Array.from(
        new Map(subjects.map((s) => [s.department.id, s.department])).values(),
      ).sort((a, b) => a.name.localeCompare(b.name, "th")),
    [subjects],
  );
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [mode, setMode] = React.useState("all");



  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter(
      (s) =>
        (dept === "all" || s.department.id === dept) &&
        (status === "all" || (status === "draft") === isDraft(s)) &&
        (mode === "all" || toCourseAssessmentType(s.assessment_type) === mode) &&
        (q === "" ||
          s.course_code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q)),
    );
  }, [subjects, search, dept, status, mode]);

  const summary = React.useMemo(
    () => ({
      total: subjects.length,
      published: subjects.filter((s) => !isDraft(s)).length,
      groupMode: subjects.filter((s) => toCourseAssessmentType(s.assessment_type) !== "individual")
        .length,
      drafts: subjects.filter(isDraft).length,
    }),
    [subjects],
  );

  const openAdd = () => router.push('/academic-data/courses/add');
  const openEdit = (item: Subject) => router.push(`/academic-data/courses/edit/${encodeURIComponent(item.id)}`);

  const requestDelete = async (subject: Subject) => {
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
    } catch (message) {
      await alert.error("ลบไม่สำเร็จ", String(message));
      return;
    }
    await alert.success("ลบแล้ว", `ลบรายวิชา “${subject.course_code}” เรียบร้อย`);
  };

  const columns: GridColDef<Subject>[] = [
      {
        field: "sequence",
        headerName: "ลำดับ",
        width: 76,
        sortable: false,
        filterable: false,
        align: "center",
        headerAlign: "center",
        // ลำดับต่อเนื่องข้ามหน้า (หน้า 2 เริ่มที่ 11 เมื่อแสดงหน้าละ 10) — index ของ DataGrid นับใหม่ทุกหน้า
        renderCell: (params: GridRenderCellParams<Subject>) => {
          const { page, pageSize } = params.api.state.pagination.paginationModel;
          return page * pageSize + params.api.getRowIndexRelativeToVisibleRows(params.id) + 1;
        },
      },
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
              variant="plain"
              color={ACCENT.blue}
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
              <Typography variant="body2" noWrap>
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
              <Typography variant="body2" color="text.secondary" noWrap>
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
              color={ACCENT.green}
              variant="plain"
            />
          ) : (
            <Chip
              size="sm"
              label="ฉบับร่าง"
              color={ACCENT.amber}
              variant="plain"
            />
          ),
      },
      {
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
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={() => openEdit(params.row)}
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
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                onClick={() => requestDelete(params.row)}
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
          </Stack>
        ),
      },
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
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ข้อมูลวิชาการ"
        icon={MenuBookIcon}
        gradientTo={ACCENT.violet}
        title="รายวิชา"
        description="ข้อมูลจากตาราง courses — รหัสวิชา ชื่อวิชา ภาควิชา ประเภทการประเมิน และสถานะ"
        actions={
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มวิชา
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="วิชาทั้งหมด"
            value={summary.total}
            icon={MenuBookIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="เผยแพร่แล้ว"
            value={summary.published}
            icon={CheckCircleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="ประเมินเป็นกลุ่ม"
            value={summary.groupMode}
            icon={GroupsIcon}
            color={ACCENT.cyan}
            caption="รวมโหมด “ได้ทั้งสองแบบ”"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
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
          <Typography variant="subtitle2">
            รายการรายวิชา {rows.length} รายการ
          </Typography>
          <FilterBar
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
                onChange: setDept,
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
                onChange: setMode,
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
                onChange: setStatus,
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
        {loadStatus === "failed" && (
          <Alert severity="error" sx={{ mb: 2 }}>{loadError}</Alert>
        )}
        <DataGrid<Subject>
          rows={rows}
          loading={loadStatus === "loading"}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
            sorting: { sortModel: [{ field: "course_code", sort: "asc" }] },
          }}
          columnHeaderHeight={64}
          rowHeight={64}
          sx={dataGridSx}
        />
      </Card>

    </Stack>
  );
}
