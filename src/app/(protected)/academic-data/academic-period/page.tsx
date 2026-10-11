"use client";

import * as React from "react";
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
import YearFormDialog from "@/components/academic-data/YearFormDialog";
import SemesterFormDialog, {
  type SemesterDraft,
} from "@/components/academic-data/SemesterFormDialog";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import { dataGridSx } from "@/theme/dataGrid";
import {
  ACADEMIC_YEARS,
  type AcademicYear,
  type Semester,
} from "@/data/academicData";

const TODAY = new Date().toISOString().slice(0, 10);

interface TermRow {
  id: string;
  year: string;
  semester: Semester | null;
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
              <Typography variant="body2">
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
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAddYear}>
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
            align="right"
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
          sx={dataGridSx}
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
