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
import AppPagination from "@/components/common/AppPagination";
import ViewModeToggle, { type ViewMode } from "@/components/common/ViewModeToggle";
import GroupCard from "@/components/academic-data/GroupCard";
import GroupListTable, { GROUP_LIST_PAGE_SIZE } from "@/components/academic-data/GroupListTable";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import type { GroupDto } from "@/models";
import { ApiError } from "@/services/apiClient";
import * as groupService from "@/services/groupService";
import { useDebounced } from "@/components/common/useServerTable";

// groups ไม่ผูก course โดยตรง; ความสัมพันธ์อยู่ใน group_members.course_id
// ค่าเริ่มต้นแสดงกลุ่มของทุกรายวิชา แล้วกรองทีละรายวิชาได้ — เพิ่มกลุ่มเลือกรายวิชาในหน้าเพิ่มกลุ่ม
const GROUPS_PER_PAGE = 6;

export default function GroupsPage() {
  const router = useRouter();
  const { canManage } = usePagePermission();
  const { courses, coursesLoaded, coursesError, subjectId, setSubjectId } = useGroups();
  const [page, setPage] = React.useState(1);
  const [viewMode, setViewMode] = React.useState<ViewMode>("card");
  const [listPageSize, setListPageSize] = React.useState(GROUP_LIST_PAGE_SIZE);
  const pageSize = viewMode === "list" ? listPageSize : GROUPS_PER_PAGE;
  const changeView = (mode: ViewMode) => { setViewMode(mode); setPage(1); };
  const [search, setSearch] = React.useState("");
  const keyword = useDebounced(search.trim());
  const allCourses = subjectId === ALL_COURSES;
  const subject = courses.find((s) => s.id === subjectId) ?? null;
  const [reloadKey, setReloadKey] = React.useState(0);
  // ผลโหลดผูกกับคำขอ — คำขอไม่ตรงกับที่แสดงอยู่ = กำลังโหลด (ดึงเฉพาะหน้าที่แสดง)
  const requestKey = JSON.stringify([subjectId, keyword, page, pageSize, reloadKey]);
  const [loaded, setLoaded] = React.useState<{ key: string; data?: groupService.CourseGroupsPage; error?: string }>({ key: "" });

  React.useEffect(() => {
    if (!subjectId) return;
    let cancelled = false;
    void groupService
      .listCourseGroups({
        page: page - 1,
        page_size: pageSize,
        course_id: subjectId === ALL_COURSES ? undefined : subjectId,
        keyword: keyword || undefined,
      })
      .then((data) => { if (!cancelled) setLoaded({ key: requestKey, data }); })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoaded((current) => ({ key: requestKey, data: current.data, error: err instanceof ApiError || err instanceof Error ? err.message : "โหลดกลุ่มไม่สำเร็จ" }));
      });
    return () => { cancelled = true; };
    // requestKey covers every input of the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const groupsLoading = Boolean(subjectId) && loaded.key !== requestKey;
  const groupsError = groupsLoading ? undefined : loaded.error;
  const paginatedGroups = loaded.data?.items ?? [];
  const totalGroups = loaded.data?.total_count ?? 0;
  const currentPage = page;

  // ตัวเลขสรุปเป็นของรายวิชาที่เลือกอยู่ (หรือทุกรายวิชา) — server นับให้
  const summary = {
    totalGroups: loaded.data?.summary.total_groups ?? 0,
    groupableSubjects: courses.length,
    membersGrouped: loaded.data?.summary.members_grouped ?? 0,
    avgSize: loaded.data?.summary.avg_size ?? 0,
  };

  // เพิ่มได้เสมอ — กรองรายวิชาไว้จะเลือกรายวิชานั้นให้ก่อน เปลี่ยนได้ในหน้าเพิ่มกลุ่ม
  const openAdd = () => router.push(subject ? `/academic-data/groups/add/${encodeURIComponent(subject.id)}` : '/academic-data/groups/add');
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
    setReloadKey((key) => key + 1);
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
          <Button color="#ffffff" startIcon={AddIcon} onClick={openAdd}>เพิ่มกลุ่มใหม่</Button>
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
            label="สมาชิกที่อยู่ในกลุ่ม"
            value={summary.membersGrouped}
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
        leading={<Typography variant="subtitle2">รายการกลุ่ม {totalGroups} รายการ</Typography>}
        search={{ value: search, onChange: (value) => { setSearch(value); setPage(1); }, placeholder: 'ค้นหาชื่อกลุ่ม…' }}
        filters={[{ key: 'subject', label: 'รายวิชา', value: subjectId,
          onChange: (value) => { setSubjectId(value); setPage(1); },
          options: [
            { value: ALL_COURSES, label: 'ทุกรายวิชา' },
            ...courses.map((item) => ({ value: item.id, label: `${item.course_code} — ${item.name}` })),
          ], minWidth: 280 }]}
        actions={<ViewModeToggle value={viewMode} onChange={changeView} />}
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
          {groupsLoading && viewMode === "card" ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}><CircularProgress /></Box>
          ) : totalGroups === 0 && !groupsLoading ? (
            <Alert severity="info" icon={<GroupsIcon fontSize="inherit" />}>
              {search ? "ไม่พบกลุ่มที่ค้นหา ลองเปลี่ยนคำค้นหา" : allCourses ? "ยังไม่มีกลุ่มในรายวิชาใด กดเพิ่มกลุ่มใหม่เพื่อเริ่มจัดทีม" : "ยังไม่มีกลุ่มในวิชานี้ กดเพิ่มกลุ่มเพื่อเริ่มจัดทีมของคุณ"}
            </Alert>
          ) : (
            <Stack spacing={2.5}>
              {viewMode === "list" ? (
                <GroupListTable
                  rows={paginatedGroups}
                  total={totalGroups}
                  loading={groupsLoading}
                  page={currentPage}
                  pageSize={listPageSize}
                  onPageChange={setPage}
                  onPageSizeChange={(size) => { setListPageSize(size); setPage(1); }}
                  showCourse={allCourses}
                  canManage={canManage}
                  onEdit={openEdit}
                  onDelete={handleDelete}
                />
              ) : (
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
              )}

              {viewMode === "card" && (
                <AppPagination
                  page={currentPage}
                  pageSize={GROUPS_PER_PAGE}
                  total={totalGroups}
                  onPageChange={setPage}
                />
              )}
            </Stack>
          )}
        </>
      )}

    </Stack>
  );
}
