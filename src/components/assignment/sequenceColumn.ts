import type { GridColDef, GridValidRowModel } from '@mui/x-data-grid';

export function sequenceColumn<R extends GridValidRowModel>(): GridColDef<R> {
  return { field: '__sequence', headerName: 'ลำดับ', width: 85, align: 'center', headerAlign: 'center', sortable: false, filterable: false, disableColumnMenu: true, resizable: false, hideable: false, renderCell: (params) => params.api.getRowIndexRelativeToVisibleRows(params.id) + 1 };
}
