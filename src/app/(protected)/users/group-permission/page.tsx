'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import PersonAddIcon from '@mui/icons-material/PersonAddAltOutlined';
import PageHeader from '@/components/common/PageHeader';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { MembersPicker } from '@/components/group-permission/sections/MembersSection';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  GROUP_PERMISSIONS,
  SYSTEM_USERS,
  removeGroupPermission,
  updateGroupPermission,
  type GroupPermission,
} from '@/data/groupPermissions';

// --- UI-only presentation metadata (English name + status) -------------------
// Temporary front-end mock — not persisted to the data model. New groups
// created in this session fall back to a draft with no English name.

type GroupStatus = 'active' | 'draft';

const STATUS_META: Record<GroupStatus, { label: string; color: string }> = {
  active: { label: 'พร้อมใช้งาน', color: ACCENT.green },
  draft: { label: 'ฉบับร่าง', color: ACCENT.gray },
};

const MOCK_META: Record<string, { en: string; status: GroupStatus }> = {
  'gp-admin': { en: 'Super Admin', status: 'active' },
  'gp-committee': { en: 'Evaluation Committee', status: 'active' },
  'gp-student': { en: 'Student', status: 'active' },
  'gp-staff': { en: 'Registrar Staff', status: 'draft' },
};

const metaOf = (id: string): { en: string; status: GroupStatus } =>
  MOCK_META[id] ?? { en: '—', status: 'draft' };

/** Order-insensitive equality for two id lists. */
const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

/** Distinct members of a group: explicit users + everyone in its bound types. */
const memberCount = (g: GroupPermission) =>
  new Set([
    ...g.userIds,
    ...SYSTEM_USERS.filter((u) => g.types.includes(u.type)).map((u) => u.id),
  ]).size;

