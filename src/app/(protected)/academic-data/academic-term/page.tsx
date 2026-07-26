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
import SchoolIcon from "@mui/icons-material/SchoolOutlined";
import DateRangeIcon from "@mui/icons-material/DateRangeOutlined";
import EventAvailableIcon from "@mui/icons-material/EventAvailableOutlined";
import PageHeader from "@/components/common/PageHeader";
import FilterBar from "@/components/common/FilterBar";
import KpiCard from "@/components/common/KpiCard";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import {
  ACADEMIC_YEARS,
  type AcademicYear,
  type Semester,
} from "@/data/academicData";

const TODAY = new Date().toISOString().slice(0, 10);

interface SemesterDraft {
  label: string;
  start: string;
  end: string;
}

interface TermRow {
  id: string;
  year: string;
  semester: Semester | null;
}

const EMPTY_SEMESTER: SemesterDraft = {
  label: "ภาคเรียนที่ 1",
  start: "",
  end: "",
};

const labelSx = {
  mb: 0.75,
  color: "text.primary",
  "&.Mui-focused": { color: "text.primary" },
  "& .MuiFormLabel-asterisk": { color: "error.main" },
} as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

function YearFormDialog({
  open,
  initial,
  existingYears,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: string;
  existingYears: string[];
  onClose: () => void;
  onSubmit: (year: string) => void;
}) {
  const [year, setYear] = React.useState(initial ?? "");
  const [touched, setTouched] = React.useState(false);
  const value = year.trim();
  const duplicate =
    touched &&
    value !== "" &&
    value !== initial &&
    existingYears.includes(value);
  const error = touched && (value === "" || duplicate);
  const isDirty = year !== (initial ?? "");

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
    if (value && !duplicate) onSubmit(value);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="xs"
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
            <SchoolIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {initial ? "แก้ไขปีการศึกษา" : "เพิ่มปีการศึกษา"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {initial
                ? "ปรับปรุงข้อมูลปีการศึกษา"
                : "สร้างปีการศึกษาสำหรับกำหนดภาคเรียน"}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        <FormControl fullWidth required error={error} sx={{ mt: 1 }}>
          <FormLabel sx={labelSx}>ปีการศึกษา (พ.ศ.)</FormLabel>
          <OutlinedInput
            value={year}
            onChange={(event) => setYear(event.target.value)}
            placeholder="เช่น 2570"
            autoFocus
          />
          <FormHelperText sx={helperSx}>
            {error
              ? duplicate
                ? "มีปีการศึกษานี้อยู่แล้ว"
                : "กรุณากรอกปีการศึกษา"
              : "ระบุปีการศึกษาตามปฏิทิน พ.ศ."}
          </FormHelperText>
        </FormControl>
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

function SemesterFormDialog({
  open,
  year,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  year: string;
  initial?: SemesterDraft;
  onClose: () => void;
  onSubmit: (draft: SemesterDraft) => void;
}) {
  const initialForm = initial ?? EMPTY_SEMESTER;
  const [form, setForm] = React.useState<SemesterDraft>(initialForm);
  const [touched, setTouched] = React.useState(false);
  const rangeError =
    touched && form.start !== "" && form.end !== "" && form.end < form.start;
  const isDirty =
    form.label !== initialForm.label ||
    form.start !== initialForm.start ||
    form.end !== initialForm.end;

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
    if (form.label && form.start && form.end && !rangeError) onSubmit(form);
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
              bgcolor: alpha(ACCENT.green, 0.12),
              color: ACCENT.green,
            }}
          >
            <DateRangeIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {initial ? "แก้ไขภาคเรียน" : "เพิ่มภาคเรียน"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              กำหนดช่วงเวลาของปีการศึกษา {year}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <FormControl fullWidth required error={touched && !form.label}>
            <FormLabel sx={labelSx}>ภาคเรียน</FormLabel>
            <Select
              value={form.label}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  label: event.target.value,
                }))
              }
              input={<OutlinedInput />}
            >
              <MenuItem value="ภาคเรียนที่ 1">ภาคเรียนที่ 1</MenuItem>
              <MenuItem value="ภาคเรียนที่ 2">ภาคเรียนที่ 2</MenuItem>
              <MenuItem value="ภาคฤดูร้อน">ภาคฤดูร้อน</MenuItem>
            </Select>
            <FormHelperText sx={helperSx}>
              {touched && !form.label
                ? "กรุณาเลือกภาคเรียน"
                : "เลือกช่วงภาคเรียน"}
            </FormHelperText>
          </FormControl>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <FormControl fullWidth required error={touched && !form.start}>
              <FormLabel sx={labelSx}>วันเริ่ม</FormLabel>
              <OutlinedInput
                type="date"
                value={form.start}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    start: event.target.value,
                  }))
                }
              />
              <FormHelperText sx={helperSx}>
                {touched && !form.start ? "เลือกวันเริ่ม" : "รูปแบบ YYYY-MM-DD"}
              </FormHelperText>
            </FormControl>
            <FormControl
              fullWidth
              required
              error={(touched && !form.end) || rangeError}
            >
              <FormLabel sx={labelSx}>วันสิ้นสุด</FormLabel>
              <OutlinedInput
                type="date"
                value={form.end}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    end: event.target.value,
                  }))
                }
              />
              <FormHelperText sx={helperSx}>
                {touched && !form.end
                  ? "เลือกวันสิ้นสุด"
                  : rangeError
                    ? "ต้องไม่ก่อนวันเริ่ม"
                    : "รูปแบบ YYYY-MM-DD"}
              </FormHelperText>
            </FormControl>
          </Stack>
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

