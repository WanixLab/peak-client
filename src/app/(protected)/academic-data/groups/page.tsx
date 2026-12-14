"use client";

import { ToastMessage } from '@/components/common/AppToast';
import * as React from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Card, Grid, Stack, Typography } from "@mui/material";
import { type GridColDef, type GridPaginationModel, type GridRenderCellParams } from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import GroupsIcon from "@mui/icons-material/Groups";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PeopleIcon from "@mui/icons-material/People";
import BarChartIcon from "@mui/icons-material/BarChart";
import PageHeader from "@/components/common/PageHeader";
import PageSkeleton from "@/components/common/PageSkeleton";
import FilterBar from "@/components/common/FilterBar";
import KpiCard from "@/components/common/KpiCard";
import Button from "@/components/common/Button";
import DataTable, { orderColumn } from "@/components/common/DataTable";
import { GroupActions, MemberAvatars, RoleSummary } from "@/components/academic-data/GroupCard";
import { alert } from "@/components/alert/AlertProvider";
import { usePagePermission } from "@/components/layout/PagePermission";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import type { CourseGroupRowDto } from "@/services/groupService";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import {
  ALL_COURSES,
  deleteGroup,
  fetchCourseGroups,
  fetchGroupableCourses,
  selectGroupableCourses,
  selectGroupableCoursesError,
  selectGroupableCoursesStatus,
  selectGroups,
  selectGroupsError,
  selectGroupsStatus,
  selectGroupsSummary,
  selectGroupsTotal,
  selectGroupSubjectId,
  setGroupSubjectId,
} from "@/redux/slices/groupSlice";
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import { CATEGORY_COLORS } from '@/config';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

