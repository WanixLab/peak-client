"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Alert, Card, CardContent, Grid, Stack } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import BusinessIcon from "@mui/icons-material/Business";
import PeopleIcon from "@mui/icons-material/People";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import PageSkeleton from "@/components/common/PageSkeleton";
import Button from "@/components/common/Button";
import OrgTree from "@/components/academic-data/OrgTree";
import { alert } from "@/components/alert/AlertProvider";
import { usePagePermission } from "@/components/layout/PagePermission";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import type { OrgUnit } from "@/data/academicData";
import { buildOrgTree } from "@/components/academic-data/orgMutations";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  deleteDepartment,
  deleteFaculty,
  fetchFacultiesWithDepartments,
  fetchOrganizationSummary,
  selectDepartments,
  selectFaculties,
  selectOrganizationError,
  selectOrganizationStatus,
  selectOrganizationSummary,
  selectOrganizationSummaryError,
} from "@/redux/slices/organizationSlice";
import EmptyState from '@/components/common/EmptyState';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';

export default function OrganizationPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const faculties = useAppSelector(selectFaculties);
  const departments = useAppSelector(selectDepartments);
  const status = useAppSelector(selectOrganizationStatus);
  const error = useAppSelector(selectOrganizationError);
  const { canManage, scope } = usePagePermission();
  // คณะ/สร้างหน่วยงานใหม่ต้องเห็นทุกสาขา สาขาแก้ได้เฉพาะที่อยู่ในขอบเขต
  const inUnitScope = (unit: OrgUnit) =>
    unit.kind === "faculty" ? scope.all : scope.hasDepartment(unit.id);
  const canModifyUnit = (unit: OrgUnit) => canManage && inUnitScope(unit);
  const canAddUnit = canManage && scope.all;
  // ยอดนักศึกษา/รายวิชาจริงจาก DB — นับตามภาควิชาที่นักศึกษา/รายวิชาสังกัด
  const counts = useAppSelector(selectOrganizationSummary);
  const countsError = useAppSelector(selectOrganizationSummaryError);
  // หน้านี้เรียก 2 เส้นผ่าน redux: รายการคณะพร้อมภาควิชา + summary — โหลดใหม่ทุกครั้งที่เปิดหน้า
  // (แก้ไข/ย้ายภาควิชาทำในหน้าอื่น กลับมาหน้านี้ก็ได้ยอดล่าสุด) และ summary โหลดซ้ำหลังลบสำเร็จ
  React.useEffect(() => {
    void dispatch(fetchFacultiesWithDepartments());
    void dispatch(fetchOrganizationSummary());
  }, [dispatch]);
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
    if (!canModifyUnit(unit)) return;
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
    void dispatch(fetchOrganizationSummary());
    await alert.success("ลบแล้ว", `ลบ “${unit.name}” เรียบร้อย`);
  };

  if (status === "idle" || (status === "loading" && organization.length === 0)) return <PageSkeleton variant="list" kpis={4} filter={false} />;

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="organization-header"
        eyebrow="ข้อมูลวิชาการ"
        icon={AccountTreeIcon}
        gradientTo={ACCENT.violet}
        title="โครงสร้างองค์กร"
        description="ข้อมูลจาก faculties และ departments — ภาควิชาต้องสังกัดคณะ และใช้เป็นฐานอ้างอิงของรายวิชาและนักศึกษา"
        actions={canAddUnit ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: "stretch", width: { xs: "100%", sm: "auto" }, "& > *, & button": { width: { xs: "100%", sm: "auto" } } }}>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd} data-testid="organization-add-button">
            เพิ่มหน่วยงาน
          </Button>
          </Stack>
        ) : undefined}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="organization-faculties-kpi"
            label="คณะ"
            value={summary.faculties}
            icon={BusinessIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="organization-departments-kpi"
            label="สาขา"
            value={summary.departments}
            icon={AccountTreeIcon}
            color={ACCENT.blue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="organization-students-kpi"
            label="นักศึกษาทั้งหมด"
            value={summary.students ?? 0}
            caption={countsError ? `โหลดยอดไม่สำเร็จ: ${countsError}` : undefined}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            testId="organization-courses-kpi"
            label="วิชาทั้งหมด"
            value={summary.subjects ?? 0}
            caption={countsError ? `โหลดยอดไม่สำเร็จ: ${countsError}` : undefined}
            icon={MenuBookIcon}
            color={ACCENT.amber}
          />
        </Grid>
      </Grid>

      <Card sx={softCard}>
        <CardContent>
          {status === "failed" ? (
            <Alert severity="error" action={<Button variant="ghost" size="sm" data-testid="organization-retry-button" onClick={() => void dispatch(fetchFacultiesWithDepartments())}>ลองใหม่</Button>}>
              {error}
            </Alert>
          ) : organization.length > 0 ? (
            <OrgTree
              units={organization}
              counts={departmentCounts}
              expanded={expanded}
              onToggle={toggle}
              onEdit={canManage ? openEdit : undefined}
              onDelete={canManage ? requestDelete : undefined}
              canModify={canModifyUnit}
            />
          ) : (
            <EmptyState
              icon={AccountTreeOutlinedIcon}
              title="ยังไม่มีหน่วยงาน"
              description={canAddUnit ? "เพิ่มคณะก่อน แล้วจึงเพิ่มภาควิชาภายใต้คณะ" : undefined}
              actions={canAddUnit ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="organization-empty-add-button" onClick={openAdd}>เพิ่มหน่วยงาน</Button> : undefined}
              testId="organization-empty-message"
            />
          )}
        </CardContent>
      </Card>

    </Stack>
  );
}
