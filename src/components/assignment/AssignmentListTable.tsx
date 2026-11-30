'use client';

import * as React from 'react';
import { Box, Card, LinearProgress, Stack, Typography } from '@mui/material';
import type { GridColDef, GridSortModel } from '@mui/x-data-grid';
import Chip from '@/components/common/Chip';
import { ASSIGNMENT_STATUS_META } from '@/data/formManagement';
import DataTable, { orderColumn, type DataTableProps } from '@/components/common/DataTable';
import type { EvaluatorAssignmentDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { AssignmentMenu, STATUS_ICON, progressOf, typeMetaOf, type AssignmentActions } from './AssignmentCard';
import { alpha } from '@mui/material/styles';
import { dueInfo, percentTone, thaiLongDate } from './formKit';

export const ASSIGNMENT_LIST_PAGE_SIZE = 10;
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

/** Table view of assignments — the alternative to the card grid. `page` is 1-based. */
export default function AssignmentListTable({
  rows,
  page,
  onPageChange,
  pageSize,
  onPageSizeChange,
  busyIds,
  bare = false,
  total,
  loading = false,
  sortModel,
  onSortModelChange,
  noRowsLabel,
  empty,
  ...actions
}: {
  rows: EvaluatorAssignmentDto[];
  page: number;
  onPageChange: (page: number) => void;
  pageSize: number;
  onPageSizeChange: (pageSize: number) => void;
  busyIds: Set<string>;
  /** ไม่ห่อด้วยการ์ด — ใช้เมื่อหน้าวางตารางไว้ในการ์ดเดียวกับแถบค้นหา */
  bare?: boolean;
  /** แถวของหน้านี้เท่านั้น — server แบ่งหน้าและเรียงให้ */
  total: number;
  loading?: boolean;
  sortModel: GridSortModel;
  onSortModelChange: (model: GridSortModel) => void;
  noRowsLabel: string;
  /** รายละเอียดหน้าว่างในตาราง (คำอธิบาย ไอคอน ปุ่ม สี) ส่งต่อให้ DataTable */
  empty?: Pick<DataTableProps<EvaluatorAssignmentDto>, 'noRowsDescription' | 'noRowsIcon' | 'noRowsActions' | 'noRowsColor' | 'noRowsTestId' | 'loadError' | 'onRetry'>;
} & AssignmentActions) {
  const { onEdit, onDelete } = actions;
  const offset = (page - 1) * pageSize;
  const columns = React.useMemo<GridColDef<EvaluatorAssignmentDto>[]>(
    () => [
      orderColumn<EvaluatorAssignmentDto>(offset),
      {
        field: 'title',
        headerName: 'การมอบหมาย',
        flex: 1.6,
        minWidth: 240,
        renderCell: ({ row }) => (
          <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
            <Typography variant="body2" noWrap sx={{ fontWeight: 600, lineHeight: 1.4 }}>{row.title}</Typography>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ lineHeight: 1.3 }}>
              {row.course.course_code} {row.course.name}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'status',
        headerName: 'สถานะ',
        width: 140,
        renderCell: ({ row }) => {
          const meta = ASSIGNMENT_STATUS_META[row.status];
          return <Chip icon={STATUS_ICON[row.status]} label={meta.label} color={meta.color} variant="plain" size="sm" />;
        },
      },
      {
        field: 'type',
        headerName: 'ประเภท',
        width: 130,
        renderCell: ({ row }) => {
          const meta = typeMetaOf(row);
          return <Chip label={meta.label} color={meta.color} variant="plain" size="sm" />;
        },
      },
      {
        field: 'form',
        headerName: 'แบบฟอร์ม / เกณฑ์',
        flex: 1.2,
        minWidth: 200,
        renderCell: ({ row }) => (
          <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
            <Typography variant="body2" noWrap>{row.form.name}</Typography>
            <Typography variant="caption" noWrap sx={{ color: row.rubric ? 'text.secondary' : ACCENT.amber }}>
              {row.rubric?.name ?? 'ยังไม่มีเกณฑ์'}
            </Typography>
          </Stack>
        ),
      },
      {
        field: 'people',
        headerName: 'ผู้ประเมิน / ผู้ถูกประเมิน',
        width: 170,
        valueGetter: (_, row) => `${row.evaluators.length} คน / ${row.targets.length} ราย`,
      },
      {
        field: 'progress',
        headerName: 'ความคืบหน้า',
        width: 170,
        renderCell: ({ row }) => {
          const pct = progressOf(row);
          return (
            <Stack sx={{ width: '100%', justifyContent: 'center', gap: 0.5 }}>
              <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums' }}>
                <Typography variant="subtitle2" sx={{ color: percentTone(pct) }}>{pct}%</Typography>
                <Typography variant="caption" color="text.secondary">{row.submitted_count} / {row.task_count}</Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={pct}
                sx={{ height: 5, borderRadius: 3, bgcolor: alpha(percentTone(pct), 0.14), '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: percentTone(pct) } }}
              />
            </Stack>
          );
        },
      },
      {
        field: 'due',
        headerName: 'กำหนดส่ง',
        width: 200,
        renderCell: ({ row }) => {
          const due = dueInfo(row.due_at);
          return (
            <Stack sx={{ minWidth: 0, justifyContent: 'center', gap: 0.25 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 500, lineHeight: 1.4 }}>{thaiLongDate(row.due_at)}</Typography>
              <Typography variant="caption" noWrap sx={{ color: due.color, lineHeight: 1.3 }}>{due.label}</Typography>
            </Stack>
          );
        },
      },
      {
        field: 'actions',
        headerName: 'จัดการ',
        width: 100,
        headerAlign: 'center',
        sortable: false,
        disableColumnMenu: true,
        align: 'center',
        renderCell: ({ row }) => (
          <Box onClick={(event) => event.stopPropagation()}>
            <AssignmentMenu a={row} busy={busyIds.has(row.id)} onEdit={onEdit} onDelete={onDelete} />
          </Box>
        ),
      },
    ],
    [offset, busyIds, onEdit, onDelete],
  );

  const table = (
    <>
      <DataTable<EvaluatorAssignmentDto>
        rows={rows}
        loading={loading}
        sortingMode="server"
        sortModel={sortModel}
        onSortModelChange={onSortModelChange}
        columns={columns}
        getRowId={(row) => row.id}
        rowCount={total}
        paginationMode="server"
        paginationModel={{ page: page - 1, pageSize }}
        pageSizeOptions={PAGE_SIZE_OPTIONS}
        onPaginationModelChange={(model) => {
          if (model.pageSize !== pageSize) onPageSizeChange(model.pageSize);
          else onPageChange(model.page + 1);
        }}
        onRowClick={({ row }) => actions.onView(row)}
        noRowsLabel={noRowsLabel}
        {...empty}
        sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      />
    </>
  );
  if (bare) return table;
  return <Card sx={[softCard, { p: { xs: 2, sm: 3 } }]}>{table}</Card>;
}
