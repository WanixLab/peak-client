"use client";

import { ToastMessage } from '@/components/common/AppToast';
import { toBeYear } from "@/components/validate/studentForm";
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import { downloadStudentTemplate } from '@/utils/studentImport';
import StudentImportDialog from '@/components/academic-data/StudentImportDialog';
import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Box,
  Card,
  Grid,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  type GridColDef,
  type GridRenderCellParams,
  type GridPaginationModel,
  type GridSortModel,
} from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import PeopleIcon from "@mui/icons-material/People";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import GroupsIcon from "@mui/icons-material/Groups";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import FilterBar from "@/components/common/FilterBar";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import type { StudentDto } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  deleteStudent,
  fetchStudents,
  selectStudentError,
  selectStudentFilterOptions,
  selectStudents,
  selectStudentsStatus,
  selectStudentsSummary,
  selectStudentsTotal,
} from "@/redux/slices/studentSlice";
import DataTable, { orderColumn } from "@/components/common/DataTable";
import PageSkeleton from "@/components/common/PageSkeleton";
import { usePagePermission } from "@/components/layout/PagePermission";
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/config';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function StudentsPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { canManage } = usePagePermission();
  const groupsOfStudent = (student: StudentDto) => student.groups;
  const groupCountOf = (student: StudentDto) => new Set(student.groups.map((group) => group.id)).size;
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");
  const [year, setYear] = React.useState("all");
  const [importDialogOpen, setImportDialogOpen] = React.useState(false);
  const students = useAppSelector(selectStudents);
  const totalCount = useAppSelector(selectStudentsTotal);
  const summary = useAppSelector(selectStudentsSummary);
  const filterOptions = useAppSelector(selectStudentFilterOptions);
  const loadStatus = useAppSelector(selectStudentsStatus);
  const loadError = useAppSelector(selectStudentError);
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  // เรียงที่ server ตามหัวคอลัมน์ที่กด
  const [sortModel, setSortModel] = React.useState<GridSortModel>([{ field: "name", sort: "asc" }]);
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
  const reload = React.useCallback(() => dispatch(fetchStudents({
    page: pagination.page,
    page_size: pagination.pageSize,
    keyword: debouncedSearch || undefined,
    department_id: dept === "all" ? undefined : dept,
    admission_year: year === "all" ? undefined : Number(year),
    sort_field: sortModel[0]?.field,
    sort_dir: sortModel[0]?.sort ?? undefined,
  })), [debouncedSearch, dept, dispatch, pagination, sortModel, year]);

  React.useEffect(() => {
    // Drop the result of a superseded request (fast paging / typing).
    const request = reload();
    return () => request.abort();
  }, [reload]);

  const DEPARTMENTS = filterOptions.departments;
  const ENROLL_YEARS = filterOptions.admission_years.map(String);

  const openAdd = () => router.push('/academic-data/students/add');
  const openEdit = (item: StudentDto) => router.push(`/academic-data/students/edit/${encodeURIComponent(item.id)}`);

  const handleDelete = async (student: StudentDto) => {
    if (!canManage) return;
    if (
      !(await alert.confirm(
        "ลบนักศึกษา?",
        `ลบ “${student.name}” (${student.student_code}) ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        {
          confirmText: "ลบ",
          cancelText: "ยกเลิก",
          danger: true,
          icon: "warning",
        },
      ))
    )
      return;
    try {
      await pageLoading.run(() => dispatch(deleteStudent(student.id)).unwrap(), PAGE_LOADING.remove);
      void reload();
    } catch (message) {
      await alert.error("ลบไม่สำเร็จ", String(message));
      return;
    }
    await alert.success("ลบแล้ว", `ลบนักศึกษา “${student.name}” เรียบร้อย`);
  };

  const columns: GridColDef<StudentDto>[] = [
      orderColumn<StudentDto>(pagination.page * pagination.pageSize),
      {
        field: "name",
        headerName: "นักศึกษา",
        flex: 1.5,
        minWidth: 260,
        renderCell: (params: GridRenderCellParams<StudentDto>) => (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              width: "100%",
              minWidth: 0,
              height: "100%",
              overflow: "hidden",
            }}
          >
            <Avatar
              sx={{
                width: 34,
                height: 34,
                flexShrink: 0,
                fontSize: 13,
                bgcolor: alpha(ACCENT.blue, 0.14),
                color: ACCENT.blue,
              }}
            >
              {initials(params.row.name)}
            </Avatar>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                minWidth: 0,
                height: "100%",
                overflow: "hidden",
              }}
            >
              <Typography
                variant="body2"
                sx={{ lineHeight: 1.3 }}
                noWrap
                data-testid="students-row-name"
              >
                {params.row.name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ lineHeight: 1.3 }}
                noWrap
                data-testid="students-row-code"
              >
                {params.row.student_code}
              </Typography>
            </Box>
          </Box>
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
        field: "admission_year",
        headerName: "ปีที่เข้า (พ.ศ.)",
        width: 140,
        valueGetter: (_, row) => toBeYear(row.admission_year),
        align: "center",
        headerAlign: "center",
      },
      {
        field: "groups",
        headerName: "สังกัดกลุ่ม",
        width: 150,
        valueGetter: (_, row: StudentDto) => groupsOfStudent(row).length,
        renderCell: (params: GridRenderCellParams<StudentDto>) => {
          const groups = groupsOfStudent(params.row);
          return groups.length === 0 ? (
            <Chip
              size="sm"
              variant="plain"
              color={CATEGORY_COLORS.info.EMPTY}
              icon={CATEGORY_ICONS.groupMembership.NO_GROUP}
              testId="students-row-groups"
              label="ยังไม่มีกลุ่ม"
            />
          ) : (
            <Tooltip
              title={groups.map((group) => `${group.course.code} ${group.name} (${group.role.name})`).join('\n')}
              slotProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}
            >
              <span>
                <Chip
                  size="sm"
                  variant="plain"
                  icon={CATEGORY_ICONS.groupMembership.HAS_GROUP}
                  color={CATEGORY_COLORS.info.COUNT}
                  testId="students-row-groups"
                  label={`${groupCountOf(params.row)} กลุ่ม`}
                />
              </span>
            </Tooltip>
          );
        },
      },
      ...(canManage ? [{
        field: "actions",
        headerName: "จัดการ",
        width: 110,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<StudentDto>) => (
          <Box
            sx={{
              display: "flex",
              width: "100%",
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
            }}
            onClick={(event) => event.stopPropagation()}
          >
            {canManage && (<>
            {canManage && (
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={() => openEdit(params.row)}
                data-testid="students-row-edit-button"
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
                onClick={() => handleDelete(params.row)}
                data-testid="students-row-delete-button"
                sx={{
                  color: "error.main",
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
            </>)}
          </Box>
        ),
      } satisfies GridColDef<StudentDto>] : []),
    ];

  const filtersActive =
    dept !== "all" || year !== "all" || search.trim() !== "";
  const resetFilters = () => {
    setDept("all");
    setYear("all");
    setSearch("");
    firstPage();
  };

  if (loadStatus === "idle" || (loadStatus === "loading" && students.length === 0)) return <PageSkeleton filter={{ fields: 2 }} variant="list" kpis={4} />;

  return (
    <>
    <StudentImportDialog open={importDialogOpen} onClose={() => setImportDialogOpen(false)} onImported={() => { resetFilters(); void reload(); }} />
    <Stack spacing={3}>
      <PageHeader
        testId="students-header"
        eyebrow="ข้อมูลวิชาการ"
        icon={PeopleIcon}
        gradientTo={ACCENT.violet}
        title="นักศึกษา"
        description="ข้อมูลจากตาราง students — ผูกบัญชีผู้ใช้ สาขา รหัสนักศึกษา และปีที่เข้าศึกษา"
        actions={canManage ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: "stretch", width: { xs: "100%", sm: "auto" }, "& > *, & button": { width: { xs: "100%", sm: "auto" } } }}>
          <Button variant="outlined" color="#ffffff" startIcon={DownloadIcon} data-testid="students-download-template-button" onClick={() => downloadStudentTemplate().catch((cause: unknown) => alert.error('ดาวน์โหลดเทมเพลตไม่สำเร็จ', cause instanceof Error ? cause.message : String(cause)))}>โหลดเทมเพลต</Button>
          <Button variant="outlined" color="#ffffff" startIcon={UploadIcon} data-testid="students-import-button" onClick={() => setImportDialogOpen(true)}>นำเข้านักศึกษา</Button>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd} data-testid="students-add-button">
            เพิ่มนักศึกษา
          </Button>
          </Stack>
        ) : undefined}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="students-total-kpi"
            label="นักศึกษาทั้งหมด"
            value={summary.total}
            icon={PeopleIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="students-departments-kpi"
            label="สาขาที่มีนักศึกษา"
            value={summary.departments}
            icon={AccountTreeIcon}
            color={ACCENT.blue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="students-grouped-kpi"
            label="สังกัดกลุ่มแล้ว"
            value={summary.grouped}
            icon={GroupsIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="students-ungrouped-kpi"
            label="ยังไม่มีกลุ่ม"
            value={summary.ungrouped}
            icon={PersonOffIcon}
            color={ACCENT.amber}
          />
        </Grid>
      </Grid>

      <FilterBar
        testId="students"
        search={{
          value: search,
          onChange: setSearch,
          placeholder: "ค้นหารหัส หรือชื่อนักศึกษา…",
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
              ...DEPARTMENTS.map((d) => ({ value: d.id, label: d.name })),
            ],
          },
          {
            key: "year",
            label: "ปีที่เข้าศึกษา",
            value: year,
            onChange: withFirstPage(setYear),
            minWidth: 150,
            options: [
              { value: "all", label: "ทุกปี" },
              ...ENROLL_YEARS.map((y) => ({ value: y, label: `พ.ศ. ${toBeYear(Number(y))}` })),
            ],
          },
        ]}
        onReset={resetFilters}
        active={filtersActive}
      />

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        {loadError && (
          <ToastMessage message={loadError} />
        )}
        <DataTable<StudentDto>
          testId="students-table"
          rows={students}
          columns={columns}
          getRowId={(row) => row.id}
          onRowClick={({ row }) => router.push(`/academic-data/students/view/${encodeURIComponent(row.id)}`)}
          loading={loadStatus === "loading"}
          rowCount={totalCount}
          paginationMode="server"
          paginationModel={pagination}
          onPaginationModelChange={setPagination}
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={(model) => { setSortModel(model); firstPage(); }}
          columnHeaderHeight={64}
          rowHeight={64}
          noRowsLabel={filtersActive ? "ไม่พบนักศึกษาที่ตรงกับเงื่อนไขการค้นหา" : "ยังไม่มีข้อมูลนักศึกษา"}
          noRowsActions={canManage ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="students-empty-add-button" onClick={openAdd}>เพิ่มนักศึกษา</Button> : undefined}
        />
      </Card>

    </Stack>
    </>
  );
}
