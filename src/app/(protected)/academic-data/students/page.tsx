"use client";

import VisibilityIcon from '@mui/icons-material/VisibilityOutlined';
import DownloadIcon from '@mui/icons-material/FileDownloadOutlined';
import UploadIcon from '@mui/icons-material/UploadFileOutlined';
import { downloadStudentTemplate } from '@/utils/studentImport';
import StudentImportDialog from '@/components/academic-data/StudentImportDialog';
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
import { alpha } from "@mui/material/styles";
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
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
import { dataGridSx } from "@/theme/dataGrid";
import type { StudentDto } from "@/models";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  deleteStudent,
  fetchStudents,
  selectStudentError,
  selectStudents,
  selectStudentsStatus,
} from "@/redux/slices/studentSlice";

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
  const students = useAppSelector(selectStudents);
  const loadStatus = useAppSelector(selectStudentsStatus);
  const loadError = useAppSelector(selectStudentError);
  const router = useRouter();
  React.useEffect(() => {
    void dispatch(fetchStudents());
  }, [dispatch]);
  // ตัวเลือกสาขาในตัวกรอง — เอาเฉพาะสาขาที่มีนักศึกษาอยู่จริง
  const DEPARTMENTS = React.useMemo(
    () =>
      Array.from(
        new Map(students.map((s) => [s.department.id, s.department])).values(),
      ).sort((a, b) => a.name.localeCompare(b.name, "th")),
    [students],
  );
  const ENROLL_YEARS = Array.from(new Set(students.map((student) => String(student.admission_year)))).sort().reverse();
  // กลุ่มมากับนักศึกษาจาก GET /students (แหล่งเดียวกับหน้า กลุ่ม / ทีม) — โหลดใหม่ทุกครั้งที่เปิดหน้านี้
  const groupsOfStudent = (student: StudentDto) => student.groups;
  const groupCountOf = (student: StudentDto) => new Set(student.groups.map((group) => group.id)).size;
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");
  const [year, setYear] = React.useState("all");
  const [importDialogOpen, setImportDialogOpen] = React.useState(false);



  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        (dept === "all" || s.department.id === dept) &&
        (year === "all" || String(s.admission_year) === year) &&
        (q === "" ||
          s.student_code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q)),
    );
  }, [students, search, dept, year]);

  const summary = React.useMemo(() => {
    const grouped = students.filter((s) => s.groups.length > 0).length;
    return {
      total: students.length,
      departments: new Set(students.map((s) => s.department.id)).size,
      grouped,
      ungrouped: students.length - grouped,
    };
  }, [students]);

  const openAdd = () => router.push('/academic-data/students/add');
  const openEdit = (item: StudentDto) => router.push(`/academic-data/students/edit/${encodeURIComponent(item.id)}`);

  const handleDelete = async (student: StudentDto) => {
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
      await dispatch(deleteStudent(student.id)).unwrap();
    } catch (message) {
      await alert.error("ลบไม่สำเร็จ", String(message));
      return;
    }
    await alert.success("ลบแล้ว", `ลบนักศึกษา “${student.name}” เรียบร้อย`);
  };

  const columns: GridColDef<StudentDto>[] = [
      {
        field: "sequence",
        headerName: "ลำดับ",
        width: 76,
        sortable: false,
        filterable: false,
        align: "center",
        headerAlign: "center",
        // ลำดับต่อเนื่องข้ามหน้า (หน้า 2 เริ่มที่ 11 เมื่อแสดงหน้าละ 10) — index ของ DataGrid นับใหม่ทุกหน้า
        renderCell: (params: GridRenderCellParams<StudentDto>) => {
          const { page, pageSize } = params.api.state.pagination.paginationModel;
          return page * pageSize + params.api.getRowIndexRelativeToVisibleRows(params.id) + 1;
        },
      },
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
              >
                {params.row.name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ lineHeight: 1.3 }}
                noWrap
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
        headerName: "ปีที่เข้า (ค.ศ.)",
        width: 140,
        align: "center",
        headerAlign: "center",
      },
      {
        field: "groups",
        headerName: "สังกัดกลุ่ม",
        width: 150,
        sortable: false,
        renderCell: (params: GridRenderCellParams<StudentDto>) => {
          const groups = groupsOfStudent(params.row);
          return groups.length === 0 ? (
            <Chip
              size="sm"
              variant="plain"
              color={ACCENT.gray}
              label="ยังไม่มีกลุ่ม"
            />
          ) : (
            <Tooltip
              title={groups.map((group) => `${group.course.code} · ${group.name} (${group.role.name})`).join('\n')}
              slotProps={{ tooltip: { sx: { whiteSpace: 'pre-line' } } }}
            >
              <span>
                <Chip
                  size="sm"
                  variant="plain"
                  icon={GroupsIcon}
                  color={ACCENT.violet}
                  label={`${groupCountOf(params.row)} กลุ่ม`}
                />
              </span>
            </Tooltip>
          );
        },
      },
      {
        field: "actions",
        headerName: "จัดการ",
        width: 140,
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
          >
            <Tooltip title="ดูรายละเอียด / โปรไฟล์">
              <IconButton size="small" aria-label="ดูรายละเอียดนักศึกษา" onClick={() => router.push(`/academic-data/students/view/${encodeURIComponent(params.row.id)}`)} sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.08) } }}><VisibilityIcon fontSize="small" /></IconButton>
            </Tooltip>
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
                onClick={() => handleDelete(params.row)}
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
          </Box>
        ),
      },
    ];

  const filtersActive =
    dept !== "all" || year !== "all" || search.trim() !== "";
  const resetFilters = () => {
    setDept("all");
    setYear("all");
    setSearch("");
  };

  return (
    <>
    <StudentImportDialog open={importDialogOpen} onClose={() => setImportDialogOpen(false)} onImported={resetFilters} />
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ACADEMIC DATA"
        icon={PeopleIcon}
        gradientTo={ACCENT.violet}
        title="นักศึกษา"
        description="ข้อมูลจากตาราง students — ผูกบัญชีผู้ใช้ สาขา รหัสนักศึกษา และปีที่เข้าศึกษา"
        wrapActions
        actions={
          <>
          <Button variant="soft" color="#ffffff" startIcon={DownloadIcon} onClick={() => downloadStudentTemplate().catch((cause: unknown) => alert.error('ดาวน์โหลดเทมเพลตไม่สำเร็จ', cause instanceof Error ? cause.message : String(cause)))}>โหลดเทมเพลต</Button>
          <Button variant="soft" color="#ffffff" startIcon={UploadIcon} onClick={() => setImportDialogOpen(true)}>นำเข้านักศึกษา</Button>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มนักศึกษา
          </Button>
          </>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาทั้งหมด"
            value={summary.total}
            icon={PeopleIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="สาขาที่มีนักศึกษา"
            value={summary.departments}
            icon={AccountTreeIcon}
            color={ACCENT.blue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="สังกัดกลุ่มแล้ว"
            value={summary.grouped}
            icon={GroupsIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="ยังไม่มีกลุ่ม"
            value={summary.ungrouped}
            icon={PersonOffIcon}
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
            รายการนักศึกษา {rows.length} รายการ
          </Typography>
          <FilterBar
            align="right"
            disableCard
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
                onChange: setDept,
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
                onChange: setYear,
                minWidth: 150,
                options: [
                  { value: "all", label: "ทุกปี" },
                  ...ENROLL_YEARS.map((y) => ({ value: y, label: y })),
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
        <DataGrid<StudentDto>
          rows={rows}
          loading={loadStatus === "loading"}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          columnHeaderHeight={64}
          rowHeight={64}
          pageSizeOptions={[10, 25, 50]}
          localeText={{
            noRowsLabel: filtersActive ? "ไม่พบนักศึกษาที่ตรงกับเงื่อนไขการค้นหา" : "ยังไม่มีข้อมูลนักศึกษา",
          }}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
            sorting: { sortModel: [{ field: "name", sort: "asc" }] },
          }}
          sx={dataGridSx}
        />
      </Card>

    </Stack>
    </>
  );
}
