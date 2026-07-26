"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Avatar,
  Box,
  Card,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  DataGrid,
  type GridColDef,
  type GridRenderCellParams,
} from "@mui/x-data-grid";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/EditOutlined";
import DeleteIcon from "@mui/icons-material/DeleteOutlined";
import TableChartIcon from "@mui/icons-material/TableChartOutlined";
import LockResetIcon from "@mui/icons-material/LockReset";
import PauseCircleIcon from "@mui/icons-material/PauseCircle";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import PageHeader from "@/components/common/PageHeader";
import FilterBar from "@/components/common/FilterBar";
import Button from "@/components/common/Button";
import Chip from "@/components/common/Chip";
import { alert } from "@/components/alert/AlertProvider";
import { ACCENT } from "@/theme/accents";
import { softCard } from "@/theme/surfaces";
import {
  MEMBERS,
  GROUPS,
  ROLE_META,
  STATUS_META,
  removeMember,
  updateMember,
  type Member,
  type MemberRole,
  type MemberStatus,
} from "@/data/members";
const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
export default function MembersPage() {
  const router = useRouter();
  const [members, setMembers] = React.useState<Member[]>(() => [...MEMBERS]);
  const [search, setSearch] = React.useState("");
  const [role, setRole] = React.useState("all");
  const [group, setGroup] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const importRef = React.useRef<HTMLInputElement>(null);
  const rows = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return members.filter(
      (member) =>
        (role === "all" || member.role === role) &&
        (group === "all" || member.groups.includes(group)) &&
        (status === "all" || member.status === status) &&
        (!query ||
          member.name.toLowerCase().includes(query) ||
          member.email.toLowerCase().includes(query) ||
          member.username.toLowerCase().includes(query)),
    );
  }, [members, search, role, group, status]);
  const refresh = () => setMembers([...MEMBERS]);
  const resetPassword = async (member: Member) => {
    if (
      !(await alert.confirm(
        "รีเซ็ตรหัสผ่าน",
        `ต้องการส่งลิงก์รีเซ็ตรหัสผ่านไปที่ ${member.email} ใช่หรือไม่?`,
        { confirmText: "ส่งลิงก์", cancelText: "ยกเลิก" },
      ))
    )
      return;
    await alert.success(
      "ส่งลิงก์แล้ว",
      `ส่งลิงก์รีเซ็ตรหัสผ่านไปที่ ${member.email} แล้ว`,
    );
  };
  const toggleSuspend = async (member: Member) => {
    const reactivate = member.status === "suspended";
    if (
      !(await alert.confirm(
        reactivate ? "เปิดใช้งานสมาชิก" : "ระงับการใช้งานสมาชิก",
        `${reactivate ? "เปิดใช้งาน" : "ระงับการใช้งาน"} “${member.name}” ใช่หรือไม่`,
        { confirmText: "ยืนยัน", cancelText: "ยกเลิก", danger: !reactivate },
      ))
    )
      return;
    updateMember(member.id, {
      ...member,
      status: reactivate ? "active" : "suspended",
    });
    refresh();
    await alert.success(
      "บันทึกแล้ว",
      `${reactivate ? "เปิดใช้งาน" : "ระงับการใช้งาน"}สมาชิกเรียบร้อย`,
    );
  };
  const deleteMember = async (member: Member) => {
    if (
      !(await alert.confirm(
        "ลบสมาชิก",
        `ต้องการลบ “${member.name}” ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        { confirmText: "ลบ", cancelText: "ยกเลิก", danger: true },
      ))
    )
      return;
    removeMember(member.id);
    refresh();
    await alert.success("ลบแล้ว", `ลบสมาชิก “${member.name}” เรียบร้อย`);
  };
  const downloadTemplate = () => {
    const csv =
      "\ufeffชื่อ-นามสกุล,อีเมล,ชื่อผู้ใช้,บทบาท,หน่วยงาน,กลุ่มสิทธิ์\nตัวอย่าง ผู้ใช้,example@peak.ac.th,example.user,student,Computer Engineering,Students";
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "member-import-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await alert.success(
      "รับไฟล์แล้ว",
      `เลือกไฟล์ ${file.name} สำหรับนำเข้ารายชื่อสมาชิก`,
    );
    event.target.value = "";
  };
  const columns = React.useMemo<GridColDef<Member>[]>(
    () => [
      {
        field: "order",
        headerName: "ลำดับ",
        width: 72,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params: GridRenderCellParams<Member>) => (
          <Stack
            sx={{
              height: "100%",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Typography
              variant="body2"
              color="text.disabled"
              sx={{ fontVariantNumeric: "tabular-nums" }}
            >
              {params.api.getRowIndexRelativeToVisibleRows(params.id) + 1}
            </Typography>
          </Stack>
        ),
      },
      {
        field: "name",
        headerName: "สมาชิก",
        flex: 1.6,
        minWidth: 240,
        renderCell: (params: GridRenderCellParams<Member>) => {
          const meta = ROLE_META[params.row.role];
          return (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center", height: "100%" }}
            >
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  fontSize: 14,
                  bgcolor: alpha(meta.color, 0.14),
                  color: meta.color,
                }}
              >
                {initials(params.row.name)}
              </Avatar>
              <Box
                sx={{
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, lineHeight: 1.3 }}
                  noWrap
                >
                  {params.row.name}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ lineHeight: 1.3 }}
                  noWrap
                >
                  {params.row.email}
                </Typography>
              </Box>
            </Stack>
          );
        },
      },
      { field: "username", headerName: "ชื่อผู้ใช้", flex: 0.9, minWidth: 130 },
      {
        field: "role",
        headerName: "บทบาท",
        width: 120,
        renderCell: (params) => (
          <Chip
            size="sm"
            variant="plain"
            label={ROLE_META[params.row.role].label}
            color={ROLE_META[params.row.role].color}
          />
        ),
      },
      { field: "department", headerName: "หน่วยงาน", flex: 1.2, minWidth: 170 },
      {
        field: "groups",
        headerName: "กลุ่มสิทธิ์",
        flex: 1.2,
        minWidth: 180,
        sortable: false,
        renderCell: (params) => (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ alignItems: "center", height: "100%", overflow: "hidden" }}
          >
            {params.row.groups.map((name) => (
              <Chip
                key={name}
                size="sm"
                variant="plain"
                color={ACCENT.indigo}
                label={name}
              />
            ))}
          </Stack>
        ),
      },
      {
        field: "status",
        headerName: "สถานะ",
        width: 120,
        renderCell: (params) => (
          <Chip
            size="sm"
            variant="plain"
            label={STATUS_META[params.row.status].label}
            color={STATUS_META[params.row.status].color}
          />
        ),
      },
      {
        field: "actions",
        headerName: "จัดการ",
        width: 180,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: "center",
        headerAlign: "center",
        renderCell: (params) => (
          <Stack
            direction="row"
            spacing={0.25}
            sx={{
              height: "100%",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={() =>
                  router.push(`/users/members/edit/${params.row.id}`)
                }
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
            <Tooltip title="รีเซ็ตรหัสผ่าน">
              <IconButton
                size="small"
                onClick={() => resetPassword(params.row)}
                sx={{
                  color: "text.secondary",
                  "&:hover": {
                    color: ACCENT.blue,
                    bgcolor: alpha(ACCENT.blue, 0.08),
                  },
                }}
              >
                <LockResetIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip
              title={
                params.row.status === "suspended"
                  ? "เปิดใช้งานอีกครั้ง"
                  : "ระงับการใช้งาน"
              }
            >
              <IconButton
                size="small"
                onClick={() => toggleSuspend(params.row)}
                sx={{
                  color: "text.secondary",
                  "&:hover": {
                    color: ACCENT.amber,
                    bgcolor: alpha(ACCENT.amber, 0.08),
                  },
                }}
              >
                {params.row.status === "suspended" ? (
                  <PlayCircleIcon fontSize="small" />
                ) : (
                  <PauseCircleIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                onClick={() => deleteMember(params.row)}
                sx={{
                  color: "text.secondary",
                  "&:hover": {
                    color: "error.main",
                    bgcolor: alpha(ACCENT.red, 0.08),
                  },
                }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ),
      },
    ],
    [router],
  );
  return (
    <Stack spacing={3}>
      <PageHeader
        title="สมาชิก"
        description="จัดการบัญชีผู้ใช้ บทบาท และกลุ่มสิทธิ์"
        actions={
          <>
            <Button
              variant="soft"
              color="#188038"
              startIcon={TableChartIcon}
              onClick={downloadTemplate}
            >
              ดาวน์โหลดเทมเพลต
            </Button>
            <Button
              variant="solid"
              color="#188038"
              startIcon={TableChartIcon}
              onClick={() => importRef.current?.click()}
            >
              นำเข้า
            </Button>
            <Button
              variant="solid"
              startIcon={AddIcon}
              onClick={() => router.push("/users/members/add")}
            >
              เพิ่มสมาชิก
            </Button>
            <input
              ref={importRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              hidden
              onChange={handleImport}
            />
          </>
        }
      />
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", lg: "row" },
            alignItems: { xs: "stretch", lg: "center" },
            justifyContent: "space-between",
            gap: 1.5,
            mb: 2,
          }}
        >
          <Typography variant="subtitle2">
            รายการสมาชิก {rows.length} รายการ
          </Typography>
          <FilterBar
            disableCard
            filters={[
              {
                key: "role",
                label: "บทบาท",
                value: role,
                onChange: setRole,
                minWidth: 150,
                options: [
                  { value: "all", label: "ทุกบทบาท" },
                  ...(Object.keys(ROLE_META) as MemberRole[]).map((key) => ({
                    value: key,
                    label: ROLE_META[key].label,
                  })),
                ],
              },
              {
                key: "group",
                label: "กลุ่มสิทธิ์",
                value: group,
                onChange: setGroup,
                minWidth: 180,
                options: [
                  { value: "all", label: "ทุกกลุ่มสิทธิ์" },
                  ...GROUPS.map((name) => ({ value: name, label: name })),
                ],
              },
              {
                key: "status",
                label: "สถานะ",
                value: status,
                onChange: setStatus,
                minWidth: 140,
                options: [
                  { value: "all", label: "ทั้งหมด" },
                  ...(Object.keys(STATUS_META) as MemberStatus[]).map(
                    (key) => ({ value: key, label: STATUS_META[key].label }),
                  ),
                ],
              },
            ]}
            search={{
              value: search,
              onChange: setSearch,
              placeholder: "ค้นหาชื่อ อีเมล หรือชื่อผู้ใช้…",
              minWidth: 280,
            }}
            active={
              search !== "" ||
              role !== "all" ||
              group !== "all" ||
              status !== "all"
            }
            onReset={() => {
              setSearch("");
              setRole("all");
              setGroup("all");
              setStatus("all");
            }}
          />
        </Box>
        <DataGrid
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          columnHeaderHeight={64}
          rowHeight={72}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
            sorting: { sortModel: [{ field: "name", sort: "asc" }] },
          }}
          localeText={{ noRowsLabel: "ไม่พบสมาชิก" }}
          sx={(theme) => ({
            border: "none",
            minHeight: 440,
            "& .MuiDataGrid-cell": { borderBottom: "none" },
            "& .MuiDataGrid-columnHeaders": { borderBottom: "none" },
            "& .MuiDataGrid-footerContainer": { borderTop: "none" },
            "& .MuiDataGrid-columnHeader": {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            },
            "& .MuiDataGrid-columnHeaderTitle": {
              color: theme.palette.primary.main,
            },
          })}
        />
      </Card>
    </Stack>
  );
}
