'use client';

import * as React from 'react';
import { Box, Card, Stack, Typography } from '@mui/material';
import type { GridColDef } from '@mui/x-data-grid';
import DataTable, { orderColumn } from '@/components/common/DataTable';
import { softCard } from '@/theme/surfaces';
import type { GroupDto } from '@/models';
import { GroupActions, MemberAvatars, RoleSummary } from './GroupCard';

export const GROUP_LIST_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

/** มุมมองแบบรายการของกลุ่ม — server แบ่งหน้าให้ `page` เริ่มที่ 1 */
export default function GroupListTable({
  rows,
  total,
  loading = false,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  showCourse,
  canManage,
  onEdit,
  onDelete,
}: {
  rows: GroupDto[];
  total: number;
  loading?: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  showCourse: boolean;
  canManage: boolean;
  onEdit: (group: GroupDto) => void;
  onDelete: (group: GroupDto) => void;
}) {
  const offset = (page - 1) * pageSize;
  const columns = React.useMemo(() => {
    const cols: GridColDef<GroupDto>[] = [
    orderColumn<GroupDto>(offset),
    {
      field: 'name',
      headerName: 'ชื่อกลุ่ม',
      flex: 1.4,
      minWidth: 220,
      renderCell: ({ row }) => (
        <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25, height: '100%' }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }}>{row.name}</Typography>
          {showCourse && (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.3 }}>
              {row.course.code} {row.course.name}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      field: 'members',
      headerName: 'สมาชิก',
      width: 210,
      renderCell: ({ row }) => (
        <Stack sx={{ justifyContent: 'center', height: '100%' }}>
          {row.members.length > 0
            ? <MemberAvatars members={row.members} max={6} size={28} />
            : <Typography variant="body2" color="text.secondary">ยังไม่มีสมาชิก</Typography>}
        </Stack>
      ),
    },
    {
      field: 'roles',
      headerName: 'บทบาท',
      flex: 1,
      minWidth: 260,
      renderCell: ({ row }) => <Stack sx={{ justifyContent: 'center', height: '100%' }}><RoleSummary members={row.members} /></Stack>,
    },
    {
      field: 'count',
      headerName: 'จำนวน',
      width: 90,
      align: 'right',
      headerAlign: 'right',
      valueGetter: (_, row) => `${row.members.length} คน`,
    },
    ];
    if (canManage) cols.push({
      field: 'actions',
      headerName: 'จัดการ',
      width: 100,
      align: 'center',
      headerAlign: 'center',
      disableColumnMenu: true,
      renderCell: ({ row }) => (
        <Box onClick={(event) => event.stopPropagation()}>
          <GroupActions group={row} onEdit={() => onEdit(row)} onDelete={() => onDelete(row)} />
        </Box>
      ),
    });
    return cols.map((col): GridColDef<GroupDto> => ({ ...col, sortable: false }));
  }, [offset, showCourse, canManage, onEdit, onDelete]);

  return (
    <Card sx={[softCard, { p: { xs: 1, sm: 1.5 } }]}>
      <DataTable<GroupDto>
        rows={rows}
        columns={columns}
        loading={loading}
        getRowId={(row) => `${row.course.id}-${row.id}`}
        rowCount={total}
        paginationMode="server"
        paginationModel={{ page: page - 1, pageSize }}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        onPaginationModelChange={(model) => {
          if (model.pageSize !== pageSize) onPageSizeChange(model.pageSize);
          else onPageChange(model.page + 1);
        }}
        noRowsLabel="ไม่พบกลุ่ม"
      />
    </Card>
  );
}
