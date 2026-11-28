'use client';

import * as React from 'react';
import { thaiGridLocaleText } from '@/theme/dataGrid';
import { DataGrid, type DataGridProps, type GridColDef, type GridValidRowModel } from '@mui/x-data-grid';
import { alpha, type Theme } from '@mui/material/styles';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import type { SvgIconComponent } from '@mui/icons-material';
import EmptyState from '@/components/common/EmptyState';
import { Box } from '@mui/material';

/**
 * The app's standard list grid — a MUI `DataGrid` with the shared borderless
 * treatment and a soft primary-tinted header row, so every feature list reads
 * the same in light and dark mode.
 *
 * Everything else is a plain `DataGrid` prop, and `sx` is merged on top for the
 * odd page that needs a tweak. When `onRowClick` is set the rows get a pointer
 * cursor and a trailing chevron (see `rowOpenColumn`), so clickable lists are
 * recognisable at a glance.
 *
 * @example
 * <DataTable rows={rows} columns={columns} getRowId={(r) => r.id}
 *            loading={loading} noRowsLabel="ไม่พบผู้ใช้งาน" rowHeight={76} />
 */
export interface DataTableProps<R extends GridValidRowModel> extends DataGridProps<R> {
  /** Empty-state text — Thai, and specific to what the list holds. */
  noRowsLabel: string;
  /** คำอธิบายใต้หัวข้อของหน้าว่าง (ถ้ามี) */
  noRowsDescription?: React.ReactNode;
  /** ไอคอนของหน้าว่าง ค่าเริ่มต้นเป็นถาดว่าง */
  noRowsIcon?: SvgIconComponent;
  /** ปุ่มในหน้าว่าง เช่น ล้างตัวกรอง หรือเพิ่มรายการแรก */
  noRowsActions?: React.ReactNode;
  /** สีไอคอนของหน้าว่าง (เช่น ACCENT.red เมื่อโหลดไม่สำเร็จ) */
  noRowsColor?: string;
  /** `data-testid` ของหน้าว่าง ค่าเริ่มต้น `<testId>-empty` */
  noRowsTestId?: string;
  /**
   * `data-testid` on the grid root for Playwright, and `<testId>-row` on every row. (A plain `data-testid`
   * prop is dropped — DataGrid only forwards `slotProps.root` to the DOM.)
   */
  testId?: string;
}

