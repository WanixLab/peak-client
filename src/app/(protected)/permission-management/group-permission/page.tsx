'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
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
import { type GridColDef, type GridPaginationModel, type GridRenderCellParams, type GridSortModel } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import DraftsOutlinedIcon from '@mui/icons-material/DraftsOutlined';
import PauseCircleOutlineRoundedIcon from '@mui/icons-material/PauseCircleOutlineRounded';
import type { SvgIconComponent } from '@mui/icons-material';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import PersonAddIcon from '@mui/icons-material/PersonAddAltOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import FilterBar from '@/components/common/FilterBar';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import DataTable, { orderColumn } from '@/components/common/DataTable';
import { MembersPicker } from '@/components/group-permission/sections/MembersSection';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { useGroupPermissionLookups } from '@/hooks/useGroupPermissionLookups';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { ToastMessage } from '@/components/common/AppToast';
import {
  deleteGroupPermission,
  fetchGroupPermissions,
  selectGroupPermissions,
  selectGroupPermissionSaving,
  selectGroupPermissionsStatus,
  selectGroupPermissionsTotal,
  updateGroupPermission,
} from '@/redux/slices/groupPermissionSlice';
import type { GroupPermissionListItemDto } from '@/models';
import * as groupPermissionService from '@/services/groupPermissionService';
import { STATUS_META, statusColor } from '@/config';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';


const STATUS_ICONS: Record<string, SvgIconComponent> = {
  ACTIVE: CheckCircleRoundedIcon,
  DRAFT: DraftsOutlinedIcon,
  INACTIVE: PauseCircleOutlineRoundedIcon,
};

const statusIcon = (code: string | null) => STATUS_ICONS[code ?? ''] ?? PauseCircleOutlineRoundedIcon;

/** Order-insensitive equality for two id lists. */
const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

