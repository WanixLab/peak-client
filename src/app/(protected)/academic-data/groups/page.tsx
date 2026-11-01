"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { usePagePermission } from "@/components/layout/PagePermission";
import { ALL_COURSES, useGroups } from "@/components/academic-data/GroupsProvider";
import FilterBar from "@/components/common/FilterBar";
import {
  Alert,
  Box,
  CircularProgress,
  Grid,
  Stack,
  Tooltip,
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
import type { GroupDto } from "@/models";
import { ApiError } from "@/services/apiClient";
import * as groupService from "@/services/groupService";

// groups ไม่ผูก course โดยตรง; ความสัมพันธ์อยู่ใน group_members.course_id
// ค่าเริ่มต้นแสดงกลุ่มของทุกรายวิชา แล้วกรองทีละรายวิชาได้ — เพิ่มกลุ่มต้องเลือกรายวิชาก่อน
const GROUPS_PER_PAGE = 6;

export default function GroupsPage() {
  const router = useRouter();
  const { canManage } = usePagePermission();
  const { courses, coursesLoaded, coursesError, subjectId, setSubjectId } = useGroups();
  // ผลโหลดผูกกับรายวิชาที่โหลด — วิชาไม่ตรงกับที่เลือกอยู่ = กำลังโหลด
  const [loadedGroups, setLoadedGroups] = React.useState<{ courseId: string; rows: GroupDto[]; error?: string }>({ courseId: "", rows: [] });
  const [page, setPage] = React.useState(1);
  const [search, setSearch] = React.useState("");
  const allCourses = subjectId === ALL_COURSES;
  const subject = courses.find((s) => s.id === subjectId) ?? null;
  const groupsLoading = Boolean(subjectId) && loadedGroups.courseId !== subjectId;
  const groups = React.useMemo(() => (groupsLoading ? [] : loadedGroups.rows), [groupsLoading, loadedGroups.rows]);
  const groupsError = groupsLoading ? undefined : loadedGroups.error;
  const setGroups = (update: (rows: GroupDto[]) => GroupDto[]) =>
    setLoadedGroups((current) => ({ ...current, rows: update(current.rows) }));

  React.useEffect(() => {
    if (!subjectId || (subjectId === ALL_COURSES && !coursesLoaded)) return;
    let cancelled = false;
    // ทุกรายวิชา = รวมผลของ GET /groups/by-course ทุกวิชาที่ใช้กลุ่มได้
    const load = subjectId === ALL_COURSES
      ? Promise.all(courses.map((course) => groupService.listByCourse(course.id))).then((lists) => lists.flat())
      : groupService.listByCourse(subjectId);
    void load
      .then((rows) => { if (!cancelled) setLoadedGroups({ courseId: subjectId, rows }); })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadedGroups({ courseId: subjectId, rows: [], error: err instanceof ApiError || err instanceof Error ? err.message : "โหลดกลุ่มไม่สำเร็จ" });
      });
    return () => { cancelled = true; };
  }, [subjectId, courses, coursesLoaded]);

  const subjectGroups = React.useMemo(
    () => groups.filter((g) => g.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())),
    [groups, search],
  );
  const pageCount = Math.max(1, Math.ceil(subjectGroups.length / GROUPS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const paginatedGroups = subjectGroups.slice(
    (currentPage - 1) * GROUPS_PER_PAGE,
    currentPage * GROUPS_PER_PAGE,
  );

  // ตัวเลขสรุปเป็นของรายวิชาที่เลือกอยู่ (หรือทุกรายวิชา)
  const summary = React.useMemo(() => {
    const groupedStudentIds = new Set(groups.flatMap((g) => g.members.map((member) => member.user.id)));
    const sizes = groups.map((g) => g.members.length);
    return {
      totalGroups: groups.length,
      groupableSubjects: courses.length,
      studentsGrouped: groupedStudentIds.size,
      avgSize:
        sizes.length === 0
          ? 0
          : Math.round((sizes.reduce((a, b) => a + b, 0) / sizes.length) * 10) /
            10,
    };
  }, [groups, courses]);

  const openAdd = () => router.push(`/academic-data/groups/add/${encodeURIComponent(subjectId)}`);
  const openEdit = (group: GroupDto) => router.push(`/academic-data/groups/edit/${encodeURIComponent(group.id)}?course=${encodeURIComponent(group.course.id)}`);

  const handleDelete = async (group: GroupDto) => {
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
    try {
      await groupService.remove(group.id, group.course.id);
    } catch (err) {
      await alert.error("ลบไม่สำเร็จ", err instanceof Error ? err.message : String(err));
      return;
    }
    setGroups((previous) => previous.filter((item) => !(item.id === group.id && item.course.id === group.course.id)));
    await alert.success("ลบแล้ว", `ลบกลุ่ม “${group.name}” เรียบร้อย`);
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="กลุ่ม / ทีม"
        description="จัดการทีม สมาชิก และบทบาทสำหรับแต่ละรายวิชา"
        eyebrow="ข้อมูลวิชาการ"
        icon={GroupsIcon}
        gradientTo={ACCENT.violet}
        actions={canManage ? (
          <Tooltip title={subject ? '' : 'เลือกรายวิชาในตัวกรองก่อนเพิ่มกลุ่ม'}>
            <span><Button color="#ffffff" startIcon={AddIcon} onClick={openAdd} disabled={!subject}>เพิ่มกลุ่มใหม่</Button></span>
          </Tooltip>
        ) : undefined}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            label={allCourses ? "กลุ่มทั้งหมด" : "กลุ่มในวิชานี้"}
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
          options: [
            { value: ALL_COURSES, label: 'ทุกรายวิชา' },
            ...courses.map((item) => ({ value: item.id, label: `${item.course_code} — ${item.name}` })),
          ], minWidth: 280 }]}
        active={Boolean(search) || !allCourses}
        onReset={() => { setSearch(''); setSubjectId(ALL_COURSES); setPage(1); }}
      />

      {coursesError && <Alert severity="error">{coursesError}</Alert>}
      {groupsError && <Alert severity="error">{groupsError}</Alert>}
      {coursesLoaded && !coursesError && courses.length === 0 && (
        <Alert severity="info">ยังไม่มีรายวิชาที่ประเมินแบบกลุ่ม — ตั้งรูปแบบการประเมินของรายวิชาเป็น “เป็นกลุ่ม” หรือ “ได้ทั้งสองแบบ” ก่อน</Alert>
      )}

      {(subject || (allCourses && courses.length > 0)) && (
        <>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "center", flexWrap: "wrap", gap: 1 }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {subject ? `${subject.course_code} — ${subject.name}` : 'ทุกรายวิชา'}
            </Typography>
            <Box sx={{ flexGrow: 1 }} />
            <Chip label={`${subjectGroups.length} กลุ่ม`} color={ACCENT.violet} variant="soft" size="sm" />
          </Stack>

          {groupsLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
          ) : subjectGroups.length === 0 ? (
            <Alert severity="info" icon={<GroupsIcon fontSize="inherit" />}>
              {search ? "ไม่พบกลุ่มที่ค้นหา ลองเปลี่ยนคำค้นหา" : allCourses ? "ยังไม่มีกลุ่มในรายวิชาใด เลือกรายวิชาแล้วกดเพิ่มกลุ่มเพื่อเริ่มจัดทีม" : "ยังไม่มีกลุ่มในวิชานี้ กดเพิ่มกลุ่มเพื่อเริ่มจัดทีมของคุณ"}
            </Alert>
          ) : (
            <Stack spacing={2.5}>
              <Grid container spacing={2}>
                {paginatedGroups.map((g) => (
                  <Grid key={`${g.course.id}-${g.id}`} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <GroupCard
                      group={g}
                      showCourse={allCourses}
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
