'use client';

import * as React from 'react';
import { thaiGridLocaleText } from '@/theme/dataGrid';
import { DataGrid, type DataGridProps, type GridColDef, type GridValidRowModel } from '@mui/x-data-grid';
import { alpha, type Theme } from '@mui/material/styles';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';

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
  /**
   * `data-testid` on the grid root for Playwright, and `<testId>-row` on every row. (A plain `data-testid`
   * prop is dropped — DataGrid only forwards `slotProps.root` to the DOM.)
   */
  testId?: string;
}

export default function DataTable<R extends GridValidRowModel>({
  noRowsLabel,
  sx,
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
  return (
    <DataGrid<R>
      disableRowSelectionOnClick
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