export default function GroupPermissionPage() {
  const router = useRouter();
  const { canManage, isViewOnly } = usePagePermission();
  const dispatch = useAppDispatch();
  const groups = useAppSelector(selectGroupPermissions);
  const status = useAppSelector(selectGroupPermissionsStatus);
  const listError = useAppSelector((state) => state.groupPermission.error);
  const loadError = status === 'failed' ? (listError || 'โหลดรายการกลุ่มสิทธิ์ไม่สำเร็จ') : '';
  const totalCount = useAppSelector(selectGroupPermissionsTotal);
  const saving = useAppSelector(selectGroupPermissionSaving);
  const [savingMembers, setSavingMembers] = React.useState(false);
  // The member dialog edits users inline, so it needs the user list too.
  const lookups = useGroupPermissionLookups();
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  // เรียงที่ server ตามหัวคอลัมน์ที่กด
  const [sortModel, setSortModel] = React.useState<GridSortModel>([]);

  React.useEffect(() => {
    // A new search starts again from the first page.
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  /** Fetch the current page; `keyword` is matched against the group name on the server. */
  const reload = React.useCallback(() => {
    void dispatch(fetchGroupPermissions({
      page: pagination.page,
      pageSize: pagination.pageSize,
      keyword: debouncedSearch,
      statusCode: statusFilter === 'all' ? undefined : statusFilter,
      sortField: sortModel[0]?.field,
      sortDir: sortModel[0]?.sort ?? undefined,
    }));
  }, [debouncedSearch, dispatch, pagination, sortModel, statusFilter]);

  React.useEffect(() => {
    reload();
  }, [reload]);

  // "เพิ่มคน" dialog — edits a group's members without leaving the list.
  const [memberTarget, setMemberTarget] = React.useState<GroupPermissionListItemDto | null>(null);
  // Members aren't in the list rows — fetched when the dialog opens (null = loading).
  const [memberIds, setMemberIds] = React.useState<string[] | null>(null);
  const [draftUserIds, setDraftUserIds] = React.useState<string[]>([]);
  const [draftTypes, setDraftTypes] = React.useState<string[]>([]);

  const openMembers = async (g: GroupPermissionListItemDto) => {
    setMemberTarget(g);
    setMemberIds(null);
    setDraftUserIds([]);
    setDraftTypes([]);
    try {
      const ids = (await groupPermissionService.get(g.id)).users.map((u) => u.id);
      setMemberIds(ids);
      setDraftUserIds(ids);
    } catch (err) {
      setMemberTarget(null);
      await alert.error('โหลดสมาชิกไม่สำเร็จ', String(err));
    }
  };

  const toggleDraftUser = (id: string) =>
    setDraftUserIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleDraftType = (id: string) =>
    setDraftTypes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  /** Same members as when the dialog opened? Used to warn before discarding. */
  const membersDirty =
    memberTarget != null && memberIds != null && !sameSet(draftUserIds, memberIds);

  /** Close the member dialog — always confirm; stronger warning when edited. */
  const closeMembers = async () => {
    // Non-dismissible so Escape can't discard.
    const leave = await alert.confirm(
      membersDirty ? 'ปิดหน้าต่างนี้โดยไม่บันทึก?' : 'ปิดหน้าต่างนี้?',
      membersDirty
        ? 'การเปลี่ยนแปลงสมาชิกที่ยังไม่บันทึกจะหายไป'
        : 'ต้องการปิดหน้าต่างนี้ใช่หรือไม่',
      {
        icon: 'warning',
        confirmText: membersDirty ? 'ปิดโดยไม่บันทึก' : 'ปิดหน้าต่างนี้',
        cancelText: 'อยู่หน้านี้ต่อ',
        dismissible: false,
      },
    );
    if (leave) setMemberTarget(null);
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
    setSavingMembers(true);
    try {
      await dispatch(
        updateGroupPermission({ id: memberTarget.id, input: { user_ids: draftUserIds } }),
      ).unwrap();
      setSavingMembers(false);
      setMemberTarget(null);
      await alert.success('บันทึกสมาชิกแล้ว', `ปรับปรุงสมาชิกของกลุ่ม “${memberTarget.name}” เรียบร้อย`);
    } catch (err) {
      setSavingMembers(false);
      await alert.error('บันทึกไม่สำเร็จ', String(err));
    }
  };

  const goAdd = () => router.push('/permission-management/group-permission/add');
  const goEdit = React.useCallback(
    (id: string) => router.push(`/permission-management/group-permission/edit/${id}`),
    [router],
  );

  /** Confirm, then delete a group and report the result. */
  const requestDelete = React.useCallback(async (g: GroupPermissionListItemDto) => {
    const ok = await alert.confirm(
      'ลบกลุ่มสิทธิ์',
      `ลบกลุ่ม “${g.name}”? สมาชิกจะไม่ได้รับสิทธิ์จากกลุ่มนี้อีก การกระทำนี้ย้อนกลับไม่ได้`,
      { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true },
    );
    if (!ok) return;
    try {
      await pageLoading.run(() => dispatch(deleteGroupPermission(g.id)).unwrap(), PAGE_LOADING.remove);
      reload();
      await alert.success('ลบแล้ว', `ลบกลุ่ม “${g.name}” เรียบร้อย`);
    } catch (err) {
      await alert.error('ลบไม่สำเร็จ', String(err));
    }
  }, [dispatch, reload]);

  const columns = React.useMemo<GridColDef<GroupPermissionListItemDto>[]>(() => {
    const base: GridColDef<GroupPermissionListItemDto>[] = [
      orderColumn<GroupPermissionListItemDto>(pagination.page * pagination.pageSize),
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
        renderCell: (params: GridRenderCellParams<GroupPermissionListItemDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center' }}>
            <Typography variant="body2" color="text.secondary" noWrap>
              {params.row.description || '-'}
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
        renderCell: (params: GridRenderCellParams<GroupPermissionListItemDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="body2" data-testid="group-permissions-row-members-count" sx={{ fontVariantNumeric: 'tabular-nums' }}>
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
        renderCell: (params: GridRenderCellParams<GroupPermissionListItemDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Typography variant="body2" data-testid="group-permissions-row-menus-count" sx={{ fontVariantNumeric: 'tabular-nums' }}>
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
        valueGetter: (_value, row) => row.status.name,
        renderCell: (params: GridRenderCellParams<GroupPermissionListItemDto>) => (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
            <Chip
              size="sm"
              variant="plain"
              testId="group-permissions-row-status-chip"
              color={statusColor(params.row.status.code)}
              icon={statusIcon(params.row.status.code)}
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
        renderCell: (params: GridRenderCellParams<GroupPermissionListItemDto>) => {
          // กลุ่มระบบ หรือกลุ่มที่ตัวเองอยู่ แก้ไม่ได้ (server ตอบ can_manage)
          const rowManageable = params.row.can_manage !== false;
          if (!rowManageable) {
            return (
              <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'center' }}>
                <Tooltip title={params.row.is_system ? 'กลุ่มระบบ แก้ได้เฉพาะผู้จัดการระบบ' : 'แก้กลุ่มที่ตัวเองอยู่ไม่ได้'}>
                  <Typography variant="caption" color="text.disabled">แก้ไม่ได้</Typography>
                </Tooltip>
              </Stack>
            );
          }
          return (
          <Stack direction="row" spacing={0.25} sx={{ height: '100%', alignItems: 'center', justifyContent: 'center' }}>
            {canManage && (
            <Tooltip title="เพิ่มคน">
              <IconButton
                size="small"
                data-testid="group-permissions-row-members-button"
                onClick={() => void openMembers(params.row)}
                sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.08) } }}
              >
                <PersonAddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            )}
            {canManage && (
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                data-testid="group-permissions-row-edit-button"
                onClick={() => goEdit(params.row.id)}
                sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            )}
            {canManage && !params.row.is_system && (
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                data-testid="group-permissions-row-delete-button"
                onClick={() => requestDelete(params.row)}
                sx={{ color: 'error.main', '&:hover': { color: 'error.main', bgcolor: alpha('#ef4444', 0.08) } }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            )}
          </Stack>
          );
        },
      });
    }
    return base;
  }, [canManage, goEdit, pagination.page, pagination.pageSize, requestDelete]);

  if (status === 'idle' || (status === 'loading' && groups.length === 0)) return <PageSkeleton filter={{ fields: 1 }} variant="list" />;

  return (
    <>
      <Stack spacing={3}>
        <PageHeader
          testId="group-permissions-header"
          eyebrow="สิทธิ์กลุ่มผู้ใช้"
          title="สิทธิ์กลุ่มผู้ใช้"
          icon={AdminPanelSettingsOutlinedIcon}
          description={isViewOnly
            ? 'ดูกลุ่มสิทธิ์ เมนู สมาชิก และขอบเขตการมองเห็น (สิทธิ์ดูอย่างเดียว)'
            : 'กำหนดกลุ่มสิทธิ์ — เมนูที่เข้าถึงได้ สมาชิกในกลุ่ม และขอบเขตคณะ/สาขาที่มองเห็น'}
          actions={canManage ? (
            <Button variant="solid" color="#ffffff" startIcon={AddIcon} data-testid="group-permissions-add-button" onClick={goAdd} fullWidth>
              เพิ่มกลุ่มสิทธิ์
            </Button>
          ) : undefined}
        />

      <FilterBar
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อกลุ่มสิทธิ์…' }}
        filters={[{
          key: 'status',
          label: 'สถานะ',
          value: statusFilter,
          onChange: (value: string) => { setStatusFilter(value); setPagination((current) => ({ ...current, page: 0 })); },
          minWidth: 160,
          options: [
            { value: 'all', label: 'ทุกสถานะ' },
            ...(['ACTIVE', 'DRAFT', 'INACTIVE'] as const).map((code) => ({ value: code, label: STATUS_META.status[code].label })),
          ],
        }]}
        active={search.trim() !== '' || statusFilter !== 'all'}
        onReset={() => { setSearch(''); setStatusFilter('all'); setPagination((current) => ({ ...current, page: 0 })); }}
        testId="group-permissions"
      />

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        {loadError && <ToastMessage message={loadError} testId="group-permission-error" onRetry={reload} />}
        <DataTable<GroupPermissionListItemDto>
          loadError={loadError} onRetry={reload}
          rows={groups}
          columns={columns}
          getRowId={(row) => row.id}
          loading={status === 'loading'}
          rowCount={totalCount}
          paginationMode="server"
          paginationModel={pagination}
              sortingMode="server"
              sortModel={sortModel}
              onSortModelChange={(model) => { setSortModel(model); setPagination((current) => ({ ...current, page: 0 })); }}
          onPaginationModelChange={setPagination}
          columnHeaderHeight={64}
          noRowsLabel="ไม่พบกลุ่มสิทธิ์"
          noRowsActions={canManage ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="group-permissions-empty-add-button" onClick={goAdd}>เพิ่มกลุ่มสิทธิ์</Button> : undefined}
          testId="group-permissions-table"
        />
      </Card>

      <Dialog open={Boolean(memberTarget)} onClose={closeMembers} maxWidth="lg" fullWidth data-testid="group-permissions-members-dialog">
        <DialogTitle>
          เพิ่มสมาชิก
          {memberTarget && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
              — {memberTarget.name}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent dividers>
          {!lookups.ready || memberIds == null ? (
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
          <Button variant="solid" color={ACCENT.red} data-testid="group-permissions-members-cancel-button" onClick={closeMembers} disabled={saving}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} data-testid="group-permissions-members-save-button" onClick={saveMembers} disabled={saving || memberIds == null}>
            บันทึก
          </Button>
        </DialogActions>
        </Dialog>
      </Stack>

      <PageLoadingOverlay
        open={savingMembers}
        title="กำลังบันทึกสมาชิก"
        description="กรุณารอสักครู่ ระบบกำลังปรับปรุงสมาชิกของกลุ่มสิทธิ์"
      />
    </>
  );
}
