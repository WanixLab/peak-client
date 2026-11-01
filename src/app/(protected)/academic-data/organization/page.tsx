"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Card, CardContent, CircularProgress, Grid, Stack, Typography } from "@mui/material";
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
import { usePagePermission } from "@/components/layout/PagePermission";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import type { OrgUnit } from "@/data/academicData";
import type { OrganizationSummaryDto } from "@/models";
import * as organizationService from "@/services/organizationService";
import { errorMessage } from "@/utils/errorMessage";
import { buildOrgTree } from "@/components/academic-data/orgMutations";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  deleteDepartment,
  deleteFaculty,
  fetchFacultiesWithDepartments,
  selectDepartments,
  selectFaculties,
  selectOrganizationError,
  selectOrganizationStatus,
} from "@/redux/slices/organizationSlice";

export default function OrganizationPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const faculties = useAppSelector(selectFaculties);
  const departments = useAppSelector(selectDepartments);
  const status = useAppSelector(selectOrganizationStatus);
  const error = useAppSelector(selectOrganizationError);
  const { canManage } = usePagePermission();
  // ยอดนักศึกษา/รายวิชาจริงจาก DB — นับตามภาควิชาที่นักศึกษา/รายวิชาสังกัด
  const [counts, setCounts] = React.useState<OrganizationSummaryDto | null>(null);
  const [countsError, setCountsError] = React.useState<string | null>(null);
  React.useEffect(() => {
    void dispatch(fetchFacultiesWithDepartments());
  }, [dispatch]);
  // หน้านี้เรียก 2 เส้น: รายการคณะพร้อมภาควิชา + summary — summary โหลดตอนเปิดหน้าและหลังลบสำเร็จ
  // (แก้ไข/ย้ายภาควิชาทำในหน้าอื่น กลับมาหน้านี้ก็โหลดใหม่เอง)
  const [countsVersion, setCountsVersion] = React.useState(0);
  React.useEffect(() => {
    let current = true;
    organizationService.summary()
      .then((data) => { if (current) { setCounts(data); setCountsError(null); } })
      .catch((error: unknown) => { if (current) setCountsError(errorMessage(error)); });
    return () => { current = false; };
  }, [countsVersion]);
  const departmentCounts = React.useMemo(
    () => new Map((counts?.departments ?? []).map((row) => [row.department_id, row])),
    [counts],
  );

  const organization = React.useMemo(() => buildOrgTree(faculties, departments), [faculties, departments]);
  const summary = {
    faculties: faculties.length,
    departments: departments.length,
    students: counts?.total_students,
    subjects: counts?.total_courses,
  };

  // คณะเปิดไว้เป็นค่าเริ่มต้น ให้เห็นโครงสร้างทั้งหมดตั้งแต่แรก (จำเฉพาะคณะที่ผู้ใช้ปิด)
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());
  const expanded = React.useMemo(
    () => new Set(organization.filter((f) => !collapsed.has(f.id)).map((f) => f.id)),
    [organization, collapsed],
  );
  const toggle = (id: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openAdd = () => router.push('/academic-data/organization/add');
  const openEdit = (item: OrgUnit) => router.push(`/academic-data/organization/edit/${encodeURIComponent(item.id)}`);

  const requestDelete = async (unit: OrgUnit) => {
    // ปุ่มถูกซ่อนแล้ว แต่กันไว้อีกชั้นไม่ให้ยิง mutation เมื่อไม่มีสิทธิ์ MANAGE
    if (!canManage) return;
    // backend ไม่ให้ลบคณะที่ยังมีภาควิชาสังกัดอยู่ — แจ้งก่อนเลยไม่ต้องยิง request
    if (unit.children?.length) {
      await alert.error("ลบไม่ได้", `“${unit.name}” ยังมีภาควิชาสังกัดอยู่ ${unit.children.length} รายการ กรุณาลบหรือย้ายภาควิชาก่อน`);
      return;
    }
    const confirmed = await alert.confirm(
      "ลบหน่วยงาน",
      `ต้องการลบ “${unit.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
    );
    if (!confirmed) return;
    try {
      await dispatch(unit.kind === "faculty" ? deleteFaculty(unit.id) : deleteDepartment(unit.id)).unwrap();
    } catch (reason) {
      await alert.error("ลบไม่สำเร็จ", typeof reason === "string" ? reason : "ลบหน่วยงานไม่สำเร็จ");
      return;
    }
    setCountsVersion((n) => n + 1);
    await alert.success("ลบแล้ว", `ลบ “${unit.name}” เรียบร้อย`);
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ข้อมูลวิชาการ"
        icon={AccountTreeIcon}
        gradientTo={ACCENT.violet}
        title="โครงสร้างองค์กร"
        description="ข้อมูลจาก faculties และ departments — ภาควิชาต้องสังกัดคณะ และใช้เป็นฐานอ้างอิงของรายวิชาและนักศึกษา"
        actions={canManage ? (
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd}>
            เพิ่มหน่วยงาน
          </Button>
        ) : undefined}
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
            value={summary.students ?? "—"}
            caption={countsError ? `โหลดยอดไม่สำเร็จ: ${countsError}` : undefined}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="วิชาทั้งหมด"
            value={summary.subjects ?? "—"}
            caption={countsError ? `โหลดยอดไม่สำเร็จ: ${countsError}` : undefined}
            icon={MenuBookIcon}
            color={ACCENT.amber}
          />
        </Grid>
      </Grid>

      <Card sx={softCard}>
        <CardContent>
          {status === "failed" ? (
            <Alert severity="error" action={<Button variant="ghost" size="sm" onClick={() => void dispatch(fetchFacultiesWithDepartments())}>ลองใหม่</Button>}>
              {error}
            </Alert>
          ) : status !== "succeeded" ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress /></Box>
          ) : organization.length > 0 ? (
            <OrgTree
              units={organization}
              counts={departmentCounts}
              expanded={expanded}
              onToggle={toggle}
              onEdit={canManage ? openEdit : undefined}
              onDelete={canManage ? requestDelete : undefined}
            />
          ) : (
            <Typography
              color="text.secondary"
              sx={{ py: 4, textAlign: "center" }}
            >
              {canManage ? "ยังไม่มีหน่วยงาน — กด “เพิ่มหน่วยงาน” เพื่อเริ่มต้น" : "ยังไม่มีหน่วยงาน"}
            </Typography>
          )}
        </CardContent>
      </Card>

    </Stack>
  );
}
