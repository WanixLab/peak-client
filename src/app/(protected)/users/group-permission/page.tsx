'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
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
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  GROUP_PERMISSIONS,
  SYSTEM_USERS,
  removeGroupPermission,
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
  const [toDelete, setToDelete] = React.useState<GroupPermission | null>(null);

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

  const handleDelete = () => {
    if (toDelete) {
      removeGroupPermission(toDelete.id);
      setGroups((prev) => prev.filter((g) => g.id !== toDelete.id));
    }
    setToDelete(null);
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
                onClick={() => goEdit(params.row.id)}
                sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.blue, bgcolor: alpha(ACCENT.blue, 0.08) } }}
              >
                <PersonAddIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={() => goEdit(params.row.id)}
                sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.08) } }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                onClick={() => setToDelete(params.row)}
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

      <Dialog open={Boolean(toDelete)} onClose={() => setToDelete(null)} maxWidth="xs" fullWidth>
        <DialogTitle>ลบกลุ่มสิทธิ์</DialogTitle>
        <DialogContent>
          <DialogContentText>
            ลบกลุ่ม <strong>{toDelete?.name}</strong>? สมาชิกจะไม่ได้รับสิทธิ์จากกลุ่มนี้อีก การกระทำนี้ย้อนกลับไม่ได้
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="ghost" color={ACCENT.violet} onClick={() => setToDelete(null)}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.pink} onClick={handleDelete}>
            ลบ
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