export default function GroupPermissionPage() {
  const router = useRouter();
  const [groups, setGroups] = React.useState<GroupPermission[]>(() => [...GROUP_PERMISSIONS]);
  const [search, setSearch] = React.useState('');

  // "เพิ่มคน" dialog — edits a group's members without leaving the list.
  const [memberTarget, setMemberTarget] = React.useState<GroupPermission | null>(null);
  const [draftUserIds, setDraftUserIds] = React.useState<string[]>([]);
  const [draftTypes, setDraftTypes] = React.useState<string[]>([]);

  const openMembers = (g: GroupPermission) => {
    setMemberTarget(g);
    setDraftUserIds([...g.userIds]);
    setDraftTypes([...g.types]);
  };

  const toggleDraftUser = (id: string) =>
    setDraftUserIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleDraftType = (id: string) =>
    setDraftTypes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /** Same members as when the dialog opened? Used to warn before discarding. */
  const membersDirty =
    memberTarget != null &&
    (!sameSet(draftUserIds, memberTarget.userIds) || !sameSet(draftTypes, memberTarget.types));

  /** Close the member dialog — always confirm; stronger warning when edited. */
  const closeMembers = async () => {
    // Positive action ("อยู่ต่อ") is the confirm button (right); closing happens
    // via the cancel button ("ปิด"). Non-dismissible so Escape can't discard.
    const stay = await alert.confirm(
      'ปิดหน้าต่างนี้?',
      membersDirty
        ? 'การเปลี่ยนแปลงสมาชิกที่ยังไม่บันทึกจะหายไป'
        : 'ต้องการปิดหน้าต่างนี้ใช่หรือไม่',
      { confirmText: 'อยู่ต่อ', cancelText: 'ปิด', dismissible: false },
    );
    if (!stay) setMemberTarget(null);
  };

  const saveMembers = async () => {
    if (!memberTarget) return;
    const ok = await alert.confirm(
      'ยืนยันการบันทึก?',
      `บันทึกสมาชิกของกลุ่ม “${memberTarget.name}” ใช่หรือไม่`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    );
    if (!ok) return;
    const { id, ...rest } = memberTarget;
    updateGroupPermission(id, { ...rest, userIds: draftUserIds, types: draftTypes });
    setGroups((prev) =>
      prev.map((g) => (g.id === id ? { ...g, userIds: draftUserIds, types: draftTypes } : g)),
    );
    alert.success('บันทึกสมาชิกแล้ว', `ปรับปรุงสมาชิกของกลุ่ม “${memberTarget.name}” เรียบร้อย`);
    setMemberTarget(null);
  };

  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter(
      (g) =>
        q === '' ||
        g.name.toLowerCase().includes(q) ||
        metaOf(g.id).en.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q),
    );
  }, [groups, search]);

  const goAdd = () => router.push('/users/group-permission/add');
  const goEdit = (id: string) => router.push(`/users/group-permission/edit/${id}`);

  /** Confirm, then delete a group and report the result. */
  const requestDelete = async (g: GroupPermission) => {
    const ok = await alert.confirm(
      'ลบกลุ่มสิทธิ์',
      `ลบกลุ่ม “${g.name}”? สมาชิกจะไม่ได้รับสิทธิ์จากกลุ่มนี้อีก การกระทำนี้ย้อนกลับไม่ได้`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!ok) return;
    removeGroupPermission(g.id);
    setGroups((prev) => prev.filter((x) => x.id !== g.id));
    alert.success('ลบแล้ว', `ลบกลุ่ม “${g.name}” เรียบร้อย`);
  };

  const columns = React.useMemo<GridColDef<GroupPermission>[]>(
    () => [
      {
        field: 'order',
        headerName: 'ลำดับ',
        width: 72,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: 'center',
        headerAlign: 'center',
        renderCell: (params: GridRenderCellParams<GroupPermission>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="body2" color="text.disabled" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {params.api.getRowIndexRelativeToVisibleRows(params.id) + 1}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'name',
        headerName: 'ชื่อกลุ่มสิทธิ์',
        flex: 1.1,
        minWidth: 180,
      },
      {
        field: 'description',
        headerName: 'รายละเอียด',
        flex: 1.8,
        minWidth: 220,
        sortable: false,
        renderCell: (params: GridRenderCellParams<GroupPermission>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center' }}>
            <Typography variant="body2" color="text.secondary" noWrap>
              {params.row.description || '—'}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'members',
        headerName: 'จำนวนผู้ใช้',
        width: 130,
        align: 'center',
        headerAlign: 'center',
        valueGetter: (_value, row) => memberCount(row),
        renderCell: (params: GridRenderCellParams<GroupPermission>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {memberCount(params.row)}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'status',
        headerName: 'สถานะ',
        width: 130,
        align: 'center',
        headerAlign: 'center',
        sortable: false,
        valueGetter: (_value, row) => metaOf(row.id).status,
        renderCell: (params: GridRenderCellParams<GroupPermission>) => {
          const meta = STATUS_META[metaOf(params.row.id).status];
          return (
            <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
              <Chip size="sm" variant="plain" color={meta.color} label={meta.label} />
            </Stack>
          );
        },
      },
      {
        field: 'actions',
        headerName: 'จัดการ',
        width: 140,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: 'center',
        headerAlign: 'center',
        renderCell: (params: GridRenderCellParams<GroupPermission>) => (
          <Stack direction="row" spacing={0.25} sx={{ height: '100%', alignItems: 'center', justifyContent: 'center' }}>
            <Tooltip title="เพิ่มคน">
              <IconButton
                size="small"
                onClick={() => openMembers(params.row)}
                sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.08) } }}
              >
                <PersonAddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={() => goEdit(params.row.id)}
                sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                onClick={() => requestDelete(params.row)}
                sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: alpha('#ef4444', 0.08) } }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ),
      },
    ],
    [],
  );

  return (
    <Stack spacing={3}>
      <PageHeader
        title="สิทธิ์กลุ่มผู้ใช้"
        description="กำหนดกลุ่มสิทธิ์ — เมนูที่เข้าถึงได้ สมาชิกในกลุ่ม และขอบเขตคณะ/สาขาที่มองเห็น"
        actions={
          <Button variant="solid" startIcon={AddIcon} onClick={goAdd}>
            เพิ่มกลุ่มสิทธิ์
          </Button>
        }
      />

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
            mb: 2,
          }}
        >
          <Typography variant="subtitle2">
            รายการกลุ่มสิทธิ์ {rows.length} รายการ
          </Typography>
          <FilterBar
            disableCard
            search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อกลุ่มสิทธิ์…' }}
            active={search.trim() !== ''}
            onReset={() => setSearch('')}
          />
        </Box>

        <DataGrid<GroupPermission>
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          disableRowSelectionOnClick
          columnHeaderHeight={64}
          rowHeight={72}
          pageSizeOptions={[10, 25, 50]}
          initialState={{
            pagination: { paginationModel: { pageSize: 10, page: 0 } },
          }}
          localeText={{ noRowsLabel: 'ไม่พบกลุ่มสิทธิ์' }}
          sx={(theme) => ({
            border: 'none',
            '& .MuiDataGrid-cell': { borderBottom: 'none' },
            '& .MuiDataGrid-columnHeaders': { borderBottom: 'none' },
            '& .MuiDataGrid-footerContainer': { borderTop: 'none' },
            // Soft-tinted header row (adapts to light/dark via the primary color).
            '& .MuiDataGrid-columnHeader': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            },
            '& .MuiDataGrid-columnHeaderTitle': {
              color: theme.palette.primary.main,
            },
          })}
        />
      </Card>

      <Dialog open={Boolean(memberTarget)} onClose={closeMembers} maxWidth="lg" fullWidth>
        <DialogTitle>
          เพิ่มสมาชิก
          {memberTarget && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
              — {memberTarget.name}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent dividers>
          {memberTarget && (
            <MembersPicker
              userIds={draftUserIds}
              types={draftTypes}
              onToggleUser={toggleDraftUser}
              onToggleType={toggleDraftType}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="solid" color={ACCENT.red} onClick={closeMembers}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} onClick={saveMembers}>
            บันทึก
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
