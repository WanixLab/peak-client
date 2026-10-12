"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { usePagePermission } from "@/components/layout/PagePermission";
import { useGroups } from "@/components/academic-data/GroupsProvider";
import FilterBar from "@/components/common/FilterBar";
import {
  Alert,
  Box,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import GroupsIcon from "@mui/icons-material/Groups";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PeopleIcon from "@mui/icons-material/People";
import BarChartIcon from "@mui/icons-material/BarChart";
import PageHeader from "@/components/common/PageHeader";
import KpiCard from "@/components/common/KpiCard";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import AppPagination from "@/components/common/AppPagination";
import GroupCard from "@/components/academic-data/GroupCard";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import {
  SUBJECTS,
  type Group,
} from "@/data/academicData";

// groups ไม่ผูก course โดยตรง; ความสัมพันธ์อยู่ใน group_members.course_id
// หน้านี้เลือกวิชาเพื่อจัดการสมาชิกของกลุ่มในบริบทของรายวิชานั้น
const GROUPABLE_SUBJECTS = SUBJECTS;
const GROUPS_PER_PAGE = 6;

export default function GroupsPage() {
  const router = useRouter();
  const { canManage } = usePagePermission();
  const { groups, setGroups, subjectId, setSubjectId } = useGroups();
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const subject = SUBJECTS.find((s) => s.id === subjectId) ?? null;
  const subjectGroups = React.useMemo(
    () => groups.filter((g) => g.subjectId === subjectId && g.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())),
    [groups, subjectId, search],
  );
  const pageCount = Math.max(1, Math.ceil(subjectGroups.length / GROUPS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const paginatedGroups = subjectGroups.slice(
    (currentPage - 1) * GROUPS_PER_PAGE,
    currentPage * GROUPS_PER_PAGE,
  );

  const summary = React.useMemo(() => {
    const groupedStudentIds = new Set(groups.flatMap((g) => g.memberIds));
    const sizes = groups.map((g) => g.memberIds.length);
    return {
      totalGroups: groups.length,
      groupableSubjects: GROUPABLE_SUBJECTS.length,
      studentsGrouped: groupedStudentIds.size,
      avgSize:
        sizes.length === 0
          ? 0
          : Math.round((sizes.reduce((a, b) => a + b, 0) / sizes.length) * 10) /
            10,
    };
  }, [groups]);

  const openAdd = () => router.push(`/academic-data/groups/add/${encodeURIComponent(subjectId)}`);
  const openEdit = (group: Group) => router.push(`/academic-data/groups/edit/${encodeURIComponent(group.id)}`);

  const handleDelete = async (group: Group) => {
    if (!canManage) return;
    if (
      !(await alert.confirm(
        "ลบกลุ่ม?",
        `ลบ “${group.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        {
          confirmText: "ลบ",
          cancelText: "ยกเลิก",
          danger: true,
          icon: "warning",
        },
      ))
    )
      return;
    setGroups((previous) => previous.filter((item) => item.id !== group.id));
    await alert.success("ลบแล้ว", `ลบกลุ่ม “${group.name}” เรียบร้อย`);
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="กลุ่ม / ทีม"
        description="จัดการทีม สมาชิก และบทบาทสำหรับแต่ละรายวิชา"
        eyebrow="ACADEMIC DATA"
        icon={GroupsIcon}
        gradientTo={ACCENT.violet}
        actions={canManage ? <Button color="#ffffff" startIcon={AddIcon} onClick={openAdd} disabled={!subject}>เพิ่มกลุ่มใหม่</Button> : undefined}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="กลุ่มทั้งหมด"
            value={summary.totalGroups}
            icon={GroupsIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="วิชาที่ใช้กลุ่ม"
            value={summary.groupableSubjects}
            icon={MenuBookIcon}
            color={ACCENT.cyan}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาที่อยู่ในกลุ่ม"
            value={summary.studentsGrouped}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label="ขนาดกลุ่มเฉลี่ย"
            value={summary.avgSize}
            icon={BarChartIcon}
            color={ACCENT.amber}
            caption="คน / กลุ่ม"
          />
        </Grid>
      </Grid>

      <FilterBar
        align="right"
        leading={<Typography variant="subtitle2">รายการกลุ่ม {subjectGroups.length} รายการ</Typography>}
        search={{ value: search, onChange: (value) => { setSearch(value); setPage(1); }, placeholder: 'ค้นหาชื่อกลุ่ม…' }}
        filters={[{ key: 'subject', label: 'รายวิชา', value: subjectId,
          onChange: (value) => { setSubjectId(value); setPage(1); },
          options: GROUPABLE_SUBJECTS.map((item) => ({ value: item.id, label: `${item.code} — ${item.name}` })), minWidth: 280 }]}
        active={Boolean(search) || subjectId !== GROUPABLE_SUBJECTS[0]?.id}
        onReset={() => { setSearch(''); setSubjectId(GROUPABLE_SUBJECTS[0]?.id ?? ''); setPage(1); }}
      />

      {subject && (
        <>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {subject.code} — {subject.name}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Chip label={`${subjectGroups.length} กลุ่ม`} color={ACCENT.violet} variant="soft" size="sm" />
          </Stack>

          {subjectGroups.length === 0 ? (
            <Alert severity="info" icon={<GroupsIcon fontSize="inherit" />}>
              {search ? "ไม่พบกลุ่มที่ค้นหา ลองเปลี่ยนคำค้นหา" : "ยังไม่มีกลุ่มในวิชานี้ กดเพิ่มกลุ่มเพื่อเริ่มจัดทีมของคุณ"}
            </Alert>
          ) : (
            <Stack spacing={2.5}>
              <Grid container spacing={2}>
                {paginatedGroups.map((g) => (
                  <Grid key={g.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <GroupCard
                      group={g}
                      canManage={canManage}
                      onEdit={() => openEdit(g)}
                      onDelete={() => handleDelete(g)}
                    />
                  </Grid>
                ))}
              </Grid>

              <AppPagination
                page={currentPage}
                pageSize={GROUPS_PER_PAGE}
                total={subjectGroups.length}
                onPageChange={setPage}
              />
            </Stack>
          )}
        </>
      )}

    </Stack>
  );
}
