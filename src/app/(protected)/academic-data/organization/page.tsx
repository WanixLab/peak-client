"use client";

import * as React from "react";
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Collapse,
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
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import BusinessIcon from "@mui/icons-material/Business";
import GroupsIcon from "@mui/icons-material/Groups";
import PeopleIcon from "@mui/icons-material/People";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import {
  ORGANIZATION,
  STUDENTS,
  SUBJECTS,
  flattenOrg,
  type OrgUnit,
} from "@/data/academicData";

const studentCount = (departmentId: string) =>
  STUDENTS.filter((s) => s.departmentId === departmentId).length;
const subjectCount = (departmentId: string) =>
  SUBJECTS.filter((s) => s.departmentId === departmentId).length;

const countStudents = (unit: OrgUnit): number =>
  (unit.kind === "department" ? studentCount(unit.id) : 0) +
  (unit.children?.reduce((sum, c) => sum + countStudents(c), 0) ?? 0);

// --- ยูทิลปรับต้นไม้แบบ immutable (คณะ → สาขา) --------------------------------

/** ใส่ node ใหม่ — ถ้ามี parentId จะเพิ่มเป็นลูกของ parent นั้น ไม่งั้นเพิ่มเป็นคณะระดับบน */
const insertNode = (
  tree: OrgUnit[],
  node: OrgUnit,
  parentId?: string,
): OrgUnit[] => {
  if (!parentId) return [...tree, node];
  return tree.map((u) =>
    u.id === parentId
      ? { ...u, children: [...(u.children ?? []), node] }
      : u.children
        ? { ...u, children: insertNode(u.children, node, parentId) }
        : u,
  );
};

/** อัปเดตฟิลด์ของ node ตาม id */
const updateNode = (
  tree: OrgUnit[],
  id: string,
  patch: Partial<OrgUnit>,
): OrgUnit[] =>
  tree.map((u) =>
    u.id === id
      ? { ...u, ...patch }
      : u.children
        ? { ...u, children: updateNode(u.children, id, patch) }
        : u,
  );

/** ลบ node ตาม id (พร้อมลูกทั้งหมด) */
const removeNode = (tree: OrgUnit[], id: string): OrgUnit[] =>
  tree
    .filter((u) => u.id !== id)
    .map((u) =>
      u.children ? { ...u, children: removeNode(u.children, id) } : u,
    );

// --- กล่องเพิ่ม/แก้ไขหน่วยงาน -------------------------------------------------

interface UnitDraft {
  name: string;
  kind: OrgUnit["kind"];
  parentId: string; // '' = คณะระดับบน
}

const labelSx = {
  mb: 0.75,
  color: "text.primary",
  "&.Mui-focused": { color: "text.primary" },
  "& .MuiFormLabel-asterisk": { color: "error.main" },
} as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