export default function AcademicTermPage() {
  const [years, setYears] = React.useState<AcademicYear[]>(ACADEMIC_YEARS);
  const [yearFilter, setYearFilter] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [yearDialog, setYearDialog] = React.useState<{
    open: boolean;
    editing?: string;
  }>({ open: false });
  const [semesterDialog, setSemesterDialog] = React.useState<{
    open: boolean;
    year: string;
    editing?: Semester;
  }>({ open: false, year: "" });

  const rows = React.useMemo<TermRow[]>(() => {
    const query = search.trim().toLowerCase();
    return years
      .flatMap((academicYear) => {
        const semesters = academicYear.semesters.length
          ? academicYear.semesters
          : [null];
        return semesters.map((semester) => ({
          id: semester?.id ?? `year-${academicYear.year}`,
          year: academicYear.year,
          semester,
        }));
      })
      .filter(
        (row) =>
          (yearFilter === "all" || row.year === yearFilter) &&
          (!query ||
            row.year.includes(query) ||
            row.semester?.label.toLowerCase().includes(query)),
      );
  }, [years, yearFilter, search]);

  const selectedYear =
    yearFilter === "all"
      ? null
      : (years.find((year) => year.year === yearFilter) ?? null);
  const defaultYear = selectedYear?.year ?? years[0]?.year ?? "";
  const summary = React.useMemo(() => {
    const totalSemesters = years.reduce(
      (sum, year) => sum + year.semesters.length,
      0,
    );
    const noSemesterYears = years.filter(
      (year) => year.semesters.length === 0,
    ).length;
    return {
      years: years.length,
      semesters: totalSemesters,
      noSemesterYears,
      latestYear: years[0]?.year ?? "—",
    };
  }, [years]);

  const openAddYear = () => setYearDialog({ open: true });
  const openEditYear = () =>
    selectedYear && setYearDialog({ open: true, editing: selectedYear.year });
  const openAddSemester = () => {
    if (defaultYear) setSemesterDialog({ open: true, year: defaultYear });
  };
  const openEditSemester = (year: string, semester: Semester) =>
    setSemesterDialog({ open: true, year, editing: semester });

  const saveYear = (value: string) => {
    const editing = yearDialog.editing;
    setYears((previous) =>
      editing
        ? previous.map((year) =>
            year.year === editing ? { ...year, year: value } : year,
          )
        : [...previous, { year: value, semesters: [] }].sort((a, b) =>
            b.year.localeCompare(a.year),
          ),
    );
    if (editing === yearFilter) setYearFilter(value);
    setYearDialog({ open: false });
    void alert.success(
      editing ? "บันทึกการแก้ไขแล้ว" : "เพิ่มปีการศึกษาแล้ว",
      `ปีการศึกษา ${value} เรียบร้อย`,
    );
  };

  const saveSemester = (draft: SemesterDraft) => {
    const { year, editing } = semesterDialog;
    setYears((previous) =>
      previous.map((academicYear) => {
        if (academicYear.year !== year) return academicYear;
        const semester = editing
          ? null
          : {
              id: `semester-${Date.now()}`,
              label: draft.label,
              start: draft.start,
              end: draft.end,
            };
        return {
          ...academicYear,
          semesters: editing
            ? academicYear.semesters.map((item) =>
                item.id === editing.id ? { ...item, ...draft } : item,
              )
            : [...academicYear.semesters, semester!].sort((a, b) =>
                a.start.localeCompare(b.start),
              ),
        };
      }),
    );
    setSemesterDialog({ open: false, year: "" });
    void alert.success(
      editing ? "บันทึกการแก้ไขแล้ว" : "เพิ่มภาคเรียนแล้ว",
      `${draft.label} ปีการศึกษา ${year} เรียบร้อย`,
    );
  };

  const deleteSemester = async (year: string, semester: Semester) => {
    if (
      !(await alert.confirm(
        "ลบภาคเรียน",
        `ลบ “${semester.label}” ปีการศึกษา ${year} ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
      ))
    )
      return;
    setYears((previous) =>
      previous.map((academicYear) =>
        academicYear.year === year
          ? {
              ...academicYear,
              semesters: academicYear.semesters.filter(
                (item) => item.id !== semester.id,
              ),
            }
          : academicYear,
      ),
    );
    await alert.success("ลบแล้ว", `ลบ “${semester.label}” เรียบร้อย`);
  };

  const deleteYear = async () => {
    if (!selectedYear) return;
    const count = selectedYear.semesters.length;
    if (
      !(await alert.confirm(
        "ลบปีการศึกษา",
        `ลบปีการศึกษา ${selectedYear.year}${count ? ` พร้อมภาคเรียน ${count} รายการ` : ""} ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
      ))
    )
      return;
    setYears((previous) =>
      previous.filter((year) => year.year !== selectedYear.year),
    );
    setYearFilter("all");
    await alert.success(
      "ลบแล้ว",
      `ลบปีการศึกษา ${selectedYear.year} เรียบร้อย`,
    );
  };

  const columns = React.useMemo<GridColDef<TermRow>[]>(
    () => [
      {
        field: "order",
        headerName: "ลำดับ",
        width: 72,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<TermRow>) => (
          <Stack
            sx={{
              height: "100%",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Typography
              variant="body2"
              color="text.disabled"
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              {params.api.getRowIndexRelativeToVisibleRows(params.id) + 1}
            </Typography>
          </Stack>
        ),
      },
      {
        field: "year",
        headerName: "ปีการศึกษา",
        width: 150,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<TermRow>) => (
          <Stack
            sx={{
              height: "100%",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Chip
              size="sm"
              variant="plain"
              icon={SchoolIcon}
              color={ACCENT.violet}
              label={params.row.year}
            />
          </Stack>
        ),
      },
      {
        field: "semester",
        headerName: "ภาคเรียน",
        flex: 1,
        minWidth: 220,
        valueGetter: (_value, row) => row.semester?.label ?? "—",
        renderCell: (params: GridRenderCellParams<TermRow>) => {
          const semester = params.row.semester;
          const expired = Boolean(semester && semester.end < TODAY);
          return semester ? (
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
                  borderRadius: 1.5,
                  bgcolor: alpha(expired ? ACCENT.red : ACCENT.green, 0.12),
                  color: expired ? ACCENT.red : ACCENT.green,
                }}
              >
                <DateRangeIcon sx={{ fontSize: 18 }} />
              </Avatar>
              <Typography variant="body2" sx={{ fontWeight: 650 }}>
                {semester.label}
              </Typography>
            </Stack>
          ) : (
            <Stack sx={{ height: "100%", justifyContent: "center" }}>
              <Chip
                size="sm"
                variant="plain"
                color={ACCENT.gray}
                label="ยังไม่มีภาคเรียน"
              />
            </Stack>
          );
        },
      },
      {
        field: "start",
        headerName: "วันเริ่ม",
        width: 160,
        valueGetter: (_value, row) => row.semester?.start ?? "",
        renderCell: (params: GridRenderCellParams<TermRow>) => (
          <Stack sx={{ height: "100%", justifyContent: "center" }}>
            <Typography
              variant="body2"
              color={params.row.semester ? "text.primary" : "text.disabled"}
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              {params.row.semester?.start ?? "—"}
            </Typography>
          </Stack>
        ),
      },
      {
        field: "end",
        headerName: "วันสิ้นสุด",
        width: 160,
        valueGetter: (_value, row) => row.semester?.end ?? "",
        renderCell: (params: GridRenderCellParams<TermRow>) => {
          const end = params.row.semester?.end;
          return (
            <Stack sx={{ height: "100%", justifyContent: "center" }}>
              <Typography
                variant="body2"
                color={end ? "text.primary" : "text.disabled"}
                sx={{ fontVariantNumeric: "tabular-nums" }}
              >
                {end ?? "—"}
              </Typography>
            </Stack>
          );
        },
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
        renderCell: (params: GridRenderCellParams<TermRow>) =>
          params.row.semester ? (
            <Stack
              direction="row"
              spacing={0.25}
              sx={{
                height: "100%",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Tooltip title="แก้ไขภาคเรียน">
                <IconButton
                  size="small"
                  onClick={() =>
                    openEditSemester(params.row.year, params.row.semester!)
                  }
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
              <Tooltip title="ลบภาคเรียน">
                <IconButton
                  size="small"
                  onClick={() =>
                    deleteSemester(params.row.year, params.row.semester!)
                  }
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
          ) : null,
      },
    ],
    [],
  );

  return (
    <Stack spacing={3}>
      <PageHeader
        title="ปีการศึกษา / ภาคเรียน"
        description="จัดการข้อมูล academic_years และ semesters สำหรับใช้เป็นข้อมูลอ้างอิงของระบบ"
        actions={
          <Button variant="solid" startIcon={AddIcon} onClick={openAddYear}>
            เพิ่มปีการศึกษา
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ปีการศึกษาทั้งหมด"
            value={summary.years}
            icon={SchoolIcon}
            color={ACCENT.violet}
            caption="ข้อมูลที่จัดเก็บในระบบ"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ภาคเรียนทั้งหมด"
            value={summary.semesters}
            icon={DateRangeIcon}
            color={ACCENT.green}
            caption="ครบทุกปีการศึกษา"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ปีที่ยังไม่มีภาคเรียน"
            value={summary.noSemesterYears}
            icon={EventAvailableIcon}
            color={ACCENT.amber}
            caption="รอเพิ่มข้อมูลภาคเรียน"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ปีการศึกษาล่าสุด"
            value={summary.latestYear}
            icon={SchoolIcon}
            color={ACCENT.blue}
            caption="ปีล่าสุดในรายการ"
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
            รายการภาคเรียน {rows.length} รายการ
          </Typography>
          <FilterBar
            disableCard
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "ค้นหาปีการศึกษา หรือภาคเรียน…",
              minWidth: 260,
            }}
            filters={[
              {
                key: "year",
                label: "ปีการศึกษา",
                value: yearFilter,
                onChange: setYearFilter,
                minWidth: 160,
                options: [
                  { value: "all", label: "ทุกปีการศึกษา" },
                  ...years.map((year) => ({
                    value: year.year,
                    label: year.year,
                  })),
                ],
              },
            ]}
            active={search !== "" || yearFilter !== "all"}
            onReset={() => {
              setSearch("");
              setYearFilter("all");
            }}
          />
        </Box>

        <Stack
          direction={{ xs: "column-reverse", sm: "row" }}
          spacing={1}
          sx={{ justifyContent: "flex-end", mb: 1.5 }}
        >
          {selectedYear && (
            <>
              <Button
                variant="solid"
                color={ACCENT.amber}
                startIcon={EditIcon}
                onClick={openEditYear}
              >
                แก้ไขปีการศึกษา
              </Button>
              <Button
                variant="solid"
                color={ACCENT.red}
                startIcon={DeleteIcon}
                onClick={deleteYear}
              >
                ลบปีการศึกษา
              </Button>
            </>
          )}
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={AddIcon}
            onClick={openAddSemester}
            disabled={!defaultYear}
          >
            เพิ่มภาคเรียน
          </Button>
        </Stack>

        <DataGrid<TermRow>
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          columnHeaderHeight={64}
          rowHeight={64}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
            sorting: { sortModel: [{ field: "year", sort: "desc" }] },
          }}
          localeText={{ noRowsLabel: "ไม่พบภาคเรียน" }}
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

      <YearFormDialog
        key={`year-${yearDialog.editing ?? "new"}`}
        open={yearDialog.open}
        initial={yearDialog.editing}
        existingYears={years.map((year) => year.year)}
        onClose={() => setYearDialog({ open: false })}
        onSubmit={saveYear}
      />
      <SemesterFormDialog
        key={`semester-${semesterDialog.editing?.id ?? "new"}-${semesterDialog.year}`}
        open={semesterDialog.open}
        year={semesterDialog.year}
        initial={
          semesterDialog.editing
            ? {
                label: semesterDialog.editing.label,
                start: semesterDialog.editing.start,
                end: semesterDialog.editing.end,
              }
            : undefined
        }
        onClose={() => setSemesterDialog({ open: false, year: "" })}
        onSubmit={saveSemester}
      />
    </Stack>
  );
}
