"use client";

import * as React from "react";
import {
  Avatar,
  Box,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  IconButton,
  MenuItem,
  OutlinedInput,
  Select,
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
import {
  DEPARTMENTS,
  GROUPS,
  STUDENTS,
  departmentName,
  type Student,
} from "@/data/academicData";

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

const ENROLL_YEARS = Array.from(new Set(STUDENTS.map((s) => s.enrollYear)))
  .sort()
  .reverse();
const groupsOfStudent = (studentId: string) =>
  GROUPS.filter((g) => g.memberIds.includes(studentId));

type StudentInput = Omit<Student, "id">;
const EMPTY: StudentInput = {
  code: "",
  name: "",
  departmentId: DEPARTMENTS[0].id,
  enrollYear: ENROLL_YEARS[0] ?? "2569",
};

const labelSx = {
  mb: 0.75,
  color: "text.primary",
  "&.Mui-focused": { color: "text.primary" },
  "& .MuiFormLabel-asterisk": { color: "error.main" },
} as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

/** กล่องเพิ่ม/แก้ไขนักศึกษา — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial` */
function StudentFormDialog({
  open,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: StudentInput;
  onClose: () => void;
  onSubmit: (input: StudentInput) => void;
}) {
  const initialForm = initial ?? EMPTY;
  const [form, setForm] = React.useState<StudentInput>(initialForm);
  const [touched, setTouched] = React.useState(false);

  const codeError = touched && !form.code.trim();
  const nameError = touched && !form.name.trim();
  const isDirty =
    form.code !== initialForm.code ||
    form.name !== initialForm.name ||
    form.departmentId !== initialForm.departmentId ||
    form.enrollYear !== initialForm.enrollYear;

  const close = async () => {
    const stay = await alert.confirm(
      "ออกจากหน้าต่างนี้?",
      isDirty
        ? "การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป"
        : "ต้องการปิดหน้าต่างนี้ใช่หรือไม่",
      { confirmText: "อยู่ต่อ", cancelText: "ออก", dismissible: false },
    );
    if (!stay) onClose();
  };

  const submit = () => {
    setTouched(true);
    if (form.code.trim() && form.name.trim()) {
      onSubmit({ ...form, code: form.code.trim(), name: form.name.trim() });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      sx={{ "& .MuiDialog-paper": { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
          <Avatar
            variant="rounded"
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: alpha(ACCENT.violet, 0.12),
              color: ACCENT.violet,
            }}
          >
            <PeopleIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {initial ? "แก้ไขนักศึกษา" : "เพิ่มนักศึกษา"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {initial
                ? "ปรับปรุงข้อมูลประจำตัวและสาขาของนักศึกษา"
                : "กรอกข้อมูลเพื่อเพิ่มนักศึกษาเข้าสู่ระบบ"}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <FormControl fullWidth required error={codeError}>
              <FormLabel sx={labelSx}>รหัสนักศึกษา</FormLabel>
              <OutlinedInput
                value={form.code}
                onChange={(e) =>
                  setForm((p) => ({ ...p, code: e.target.value }))
                }
                placeholder="เช่น 67010001"
                autoFocus
              />
              <FormHelperText sx={helperSx}>
                {codeError ? "กรุณากรอกรหัสนักศึกษา" : "รหัสประจำตัวนักศึกษา"}
              </FormHelperText>
            </FormControl>
            <FormControl fullWidth sx={{ maxWidth: { sm: 160 } }}>
              <FormLabel sx={labelSx}>ปีที่เข้าศึกษา</FormLabel>
              <Select
                value={form.enrollYear}
                onChange={(e) =>
                  setForm((p) => ({ ...p, enrollYear: e.target.value }))
                }
                input={<OutlinedInput />}
              >
                {ENROLL_YEARS.map((y) => (
                  <MenuItem key={y} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText sx={helperSx}>ปีการศึกษา พ.ศ.</FormHelperText>
            </FormControl>
          </Stack>
          <FormControl fullWidth required error={nameError}>
            <FormLabel sx={labelSx}>ชื่อ-นามสกุล</FormLabel>
            <OutlinedInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="เช่น สมชาย ใจดี"
            />
            <FormHelperText sx={helperSx}>
              {nameError ? "กรุณากรอกชื่อ-นามสกุล" : "ชื่อสำหรับแสดงในระบบ"}
            </FormHelperText>
          </FormControl>
          <FormControl fullWidth>
            <FormLabel sx={labelSx}>สาขา</FormLabel>
            <Select
              value={form.departmentId}
              onChange={(e) =>
                setForm((p) => ({ ...p, departmentId: e.target.value }))
              }
              input={<OutlinedInput />}
            >
              {DEPARTMENTS.map((d) => (
                <MenuItem key={d.id} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </Select>
            <FormHelperText sx={helperSx}>
              เลือกสาขาที่นักศึกษาสังกัด
            </FormHelperText>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.25 }}>
        <Button variant="solid" color={ACCENT.red} onClick={close}>
          ยกเลิก
        </Button>
        <Button variant="solid" color={ACCENT.green} onClick={submit}>
          บันทึก
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function StudentsPage() {
  const [students, setStudents] = React.useState<Student[]>(STUDENTS);
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");
  const [year, setYear] = React.useState("all");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Student | null>(null);
  const [formKey, setFormKey] = React.useState(0);

  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        (dept === "all" || s.departmentId === dept) &&
        (year === "all" || s.enrollYear === year) &&
        (q === "" ||
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q)),
    );
  }, [students, search, dept, year]);

  const summary = React.useMemo(() => {
    const groupedIds = new Set(GROUPS.flatMap((g) => g.memberIds));
    return {
      total: students.length,
      departments: new Set(students.map((s) => s.departmentId)).size,
      grouped: students.filter((s) => groupedIds.has(s.id)).length,
      ungrouped: students.filter((s) => !groupedIds.has(s.id)).length,
    };
  }, [students]);

  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };
  const openEdit = (student: Student) => {
    setEditing(student);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const handleSubmit = (input: StudentInput) => {
    setStudents((prev) =>
      editing
        ? prev.map((s) => (s.id === editing.id ? { ...s, ...input } : s))
        : [...prev, { ...input, id: `st-${Date.now()}` }],
    );
    setDialogOpen(false);
  };

  const handleDelete = async (student: Student) => {
    if (
      !(await alert.confirm(
        "ลบนักศึกษา?",
        `ลบ “${student.name}” (${student.code}) ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        {
          confirmText: "ลบ",
          cancelText: "ยกเลิก",
          danger: true,
          icon: "warning",
        },
      ))
    )
      return;
    setStudents((previous) =>
      previous.filter((item) => item.id !== student.id),
    );
    await alert.success("ลบแล้ว", `ลบนักศึกษา “${student.name}” เรียบร้อย`);
  };

  const columns = React.useMemo<GridColDef<Student>[]>(
    () => [
      {
        field: "sequence",
        headerName: "ลำดับ",
        width: 76,
        sortable: false,
        filterable: false,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<Student>) =>
          params.api.getRowIndexRelativeToVisibleRows(params.id) + 1,
      },
      {
        field: "name",
        headerName: "นักศึกษา",
        flex: 1.5,
        minWidth: 260,
        renderCell: (params: GridRenderCellParams<Student>) => (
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
                sx={{ fontWeight: 600, lineHeight: 1.3 }}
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
                {params.row.code}
              </Typography>
            </Box>
          </Box>
        ),
      },
      {
        field: "departmentId",
        headerName: "สาขา",
        flex: 1,
        minWidth: 170,
        valueGetter: (_, row) => departmentName(row.departmentId),
      },
      {
        field: "enrollYear",
        headerName: "ปีที่เข้า",
        width: 120,
        align: "center",
        headerAlign: "center",
      },
      {
        field: "groups",
        headerName: "สังกัดกลุ่ม",
        width: 150,
        sortable: false,
        renderCell: (params: GridRenderCellParams<Student>) => {
          const groups = groupsOfStudent(params.row.id);
          return groups.length === 0 ? (
            <Chip
              size="sm"
              variant="plain"
              color={ACCENT.gray}
              label="ยังไม่มีกลุ่ม"
            />
          ) : (
            <Chip
              size="sm"
              variant="plain"
              icon={GroupsIcon}
              color={ACCENT.violet}
              label={`${groups.length} กลุ่ม`}
            />
          );
        },
      },
      {
        field: "actions",
        headerName: "จัดการ",
        width: 100,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<Student>) => (
          <Box
            sx={{
              display: "flex",
              width: "100%",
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
    ],
    [],
  );

  const filtersActive =
    dept !== "all" || year !== "all" || search.trim() !== "";
  const resetFilters = () => {
    setDept("all");
    setYear("all");
    setSearch("");
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="นักศึกษา"
        description="ข้อมูลจากตาราง students — ผูกบัญชีผู้ใช้ ภาควิชา รหัสนักศึกษา และปีที่เข้าศึกษา"
        actions={
          <Button variant="solid" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มนักศึกษา
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาทั้งหมด"
            value={summary.total}
            icon={PeopleIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="สาขาที่มีนักศึกษา"
            value={summary.departments}
            icon={AccountTreeIcon}
            color={ACCENT.blue}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="สังกัดกลุ่มแล้ว"
            value={summary.grouped}
            icon={GroupsIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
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
        <DataGrid<Student>
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          columnHeaderHeight={64}
          rowHeight={64}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
            sorting: { sortModel: [{ field: "name", sort: "asc" }] },
          }}
          sx={(theme) => ({
            border: "none",
            minHeight: 440,
            "& .MuiDataGrid-cell": { borderBottom: "none" },
            "& .MuiDataGrid-columnHeaders": { borderBottom: "none" },
            "& .MuiDataGrid-footerContainer": { borderTop: "none" },
            "& .MuiDataGrid-columnHeader": {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              color: theme.palette.primary.main,
            },
            "& .MuiDataGrid-row": { transition: "background-color .15s ease" },
            "& .MuiDataGrid-row:hover": {
              backgroundColor: alpha(theme.palette.primary.main, 0.035),
            },
          })}
        />
      </Card>

      <StudentFormDialog
        key={formKey}
        open={dialogOpen}
        initial={
          editing
            ? {
                code: editing.code,
                name: editing.name,
                departmentId: editing.departmentId,
                enrollYear: editing.enrollYear,
              }
            : undefined
        }
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />
    </Stack>
  );
}