function UnitFormDialog({
  open,
  mode,
  initial,
  faculties,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "add" | "edit";
  initial: UnitDraft;
  /** คณะที่เลือกเป็นสังกัดได้ (ตอนเพิ่มสาขา) */
  faculties: OrgUnit[];
  onClose: () => void;
  onSubmit: (draft: UnitDraft) => void | Promise<void>;
}) {
  const [form, setForm] = React.useState<UnitDraft>(initial);
  const [touched, setTouched] = React.useState(false);

  const nameError = touched && !form.name.trim();
  const isDepartment = form.kind === "department";
  const isDirty =
    form.name !== initial.name ||
    form.kind !== initial.kind ||
    form.parentId !== initial.parentId;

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

  const submit = async () => {
    setTouched(true);
    if (form.name.trim()) await onSubmit({ ...form, name: form.name.trim() });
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
            {isDepartment ? <AccountTreeIcon /> : <BusinessIcon />}
          </Avatar>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {mode === "edit"
                ? `แก้ไข${isDepartment ? "ภาควิชา" : "คณะ"}`
                : `เพิ่ม${isDepartment ? "ภาควิชา" : "คณะ"}`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {isDepartment
                ? "ระบุคณะต้นสังกัดและชื่อภาควิชา"
                : "สร้างคณะสำหรับใช้เป็นต้นสังกัดของภาควิชา"}
            </Typography>
          </Box>
        </Stack>
      </DialogTitle>
      <DialogContent dividers sx={{ py: 2.5 }}>
        <Stack spacing={2.25}>
          {mode === "add" && (
            <FormControl fullWidth>
              <FormLabel sx={labelSx}>ประเภทหน่วยงาน</FormLabel>
              <Select
                value={form.kind}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    kind: e.target.value as OrgUnit["kind"],
                    // คณะไม่มีสังกัด, สาขาต้องเลือกคณะ
                    parentId:
                      e.target.value === "faculty"
                        ? ""
                        : p.parentId || faculties[0]?.id || "",
                  }))
                }
                input={<OutlinedInput />}
              >
                <MenuItem value="faculty">คณะ</MenuItem>
                <MenuItem value="department" disabled={faculties.length === 0}>
                  ภาควิชา
                </MenuItem>
              </Select>
              <FormHelperText sx={helperSx}>
                เลือกประเภทที่ต้องการเพิ่ม
              </FormHelperText>
            </FormControl>
          )}

          {isDepartment && mode === "add" && (
            <FormControl fullWidth required>
              <FormLabel sx={labelSx}>สังกัดคณะ</FormLabel>
              <Select
                value={form.parentId}
                onChange={(e) =>
                  setForm((p) => ({ ...p, parentId: e.target.value }))
                }
                input={<OutlinedInput />}
              >
                {faculties.map((f) => (
                  <MenuItem key={f.id} value={f.id}>
                    {f.name}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText sx={helperSx}>
                ภาควิชาต้องสังกัดคณะหนึ่งแห่ง
              </FormHelperText>
            </FormControl>
          )}

          <FormControl fullWidth required error={nameError}>
            <FormLabel sx={labelSx}>
              {isDepartment ? "ชื่อภาควิชา" : "ชื่อคณะ"}
            </FormLabel>
            <OutlinedInput
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={
                isDepartment
                  ? "เช่น ภาควิชาวิศวกรรมคอมพิวเตอร์"
                  : "เช่น คณะวิศวกรรมศาสตร์"
              }
              autoFocus
            />
            <FormHelperText sx={helperSx}>
              {nameError
                ? "กรุณากรอกชื่อหน่วยงาน"
                : "ชื่อที่จะแสดงในโครงสร้างองค์กร"}
            </FormHelperText>
          </FormControl>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2.25 }}>
        <Button variant="solid" color={ACCENT.red} onClick={close}>
          ยกเลิก
        </Button>
        <Button variant="solid" onClick={submit}>
          บันทึก
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function OrganizationPage() {
  const [organization, setOrganization] =
    React.useState<OrgUnit[]>(ORGANIZATION);

  const all = React.useMemo(() => flattenOrg(organization), [organization]);
  const faculties = React.useMemo(
    () => organization.filter((u) => u.kind === "faculty"),
    [organization],
  );
  const summary = {
    faculties: all.filter((u) => u.kind === "faculty").length,
    departments: all.filter((u) => u.kind === "department").length,
    students: STUDENTS.length,
    subjects: SUBJECTS.length,
  };

  // คณะเปิดไว้เป็นค่าเริ่มต้น ให้เห็นโครงสร้างทั้งหมดตั้งแต่แรก
  const [expanded, setExpanded] = React.useState<Set<string>>(
    () => new Set(ORGANIZATION.map((f) => f.id)),
  );
  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // dialog เพิ่ม/แก้ไข
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] = React.useState<"add" | "edit">("add");
  const [editing, setEditing] = React.useState<OrgUnit | null>(null);
  const [draft, setDraft] = React.useState<UnitDraft>({
    name: "",
    kind: "faculty",
    parentId: "",
  });
  const [formKey, setFormKey] = React.useState(0);

  const openAdd = () => {
    setDialogMode("add");
    setEditing(null);
    setDraft({
      name: "",
      kind: faculties.length === 0 ? "faculty" : "faculty",
      parentId: "",
    });
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const openEdit = (unit: OrgUnit) => {
    setDialogMode("edit");
    setEditing(unit);
    setDraft({ name: unit.name, kind: unit.kind, parentId: "" });
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const handleSubmit = async (d: UnitDraft) => {
    if (dialogMode === "edit" && editing) {
      setOrganization((prev) => updateNode(prev, editing.id, { name: d.name }));
    } else {
      const node: OrgUnit = {
        id: `org-${Date.now()}`,
        name: d.name,
        kind: d.kind,
        ...(d.kind === "faculty" ? { children: [] } : {}),
      };
      const parentId = d.kind === "department" ? d.parentId : undefined;
      setOrganization((prev) => insertNode(prev, node, parentId));
      if (parentId) setExpanded((prev) => new Set(prev).add(parentId));
    }
    setDialogOpen(false);
    await alert.success(
      dialogMode === "edit" ? "บันทึกการแก้ไขแล้ว" : "เพิ่มหน่วยงานแล้ว",
      `${dialogMode === "edit" ? "อัปเดต" : "เพิ่ม"} “${d.name}” เรียบร้อย`,
    );
  };

  const requestDelete = async (unit: OrgUnit) => {
    const childNotice = unit.children?.length
      ? ` พร้อมภาควิชาย่อยอีก ${unit.children.length} รายการ`
      : "";
    const confirmed = await alert.confirm(
      "ลบหน่วยงาน",
      `ต้องการลบ “${unit.name}”${childNotice} ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
    );
    if (!confirmed) return;
    setOrganization((prev) => removeNode(prev, unit.id));
    await alert.success("ลบแล้ว", `ลบ “${unit.name}” เรียบร้อย`);
  };

  const renderNode = (unit: OrgUnit, depth: number) => {
    const hasChildren = Boolean(unit.children?.length);
    const isOpen = expanded.has(unit.id);
    const isFaculty = unit.kind === "faculty";
    const accent = isFaculty ? ACCENT.violet : ACCENT.blue;
    const childCount = countStudents(unit);

    return (
      <Box key={unit.id}>
        <Stack
          direction="row"
          spacing={1.5}
          onClick={hasChildren ? () => toggle(unit.id) : undefined}
          sx={{
            alignItems: "center",
            py: 1,
            pr: 1,
            pl: 1 + depth * 3,
            borderRadius: 2,
            cursor: hasChildren ? "pointer" : "default",
            "&:hover": { bgcolor: "action.hover" },
          }}
        >
          <Box
            sx={{
              width: 24,
              display: "flex",
              justifyContent: "center",
              color: "text.secondary",
            }}
          >
            {hasChildren ? (
              isOpen ? (
                <ExpandMoreIcon fontSize="small" />
              ) : (
                <ChevronRightIcon fontSize="small" />
              )
            ) : null}
          </Box>
          <Avatar
            variant="rounded"
            sx={{
              width: 36,
              height: 36,
              borderRadius: 2,
              bgcolor: alpha(accent, 0.12),
              color: accent,
            }}
          >
            {isFaculty ? (
              <BusinessIcon fontSize="small" />
            ) : (
              <GroupsIcon fontSize="small" />
            )}
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography sx={{ fontWeight: isFaculty ? 700 : 600 }} noWrap>
              {unit.name}
            </Typography>
          </Box>
          {!isFaculty && (
            <Chip
              size="sm"
              variant="plain"
              icon={MenuBookIcon}
              color={ACCENT.cyan}
              label={`${subjectCount(unit.id)} วิชา`}
            />
          )}
          <Chip
            size="sm"
            variant="plain"
            icon={PeopleIcon}
            color={accent}
            label={`${childCount} คน`}
          />
          <Tooltip title="แก้ไข">
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                openEdit(unit);
              }}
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
              onClick={(e) => {
                e.stopPropagation();
                requestDelete(unit);
              }}
              sx={{
                color: "text.secondary",
                "&:hover": {
                  color: "error.main",
                  bgcolor: alpha("#ef4444", 0.08),
                },
              }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>

        {hasChildren && (
          <Collapse in={isOpen} timeout="auto" unmountOnExit>
            {unit.children!.map((child) => renderNode(child, depth + 1))}
          </Collapse>
        )}
      </Box>
    );
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="โครงสร้างองค์กร"
        description="ข้อมูลจาก faculties และ departments — ภาควิชาต้องสังกัดคณะ และใช้เป็นฐานอ้างอิงของรายวิชาและนักศึกษา"
        actions={
          <Button variant="solid" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มหน่วยงาน
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="คณะ"
            value={summary.faculties}
            icon={BusinessIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="สาขา"
            value={summary.departments}
            icon={AccountTreeIcon}
            color={ACCENT.blue}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาทั้งหมด"
            value={summary.students}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="วิชาทั้งหมด"
            value={summary.subjects}
            icon={MenuBookIcon}
            color={ACCENT.amber}
          />
        </Grid>
      </Grid>

      <Card sx={softCard}>
        <CardContent>
          {organization.length > 0 ? (
            <Stack>
              {organization.map((faculty) => renderNode(faculty, 0))}
            </Stack>
          ) : (
            <Typography
              color="text.secondary"
              sx={{ py: 4, textAlign: "center" }}
            >
              ยังไม่มีหน่วยงาน — กด “เพิ่มหน่วยงาน” เพื่อเริ่มต้น
            </Typography>
          )}
        </CardContent>
      </Card>

      <UnitFormDialog
        key={formKey}
        open={dialogOpen}
        mode={dialogMode}
        initial={draft}
        faculties={faculties}
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />
    </Stack>
  );
}
