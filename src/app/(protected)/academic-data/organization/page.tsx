"use client";

import * as React from "react";
import { Card, CardContent, Grid, Stack, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import BusinessIcon from "@mui/icons-material/Business";
import PeopleIcon from "@mui/icons-material/People";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import Button from "@/components/common/Button";
import OrgTree from "@/components/academic-data/OrgTree";
import UnitFormDialog, {
  type UnitDraft,
} from "@/components/academic-data/UnitFormDialog";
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
    setDraft({ name: "", kind: "faculty", parentId: "" });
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

  return (
    <Stack spacing={3}>
      <PageHeader
        title="โครงสร้างองค์กร"
        description="ข้อมูลจาก faculties และ departments — ภาควิชาต้องสังกัดคณะ และใช้เป็นฐานอ้างอิงของรายวิชาและนักศึกษา"
        actions={
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd}>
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
            <OrgTree
              units={organization}
              expanded={expanded}
              onToggle={toggle}
              onEdit={openEdit}
              onDelete={requestDelete}
            />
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
