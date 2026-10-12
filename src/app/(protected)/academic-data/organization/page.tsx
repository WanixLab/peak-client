"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAcademicData } from "@/components/academic-data/AcademicDataProvider";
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
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import {
  STUDENTS,
  SUBJECTS,
  flattenOrg,
  type OrgUnit,
} from "@/data/academicData";

// --- ยูทิลปรับต้นไม้แบบ immutable (คณะ → สาขา) --------------------------------

/** ลบ node ตาม id (พร้อมลูกทั้งหมด) */
const removeNode = (tree: OrgUnit[], id: string): OrgUnit[] =>
  tree
    .filter((u) => u.id !== id)
    .map((u) =>
      u.children ? { ...u, children: removeNode(u.children, id) } : u,
    );

export default function OrganizationPage() {
  const { organization, setOrganization } = useAcademicData();
  const router = useRouter();

  const all = React.useMemo(() => flattenOrg(organization), [organization]);
  const summary = {
    faculties: all.filter((u) => u.kind === "faculty").length,
    departments: all.filter((u) => u.kind === "department").length,
    students: STUDENTS.length,
    subjects: SUBJECTS.length,
  };

  // คณะเปิดไว้เป็นค่าเริ่มต้น ให้เห็นโครงสร้างทั้งหมดตั้งแต่แรก
  const [expanded, setExpanded] = React.useState<Set<string>>(
    () => new Set(organization.map((f) => f.id)),
  );
  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });



  const openAdd = () => router.push('/academic-data/organization/add');
  const openEdit = (item: OrgUnit) => router.push(`/academic-data/organization/edit/${encodeURIComponent(item.id)}`);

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
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ACADEMIC DATA"
        icon={AccountTreeIcon}
        gradientTo={ACCENT.violet}
        title="โครงสร้างองค์กร"
        description="ข้อมูลจาก faculties และ departments — ภาควิชาต้องสังกัดคณะ และใช้เป็นฐานอ้างอิงของรายวิชาและนักศึกษา"
        actions={
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มหน่วยงาน
          </Button>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="คณะ"
            value={summary.faculties}
            icon={BusinessIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="สาขา"
            value={summary.departments}
            icon={AccountTreeIcon}
            color={ACCENT.blue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาทั้งหมด"
            value={summary.students}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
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

    </Stack>
  );
}