// groups ไม่ผูก course โดยตรง; ความสัมพันธ์อยู่ใน group_members.course_id
// ค่าเริ่มต้นแสดงกลุ่มของทุกรายวิชา แล้วกรองทีละรายวิชาได้ — server แบ่งหน้าให้ (ดึงเฉพาะหน้าที่แสดง)
export default function GroupsPage() {
  const router = useRouter();
  const { canManage } = usePagePermission();
  const dispatch = useAppDispatch();
  const courses = useAppSelector(selectGroupableCourses);
  const coursesStatus = useAppSelector(selectGroupableCoursesStatus);
  const coursesError = useAppSelector(selectGroupableCoursesError);
  const subjectId = useAppSelector(selectGroupSubjectId);
  const groups = useAppSelector(selectGroups);
  const totalCount = useAppSelector(selectGroupsTotal);
  const groupSummary = useAppSelector(selectGroupsSummary);
  const status = useAppSelector(selectGroupsStatus);
  const error = useAppSelector(selectGroupsError);
  const allCourses = subjectId === ALL_COURSES;
  const subject = courses.find((s) => s.id === subjectId) ?? null;

  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  const firstPage = () => setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));

  React.useEffect(() => {
    void dispatch(fetchGroupableCourses());
  }, [dispatch]);

  React.useEffect(() => {
    // A new search starts again from the first page.
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  /** Fetch the current page only; `keyword` is matched against the group name on the server. */
  const reload = React.useCallback(() => dispatch(fetchCourseGroups({
    page: pagination.page,
    pageSize: pagination.pageSize,
    courseId: subjectId === ALL_COURSES ? undefined : subjectId,
    keyword: debouncedSearch,
  })), [debouncedSearch, dispatch, pagination, subjectId]);

  React.useEffect(() => {
    // Drop the result of a superseded request (fast paging / typing).
    const request = reload();
    return () => request.abort();
  }, [reload]);

  const changeSubject = (value: string) => {
    dispatch(setGroupSubjectId(value));
    firstPage();
  };

  // ตัวเลขสรุปเป็นของรายวิชาที่เลือกอยู่ (หรือทุกรายวิชา) — server นับให้
  const summary = {
    totalGroups: groupSummary.total_groups,
    groupableSubjects: courses.length,
    membersGrouped: groupSummary.members_grouped,
    avgSize: groupSummary.avg_size,
  };

  // เพิ่มได้เสมอ — กรองรายวิชาไว้จะเลือกรายวิชานั้นให้ก่อน เปลี่ยนได้ในหน้าเพิ่มกลุ่ม
  const openAdd = () => router.push(subject ? `/academic-data/groups/add/${encodeURIComponent(subject.id)}` : "/academic-data/groups/add");
  const openEdit = React.useCallback(
    (group: CourseGroupRowDto) => router.push(`/academic-data/groups/edit/${encodeURIComponent(group.id)}?course=${encodeURIComponent(group.course.id)}`),
    [router],
  );

  const openView = React.useCallback(
    (group: CourseGroupRowDto) => router.push(`/academic-data/groups/view/${encodeURIComponent(group.id)}?course=${encodeURIComponent(group.course.id)}`),
    [router],
  );

  const requestDelete = React.useCallback(async (group: CourseGroupRowDto) => {
    if (!canManage) return;
    const ok = await alert.confirm(
      "ลบกลุ่ม?",
      `ลบ “${group.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
      { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true, icon: "warning" },
    );
    if (!ok) return;
    try {
      await pageLoading.run(() => dispatch(deleteGroup({ id: group.id, courseId: group.course.id })).unwrap(), PAGE_LOADING.remove);
    } catch (err) {
      await alert.error("ลบไม่สำเร็จ", typeof err === "string" ? err : String(err));
      return;
    }
    // Refetch so the page refills and the summary recounts.
    void reload();
    await alert.success("ลบแล้ว", `ลบกลุ่ม “${group.name}” เรียบร้อย`);
  }, [canManage, dispatch, reload]);

  const columns = React.useMemo<GridColDef<CourseGroupRowDto>[]>(() => {
    const base: GridColDef<CourseGroupRowDto>[] = [
      orderColumn<CourseGroupRowDto>(pagination.page * pagination.pageSize),
      {
        field: "name",
        headerName: "ชื่อกลุ่ม",
        flex: 1.4,
        minWidth: 220,
        renderCell: ({ row }: GridRenderCellParams<CourseGroupRowDto>) => (
          <Stack sx={{ minWidth: 0, justifyContent: "center", gap: 0.25, height: "100%" }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }} data-testid="groups-row-name">{row.name}</Typography>
            {allCourses && (
              <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.3 }} data-testid="groups-row-course">
                {row.course.code} {row.course.name}
              </Typography>
            )}
          </Stack>
        ),
      },
      {
        field: "members",
        headerName: "สมาชิก",
        width: 210,
        renderCell: ({ row }: GridRenderCellParams<CourseGroupRowDto>) => (
          <Stack sx={{ justifyContent: "center", height: "100%" }}>
            {row.member_count > 0
              ? <MemberAvatars members={row.members} max={6} size={28} total={row.member_count} />
              : <Typography variant="body2" color="text.secondary">ยังไม่มีสมาชิก</Typography>}
          </Stack>
        ),
      },
      {
        field: "roles",
        headerName: "บทบาท",
        flex: 1,
        minWidth: 260,
        renderCell: ({ row }: GridRenderCellParams<CourseGroupRowDto>) => (
          <Stack sx={{ justifyContent: "center", height: "100%" }}><RoleSummary counts={row.role_counts} /></Stack>
        ),
      },
      {
        field: "count",
        headerName: "จำนวน",
        width: 110,
        align: "center",
        headerAlign: "center",
        valueGetter: (_value, row) => row.member_count,
        renderCell: ({ row }: GridRenderCellParams<CourseGroupRowDto>) => (
          <Typography variant="body2" sx={{ fontVariantNumeric: "tabular-nums" }} data-testid="groups-row-member-count">{row.member_count} คน</Typography>
        ),
      },
    ];
    if (canManage) base.push({
        field: "actions",
        headerName: "จัดการ",
        width: 110,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: ({ row }: GridRenderCellParams<CourseGroupRowDto>) => (
          <Box onClick={(event) => event.stopPropagation()} sx={{ height: "100%", display: "flex", alignItems: "center" }}>
            <GroupActions group={row} testId="groups-row" onEdit={() => openEdit(row)} onDelete={() => void requestDelete(row)} />
          </Box>
        ),
      });
    // The endpoint has no sort parameter — keep the server's order.
    return base.map((col) => ({ ...col, sortable: false }));
  }, [allCourses, canManage, openEdit, pagination.page, pagination.pageSize, requestDelete]);

  if (status === "idle" || (status === "loading" && groups.length === 0)) {
    return <PageSkeleton filter={{ fields: 1 }} variant="list" kpis={4} />;
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="groups-header"
        title="กลุ่ม / ทีม"
        description="จัดการทีม สมาชิก และบทบาทสำหรับแต่ละรายวิชา"
        eyebrow="ข้อมูลวิชาการ"
        icon={GroupsIcon}
        gradientTo={ACCENT.violet}
        actions={canManage ? (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: "stretch", width: { xs: "100%", sm: "auto" }, "& > *, & button": { width: { xs: "100%", sm: "auto" } } }}>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={openAdd} data-testid="groups-add-button">เพิ่มกลุ่มใหม่</Button>
          </Stack>
        ) : undefined}
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            testId="groups-total-kpi"
            label={allCourses ? "กลุ่มทั้งหมด" : "กลุ่มในวิชานี้"}
            value={summary.totalGroups}
            icon={GroupsIcon}
            color={CATEGORY_COLORS.group}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            testId="groups-courses-kpi"
            label="วิชาที่ใช้กลุ่ม"
            value={summary.groupableSubjects}
            icon={MenuBookIcon}
            color={ACCENT.cyan}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            testId="groups-members-kpi"
            label="สมาชิกที่อยู่ในกลุ่ม"
            value={summary.membersGrouped}
            icon={PeopleIcon}
            color={ACCENT.green}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            testId="groups-average-size-kpi"
            label="ขนาดกลุ่มเฉลี่ย"
            value={summary.avgSize}
            icon={BarChartIcon}
            color={ACCENT.amber}
            caption="คน / กลุ่ม"
          />
        </Grid>
      </Grid>

      <FilterBar
        testId="groups"
        search={{ value: search, onChange: setSearch, placeholder: "ค้นหาชื่อกลุ่ม…" }}
        filters={[{
          key: "subject",
          label: "รายวิชา",
          value: subjectId,
          onChange: changeSubject,
          options: [
            { value: ALL_COURSES, label: "ทุกรายวิชา" },
            ...courses.map((item) => ({ value: item.id, label: `${item.course_code} — ${item.name}` })),
          ],
          minWidth: 280,
        }]}
        active={search.trim() !== "" || !allCourses}
        onReset={() => { setSearch(""); changeSubject(ALL_COURSES); }}
      />

      {coursesError && <ToastMessage message={coursesError} />}
      {error && <ToastMessage message={error} />}
      {coursesStatus === "succeeded" && courses.length === 0 && (
        <Alert severity="info" data-testid="groups-no-course-message">ยังไม่มีรายวิชาที่ประเมินแบบกลุ่ม — ตั้งรูปแบบการประเมินของรายวิชาเป็น “เป็นกลุ่ม” หรือ “ได้ทั้งสองแบบ” ก่อน</Alert>
      )}

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <DataTable<CourseGroupRowDto>
          loadError={error} onRetry={() => void reload()}
          testId="groups-table"
          rows={groups}
          columns={columns}
          getRowId={(row) => `${row.course.id}-${row.id}`}
          loading={status === "loading"}
          rowCount={totalCount}
          paginationMode="server"
          paginationModel={pagination}
          onPaginationModelChange={setPagination}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          columnHeaderHeight={64}
          onRowClick={({ row }) => openView(row)}
          noRowsLabel={search ? "ไม่พบกลุ่มที่ค้นหา" : allCourses ? "ยังไม่มีกลุ่มในรายวิชาใด" : "ยังไม่มีกลุ่มในวิชานี้"}
          noRowsActions={canManage ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="groups-empty-add-button" onClick={openAdd}>เพิ่มกลุ่มใหม่</Button> : undefined}
        />
      </Card>
    </Stack>
  );
}
