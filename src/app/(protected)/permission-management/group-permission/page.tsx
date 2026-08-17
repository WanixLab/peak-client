'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  CircularProgress,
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
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { MembersPicker } from '@/components/group-permission/sections/MembersSection';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { useGroupPermissionLookups } from '@/hooks/useGroupPermissionLookups';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  deleteGroupPermission,
  fetchGroupPermissions,
  selectGroupPermissions,
  selectGroupPermissionSaving,
  selectGroupPermissionsStatus,
  updateGroupPermission,
} from '@/redux/slices/groupPermissionSlice';
import type { GroupPermissionDto } from '@/models';

/** Status chip colour by `statuses.code`; anything unknown reads as neutral. */
const STATUS_COLORS: Record<string, string> = {
  ACTIVE: ACCENT.green,
  DRAFT: ACCENT.amber,
  INACTIVE: ACCENT.gray,
};

const statusColor = (code: string | null) => STATUS_COLORS[code ?? ''] ?? ACCENT.gray;

/** Order-insensitive equality for two id lists. */
const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

export default function GroupPermissionPage() {
  const router = useRouter();
  const { canManage, isViewOnly } = usePagePermission();
  const dispatch = useAppDispatch();
  const groups = useAppSelector(selectGroupPermissions);
  const status = useAppSelector(selectGroupPermissionsStatus);
  const saving = useAppSelector(selectGroupPermissionSaving);
  // The member dialog edits users inline, so it needs the user list too.
  const lookups = useGroupPermissionLookups();
  const [search, setSearch] = React.useState('');

  React.useEffect(() => {
    void dispatch(fetchGroupPermissions());
  }, [dispatch]);

  // "เพิ่มคน" dialog — edits a group's members without leaving the list.
  const [memberTarget, setMemberTarget] = React.useState<GroupPermissionDto | null>(null);
  const [draftUserIds, setDraftUserIds] = React.useState<string[]>([]);
  const [draftTypes, setDraftTypes] = React.useState<string[]>([]);

  const openMembers = (g: GroupPermissionDto) => {
    setMemberTarget(g);
    setDraftUserIds(g.users.map((u) => u.id));
    setDraftTypes([]);
  };

  const toggleDraftUser = (id: string) =>
    setDraftUserIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleDraftType = (id: string) =>
    setDraftTypes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /** Same members as when the dialog opened? Used to warn before discarding. */
  const membersDirty =
    memberTarget != null && !sameSet(draftUserIds, memberTarget.users.map((u) => u.id));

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

  /** Sync just the members — `user_ids` alone leaves menus and scopes alone. */
  const saveMembers = async () => {
    if (!memberTarget) return;
    const ok = await alert.confirm(
      'ยืนยันการบันทึก?',
      `บันทึกสมาชิกของกลุ่ม “${memberTarget.name}” ใช่หรือไม่`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    );
    if (!ok) return;
    try {
      await dispatch(
        updateGroupPermission({ id: memberTarget.id, input: { user_ids: draftUserIds } }),
      ).unwrap();
      setMemberTarget(null);
      await alert.success('บันทึกสมาชิกแล้ว', `ปรับปรุงสมาชิกของกลุ่ม “${memberTarget.name}” เรียบร้อย`);
    } catch (err) {
      await alert.error('บันทึกไม่สำเร็จ', String(err));
    }
  };

  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q === '') return groups;
    return groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || (g.description ?? '').toLowerCase().includes(q),
    );
  }, [groups, search]);

  const goAdd = () => router.push('/permission-management/group-permission/add');
  const goEdit = React.useCallback(
    (id: string) => router.push(`/permission-management/group-permission/edit/${id}`),
    [router],
  );

  /** Confirm, then delete a group and report the result. */
  const requestDelete = React.useCallback(async (g: GroupPermissionDto) => {
    const ok = await alert.confirm(
      'ลบกลุ่มสิทธิ์',
      `ลบกลุ่ม “${g.name}”? สมาชิกจะไม่ได้รับสิทธิ์จากกลุ่มนี้อีก การกระทำนี้ย้อนกลับไม่ได้`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!ok) return;
    try {
      await dispatch(deleteGroupPermission(g.id)).unwrap();
      await alert.success('ลบแล้ว', `ลบกลุ่ม “${g.name}” เรียบร้อย`);
    } catch (err) {
      await alert.error('ลบไม่สำเร็จ', String(err));
    }
  }, [dispatch]);

  const columns = React.useMemo<GridColDef<GroupPermissionDto>[]>(() => {
    const base: GridColDef<GroupPermissionDto>[] = [
      {
        field: 'order',
        headerName: 'ลำดับ',
        width: 72,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: 'center',
        headerAlign: 'center',
        renderCell: (params: GridRenderCellParams<GroupPermissionDto>) => (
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
        renderCell: (params: GridRenderCellParams<GroupPermissionDto>) => (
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
        valueGetter: (_value, row) => row.summary.total_users,
        renderCell: (params: GridRenderCellParams<GroupPermissionDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {params.row.summary.total_users}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'menus',
        headerName: 'จำนวนเมนู',
        width: 120,
        align: 'center',
        headerAlign: 'center',
        valueGetter: (_value, row) => row.summary.total_menus,
        renderCell: (params: GridRenderCellParams<GroupPermissionDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {params.row.summary.total_menus}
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
        valueGetter: (_value, row) => row.status.name,
        renderCell: (params: GridRenderCellParams<GroupPermissionDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Chip
              size="sm"
              variant="plain"
              color={statusColor(params.row.status.code)}
              label={params.row.status.name}
            />
          </Stack>
        ),
      },
    ];
    if (canManage) {
      base.push({
        field: 'actions',
        headerName: 'จัดการ',
        width: 140,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        align: 'center',
        headerAlign: 'center',
        renderCell: (params: GridRenderCellParams<GroupPermissionDto>) => (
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
      });
    }
    return base;
  }, [canManage, goEdit, requestDelete]);

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay
        open={status === 'idle' || status === 'loading'}
        title="กำลังโหลดกลุ่มสิทธิ์"
        description="ระบบกำลังดึงข้อมูลกลุ่ม สมาชิก และสิทธิ์การเข้าถึง"
      />
      <PageHeader
        title="สิทธิ์กลุ่มผู้ใช้"
        description={isViewOnly
          ? 'ดูกลุ่มสิทธิ์ เมนู สมาชิก และขอบเขตการมองเห็น (สิทธิ์ดูอย่างเดียว)'
          : 'กำหนดกลุ่มสิทธิ์ — เมนูที่เข้าถึงได้ สมาชิกในกลุ่ม และขอบเขตคณะ/สาขาที่มองเห็น'}
        actions={canManage ? (
          <Button variant="solid" startIcon={AddIcon} onClick={goAdd}>
            เพิ่มกลุ่มสิทธิ์
          </Button>
        ) : undefined}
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

        <DataGrid<GroupPermissionDto>
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          loading={status === 'loading'}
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
          {!lookups.ready ? (
            <Stack sx={{ alignItems: 'center', py: 6 }}>
              <CircularProgress size={28} />
            </Stack>
          ) : (
            <MembersPicker
              users={lookups.users}
              userIds={draftUserIds}
              types={draftTypes}
              onToggleUser={toggleDraftUser}
              onToggleType={toggleDraftType}
            />
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="solid" color={ACCENT.red} onClick={closeMembers} disabled={saving}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} onClick={saveMembers} disabled={saving}>
            บันทึก
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
