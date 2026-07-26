"use client";

import * as React from "react";
import {
  Avatar,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Card,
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
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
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
  EVAL_MODE_META,
  SUBJECTS,
  departmentName,
  evaluationsOfSubject,
  type EvaluationMode,
  type Subject,
} from "@/data/academicData";

type SubjectInput = Omit<Subject, "id">;
const EMPTY: SubjectInput = {
  code: "",
  name: "",
  description: "",
  departmentId: DEPARTMENTS[0].id,
  status: "published",
  evaluationMode: "individual",
};

const labelSx = {
  mb: 0.75,
  color: "text.primary",
  "&.Mui-focused": { color: "text.primary" },
  "& .MuiFormLabel-asterisk": { color: "error.main" },
} as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

/** กล่องเพิ่ม/แก้ไขวิชา — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial` */
function SubjectFormDialog({
  open,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: SubjectInput;
  onClose: () => void;
  onSubmit: (input: SubjectInput) => void;
}) {
  const initialForm = initial ?? EMPTY;
  const [form, setForm] = React.useState<SubjectInput>(initialForm);
  const [touched, setTouched] = React.useState(false);

  const codeError = touched && !form.code.trim();
  const nameError = touched && !form.name.trim();
  const isDirty =
    form.code !== initialForm.code ||
    form.name !== initialForm.name ||
    form.description !== initialForm.description ||
    form.departmentId !== initialForm.departmentId ||
    form.status !== initialForm.status ||
    form.evaluationMode !== initialForm.evaluationMode;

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
      onSubmit({
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
      });
    }
  };

  const saveDraft = async () => {
    const code = form.code.trim().toUpperCase() || `DRAFT-${Date.now()}`;
    const name = form.name.trim() || "ฉบับร่างไม่มีชื่อ";
    const confirmed = await alert.confirm(
      "ยืนยันการบันทึกฉบับร่าง?",
      `เก็บ “${name}” เป็นฉบับร่างใช่หรือไม่`,
      { confirmText: "บันทึก", cancelText: "ยกเลิก", icon: "success" },
    );
    if (confirmed) onSubmit({ ...form, code, name, status: "draft" });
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
            <MenuBookIcon />
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {initial ? "แก้ไขวิชา" : "เพิ่มวิชา"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {initial
                ? "ปรับปรุงรายละเอียดและการตั้งค่ารายวิชา"
                : "กรอกรายละเอียดเพื่อสร้างรายวิชาใหม่"}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
            <FormControl
              fullWidth
              required
              error={codeError}
              sx={{ maxWidth: { sm: 160 } }}
            >
              <FormLabel sx={labelSx}>รหัสวิชา</FormLabel>
              <OutlinedInput
                value={form.code}
                onChange={(e) =>
                  setForm((p) => ({ ...p, code: e.target.value }))
                }
                placeholder="เช่น CS101"
                autoFocus
              />
              <FormHelperText sx={helperSx}>
                {codeError ? "กรุณากรอกรหัสวิชา" : "เช่น CS101"}
              </FormHelperText>
            </FormControl>
            <FormControl fullWidth sx={{ minWidth: { sm: 190 } }}>
              <FormLabel sx={labelSx}>ประเภทการประเมิน</FormLabel>
              <Select
                value={form.evaluationMode}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    evaluationMode: e.target.value as EvaluationMode,
                  }))
                }
                input={<OutlinedInput />}
              >
                {(Object.keys(EVAL_MODE_META) as EvaluationMode[]).map(
                  (mode) => (
                    <MenuItem key={mode} value={mode}>
                      {EVAL_MODE_META[mode].label}
                    </MenuItem>
                  ),
                )}
              </Select>
              <FormHelperText sx={helperSx}>
                {EVAL_MODE_META[form.evaluationMode].description}
              </FormHelperText>
            </FormControl>
          </Stack>
          <FormControl fullWidth required error={nameError}>
            <FormLabel sx={labelSx}>ชื่อวิชา</FormLabel>
            <OutlinedInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="เช่น การเขียนโปรแกรมคอมพิวเตอร์"
            />
            <FormHelperText sx={helperSx}>
              {nameError ? "กรุณากรอกชื่อวิชา" : "ชื่อเต็มของรายวิชา"}
            </FormHelperText>
          </FormControl>
          <FormControl fullWidth>
            <FormLabel sx={labelSx}>รายละเอียด</FormLabel>
            <OutlinedInput
              value={form.description ?? ""}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="เช่น พื้นฐานการออกแบบและพัฒนาโปรแกรมคอมพิวเตอร์"
              multiline
              minRows={2}
            />
            <FormHelperText sx={helperSx}>
              คำอธิบายรายวิชา (ถ้ามี)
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
              เลือกสาขาที่รับผิดชอบรายวิชานี้
            </FormHelperText>
          </FormControl>
          <FormControl fullWidth>
            <FormLabel sx={labelSx}>สถานะ</FormLabel>
            <Select
              value={form.status}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  status: e.target.value as Subject["status"],
                }))
              }
              input={<OutlinedInput />}
            >
              <MenuItem value="published">เผยแพร่แล้ว</MenuItem>
              <MenuItem value="draft">ฉบับร่าง</MenuItem>
            </Select>
            <FormHelperText sx={helperSx}>
              กำหนดสถานะการใช้งานรายวิชา
            </FormHelperText>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.25 }}>
        <Button variant="solid" color={ACCENT.red} onClick={close}>
          ยกเลิก
        </Button>
        <Button variant="solid" color={ACCENT.slate} onClick={saveDraft}>
          บันทึกฉบับร่าง
        </Button>
        <Button variant="solid" color={ACCENT.green} onClick={submit}>
          บันทึก
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function CoursesPage() {
  const [subjects, setSubjects] = React.useState<Subject[]>(SUBJECTS);
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const [mode, setMode] = React.useState("all");

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Subject | null>(null);
  const [formKey, setFormKey] = React.useState(0);

  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects.filter(
      (s) =>
        (dept === "all" || s.departmentId === dept) &&
        (status === "all" || s.status === status) &&
        (mode === "all" || s.evaluationMode === mode) &&
        (q === "" ||
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q)),
    );
  }, [subjects, search, dept, status, mode]);

  const summary = React.useMemo(
    () => ({
      total: subjects.length,
      published: subjects.filter((s) => s.status === "published").length,
      groupMode: subjects.filter((s) => s.evaluationMode !== "individual")
        .length,
      evaluations: subjects.reduce(
        (sum, s) => sum + evaluationsOfSubject(s).length,
        0,
      ),
    }),
    [subjects],
  );

  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };
  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const handleSubmit = (input: SubjectInput) => {
    setSubjects((prev) =>
      editing
        ? prev.map((s) => (s.id === editing.id ? { ...s, ...input } : s))
        : [...prev, { ...input, id: `subj-${Date.now()}` }],
    );
    setDialogOpen(false);
  };

  const requestDelete = async (subject: Subject) => {
    if (
      !(await alert.confirm(
        "ลบรายวิชา",
        `ลบ “${subject.code} — ${subject.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
      ))
    )
      return;
    setSubjects((previous) =>
      previous.filter((item) => item.id !== subject.id),
    );
    await alert.success("ลบแล้ว", `ลบรายวิชา “${subject.code}” เรียบร้อย`);
  };

  const columns = React.useMemo<GridColDef<Subject>[]>(
    () => [
      {
        field: "sequence",
        headerName: "ลำดับ",
        width: 76,
        sortable: false,
        filterable: false,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<Subject>) =>
          params.api.getRowIndexRelativeToVisibleRows(params.id) + 1,
      },
      {
        field: "code",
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
              label={params.row.code}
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
                borderRadius: 1.5,
                bgcolor: alpha(ACCENT.violet, 0.12),
                color: ACCENT.violet,
              }}
            >
              <MenuBookIcon sx={{ fontSize: 18 }} />
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 650 }} noWrap>
                {params.row.name}
              </Typography>
              {params.row.description && (
                <Typography variant="caption" color="text.secondary" noWrap>
                  {params.row.description}
                </Typography>
              )}
            </Box>
          </Stack>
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
        field: "evaluationMode",
        headerName: "ประเภทการประเมิน",
        width: 140,
        renderCell: (params: GridRenderCellParams<Subject>) => {
          const meta = EVAL_MODE_META[params.row.evaluationMode];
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
        field: "evaluations",
        headerName: "การประเมิน",
        width: 130,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<Subject>) => {
          const n = evaluationsOfSubject(params.row).length;
          return (
            <Chip
              size="sm"
              icon={AssignmentIndIcon}
              label={`${n} รายการ`}
              color={n > 0 ? ACCENT.green : ACCENT.pink}
              variant="plain"
            />
          );
        },
      },
      {
        field: "status",
        headerName: "สถานะ",
        width: 120,
        renderCell: (params: GridRenderCellParams<Subject>) =>
          params.row.status === "published" ? (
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
              color={ACCENT.gray}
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
    ],
    [],
  );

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
    <Stack spacing={3}>
      <PageHeader
        title="รายวิชา"
        description="ข้อมูลจากตาราง courses — รหัสวิชา ชื่อวิชา ภาควิชา ประเภทการประเมิน และสถานะ"
        actions={
          <Button variant="solid" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มวิชา
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="วิชาทั้งหมด"
            value={summary.total}
            icon={MenuBookIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="เผยแพร่แล้ว"
            value={summary.published}
            icon={CheckCircleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ประเมินเป็นกลุ่ม"
            value={summary.groupMode}
            icon={GroupsIcon}
            color={ACCENT.cyan}
            caption="รวมโหมด “ได้ทั้งสองแบบ”"
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="การประเมินทั้งหมด"
            value={summary.evaluations}
            icon={AssignmentIndIcon}
            color={ACCENT.amber}
            caption="รวมทุกวิชา"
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
                  ...DEPARTMENTS.map((d) => ({ value: d.id, label: d.name })),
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
        <DataGrid<Subject>
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
            sorting: { sortModel: [{ field: "code", sort: "asc" }] },
          }}
          columnHeaderHeight={64}
          rowHeight={64}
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

      <SubjectFormDialog
        key={formKey}
        open={dialogOpen}
        initial={
          editing
            ? {
                code: editing.code,
                name: editing.name,
                description: editing.description,
                departmentId: editing.departmentId,
                status: editing.status,
                evaluationMode: editing.evaluationMode,
              }
            : undefined
        }
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />
    </Stack>
  );
}