export default function DataTable<R extends GridValidRowModel>({
  noRowsLabel,
  noRowsDescription,
  noRowsIcon,
  noRowsActions,
  noRowsColor,
  noRowsTestId,
  sx,
  slots,
  columnHeaderHeight = 56,
  rowHeight = 72,
  pageSizeOptions = [10, 25, 50],
  initialState,
  slotProps,
  localeText,
  testId,
  columns,
  ...props
}: DataTableProps<R>) {
  const clickable = Boolean(props.onRowClick);
  const shownColumns = React.useMemo(
    () => (clickable ? [...columns, rowOpenColumn<R>()] : columns),
    [clickable, columns],
  );
  const emptySlots = React.useMemo(
    () => gridEmptySlots(noRowsLabel, noRowsDescription, noRowsIcon, testId, { actions: noRowsActions, color: noRowsColor, testId: noRowsTestId }),
    [noRowsLabel, noRowsDescription, noRowsIcon, testId, noRowsActions, noRowsColor, noRowsTestId],
  );
  return (
    <DataGrid<R>
      disableRowSelectionOnClick
      slots={{ ...emptySlots, ...slots }}
      columns={shownColumns}
      columnHeaderHeight={columnHeaderHeight}
      rowHeight={rowHeight}
      pageSizeOptions={pageSizeOptions}
      initialState={{
        pagination: { paginationModel: { pageSize: 10, page: 0 } },
        ...initialState,
      }}
      localeText={{ ...thaiGridLocaleText, noRowsLabel, paginationRowsPerPage: 'แถวต่อหน้า:', ...localeText }}
      slotProps={{
        ...slotProps,
        root: { ...slotProps?.root, ...(testId ? { 'data-testid': testId } : {}) },
        row: { ...slotProps?.row, ...(testId ? { 'data-testid': `${testId}-row` } : {}) },
        pagination: {
          showFirstButton: true,
          showLastButton: true,
          labelDisplayedRows: ({ from, to, count }: { from: number; to: number; count: number }) => `${from}–${to} จาก ${count === -1 ? `มากกว่า ${to}` : count}`,
          ...slotProps?.pagination,
        },
      }}
      sx={[
        (theme) => ({
          border: 'none',
          width: '100%',
          '--DataGrid-overlayHeight': `${noRowsActions ? GRID_EMPTY_HEIGHT_WITH_ACTIONS : GRID_EMPTY_HEIGHT}px`,
          minWidth: 0,
          '& .MuiDataGrid-cell': {
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden',
            borderBottom: 'none',
            py: 0,
          },
          '& .MuiDataGrid-columnHeaders': { borderBottom: 'none' },
          '& .MuiDataGrid-footerContainer': { borderTop: 'none' },
          '& .MuiDataGrid-columnHeader': {
            backgroundColor: alpha(theme.palette.primary.main, 0.08),
          },
          '& .MuiDataGrid-columnHeaderTitle': { color: theme.palette.primary.main },
        }),
        ...(clickable ? [rowOpenSx] : []),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    />
  );
}

/** ความสูงของพื้นที่หน้าว่างในตาราง ให้ EmptyState มีที่พอ */
export const GRID_EMPTY_HEIGHT = 240;
/** เมื่อหน้าว่างมีปุ่ม ต้องการพื้นที่มากขึ้น */
export const GRID_EMPTY_HEIGHT_WITH_ACTIONS = 300;

/**
 * slot `noRowsOverlay` / `noResultsOverlay` ของ DataGrid ที่แสดง EmptyState
 * ใช้กับ DataGrid ตรงๆ ได้ด้วย คู่กับ `'--DataGrid-overlayHeight'` ใน sx
 */
export function gridEmptySlots(
  title: React.ReactNode,
  description?: React.ReactNode,
  icon?: SvgIconComponent,
  testId?: string,
  extra: { actions?: React.ReactNode; color?: string; testId?: string } = {},
) {
  const emptyTestId = extra.testId ?? (testId ? `${testId}-empty` : undefined);
  const NoRows = () => <Box sx={{ p: 2, height: '100%', display: 'flex' }}><EmptyState fill size="sm" title={title} description={description} icon={icon} color={extra.color} actions={extra.actions} testId={emptyTestId} /></Box>;
  const NoResults = () => <Box sx={{ p: 2, height: '100%', display: 'flex' }}><EmptyState fill size="sm" title="ไม่พบข้อมูลที่ตรงกับตัวกรอง" description="ลองเปลี่ยนคำค้นหาหรือตัวกรอง" icon={SearchOffRoundedIcon} testId={testId ? `${testId}-empty` : undefined} /></Box>;
  return { noRowsOverlay: NoRows, noResultsOverlay: NoResults };
}

/**
 * The leading "ลำดับ" column every list starts with. It numbers rows as they
 * are *currently shown* (after sorting and filtering), so it is deliberately
 * not sortable and carries no field of its own. With server-side pagination
 * pass `offset` (`page * pageSize`) so numbering continues across pages.
 */
export function orderColumn<R extends GridValidRowModel>(offset = 0): GridColDef<R> {
  return {
    field: 'order',
    headerName: 'ลำดับ',
    width: 72,
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    align: 'center',
    headerAlign: 'center',
    renderCell: (params) => offset + params.api.getRowIndexRelativeToVisibleRows(params.id) + 1,
  };
}

/**
 * Trailing chevron that marks a row as clickable. It is only a hint — the whole
 * row opens on click — so it is not a button. `DataTable` adds it whenever
 * `onRowClick` is set; grids built on a plain `DataGrid` add it themselves along
 * with `rowOpenSx`.
 */
export function rowOpenColumn<R extends GridValidRowModel>(): GridColDef<R> {
  return {
    field: '__open',
    headerName: '',
    width: 48,
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    align: 'center',
    renderCell: () => (
      <ChevronRightRoundedIcon
        className="row-open-indicator"
        aria-hidden
        sx={{ fontSize: 22, color: 'text.disabled', transition: 'color .15s ease, transform .15s ease' }}
      />
    ),
  };
}

/** Pointer cursor and the chevron's hover state, for grids with clickable rows. */
export const rowOpenSx = (theme: Theme) => ({
  '& .MuiDataGrid-row': { cursor: 'pointer' },
  '& .MuiDataGrid-row:hover .row-open-indicator': {
    color: theme.palette.primary.main,
    transform: 'translateX(2px)',
  },
});
