"use client";

import * as React from "react";
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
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
import GroupFormDialog, {
  type GroupFormValues,
} from "@/components/academic-data/GroupFormDialog";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import {
  GROUPS as SEED_GROUPS,
  SUBJECTS,
  type Group,
} from "@/data/academicData";

// groups ไม่ผูก course โดยตรง; ความสัมพันธ์อยู่ใน group_members.course_id
// หน้านี้เลือกวิชาเพื่อจัดการสมาชิกของกลุ่มในบริบทของรายวิชานั้น
const GROUPABLE_SUBJECTS = SUBJECTS;
const GROUPS_PER_PAGE = 6;

export default function GroupsPage() {
  const [groups, setGroups] = React.useState<Group[]>(SEED_GROUPS);
  const [subjectId, setSubjectId] = React.useState<string>(
    GROUPABLE_SUBJECTS[0]?.id ?? "",
  );
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Group | null>(null);
  const [formKey, setFormKey] = React.useState(0);
  const [page, setPage] = React.useState(1);

  const subject = SUBJECTS.find((s) => s.id === subjectId) ?? null;
  const subjectGroups = React.useMemo(
    () => groups.filter((g) => g.subjectId === subjectId),
    [groups, subjectId],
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

  const openAdd = () => {
    setEditing(null);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };
  const openEdit = (group: Group) => {
    setEditing(group);
    setFormKey((k) => k + 1);
    setDialogOpen(true);
  };

  const handleSubmit = (input: GroupFormValues) => {
    const memberIds = input.memberships.map(
      (membership) => membership.studentId,
    );
    setGroups((prev) =>
      editing
        ? prev.map((g) =>
            g.id === editing.id
              ? {
                  ...g,
                  name: input.name,
                  memberIds,
                  memberDetails: input.memberships,
                }
              : g,
          )
        : [
            ...prev,
            {
              id: `grp-${Date.now()}`,
              code: `G${String(prev.length + 1).padStart(2, "0")}`,
              name: input.name,
              memberIds,
              memberDetails: input.memberships,
              subjectId,
            },
          ],
    );
    setDialogOpen(false);
  };

  const handleDelete = async (group: Group) => {
    if (
      !(await alert.confirm(
        "ลบกลุ่ม?",
        `ลบ “${group.code} — ${group.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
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
    await alert.success("ลบแล้ว", `ลบกลุ่ม “${group.code}” เรียบร้อย`);
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="กลุ่ม / ทีม"
        description="ข้อมูลจาก groups และ group_members — ความสัมพันธ์ของกลุ่มกับรายวิชาถูกกำหนดที่สมาชิกกลุ่ม"
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="กลุ่มทั้งหมด"
            value={summary.totalGroups}
            icon={GroupsIcon}
            color={ACCENT.violet}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="วิชาที่ใช้กลุ่ม"
            value={summary.groupableSubjects}
            icon={MenuBookIcon}
            color={ACCENT.cyan}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="นักศึกษาที่อยู่ในกลุ่ม"
            value={summary.studentsGrouped}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <KpiCard
            label="ขนาดกลุ่มเฉลี่ย"
            value={summary.avgSize}
            icon={BarChartIcon}
            color={ACCENT.amber}
            caption="คน / กลุ่ม"
          />
        </Grid>
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), overflow: "hidden" })}>
        <CardContent
          sx={{
            p: { xs: 2, sm: 2.5 },
            "&:last-child": { pb: { xs: 2, sm: 2.5 } },
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", mb: 1.5 }}
          >
            <Avatar
              variant="rounded"
              sx={{
                width: 32,
                height: 32,
                borderRadius: 1.5,
                bgcolor: alpha(ACCENT.cyan, 0.12),
                color: ACCENT.cyan,
              }}
            >
              <MenuBookIcon fontSize="small" />
            </Avatar>
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                เลือกวิชา
              </Typography>
              <Typography variant="caption" color="text.secondary">
                เลือกวิชาเพื่อดูและจัดการทีม
              </Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap", gap: 1 }}>
            {GROUPABLE_SUBJECTS.map((s) => (
              <Chip
                key={s.id}
                label={`${s.code} — ${s.name}`}
                color={ACCENT.violet}
                variant={s.id === subjectId ? "solid" : "outlined"}
                selected={s.id === subjectId}
                onClick={() => {
                  setSubjectId(s.id);
                  setPage(1);
                }}
              />
            ))}
          </Stack>
        </CardContent>
      </Card>

      {subject && (
        <>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
          >
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              {subject.code} — {subject.name}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Button variant="solid" startIcon={AddIcon} onClick={openAdd}>
              เพิ่มกลุ่ม
            </Button>
          </Stack>

          {subjectGroups.length === 0 ? (
            <Alert severity="info" icon={<GroupsIcon fontSize="inherit" />}>
              วิชานี้ยังไม่มีสมาชิกกลุ่ม — กด “เพิ่มกลุ่ม”
              เพื่อเริ่มจัดนักศึกษาเป็นทีม
            </Alert>
          ) : (
            <Stack spacing={2.5}>
              <Grid container spacing={2}>
                {paginatedGroups.map((g) => (
                  <Grid key={g.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <GroupCard
                      group={g}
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

      <GroupFormDialog
        key={formKey}
        open={dialogOpen}
        subject={subject}
        initial={
          editing
            ? {
                name: editing.name,
                memberships:
                  editing.memberDetails ??
                  editing.memberIds.map((studentId, index) => ({
                    studentId,
                    roleId: index === 0 ? "LEADER" : "MEMBER",
                    position: "",
                  })),
              }
            : undefined
        }
        onClose={() => setDialogOpen(false)}
        onSubmit={handleSubmit}
      />
    </Stack>
  );
}
