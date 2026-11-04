'use client';

import { MenuItem, Pagination, Select, Stack, Typography } from '@mui/material';
import {
  gridPageSelector,
  gridPageSizeSelector,
  gridPaginationRowCountSelector,
  useGridApiContext,
  useGridSelector,
} from '@mui/x-data-grid';

export interface ListPaginationProps {
  /** Total number of items across every page. */
  count: number;
  /** Zero-based page. */
  page: number;
  rowsPerPage: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  rowsPerPageOptions?: number[];
  /** Noun after the count, e.g. "รายการ". */
  unit?: string;
}

/**
 * Thai pagination bar: "แสดง 1–10 จาก 42 รายการ", a page-size picker and
 * numbered pages (first / last / neighbours always reachable in one click).
 */
export default function ListPagination({ count, page, rowsPerPage, onPageChange, onRowsPerPageChange, rowsPerPageOptions = [10, 25, 50], unit = 'รายการ' }: ListPaginationProps) {
  const pageCount = Math.max(1, Math.ceil(count / rowsPerPage));
  const from = count ? page * rowsPerPage + 1 : 0;
  const to = Math.min(count, (page + 1) * rowsPerPage);

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%', px: { xs: 1, sm: 2 }, py: 1.25 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Typography variant="body2" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          แสดง <b>{from}–{to}</b> จาก <b>{count}</b> {unit}
        </Typography>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">หน้าละ</Typography>
          <Select
            size="small"
            value={rowsPerPage}
            onChange={(event) => onRowsPerPageChange(Number(event.target.value))}
            inputProps={{ 'aria-label': 'จำนวนต่อหน้า' }}
            sx={{ fontSize: 14, '& .MuiSelect-select': { py: 0.5, pl: 1.25 } }}
          >
            {rowsPerPageOptions.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
          </Select>
        </Stack>
      </Stack>
      {pageCount > 1 && (
        <Pagination
          count={pageCount}
          page={page + 1}
          onChange={(_, value) => onPageChange(value - 1)}
          color="primary"
          shape="rounded"
          siblingCount={1}
          boundaryCount={1}
          showFirstButton={pageCount > 5}
          showLastButton={pageCount > 5}
          getItemAriaLabel={(type, value) => (type === 'page' ? `หน้า ${value}` : type === 'next' ? 'หน้าถัดไป' : type === 'previous' ? 'หน้าก่อนหน้า' : type === 'first' ? 'หน้าแรก' : 'หน้าสุดท้าย')}
        />
      )}
    </Stack>
  );
}

/** The same bar as the footer of a MUI DataGrid — `slots={{ pagination: DataGridListPagination }}`. */
export function DataGridListPagination() {
  const apiRef = useGridApiContext();
  const page = useGridSelector(apiRef, gridPageSelector);
  const pageSize = useGridSelector(apiRef, gridPageSizeSelector);
  const rowCount = useGridSelector(apiRef, gridPaginationRowCountSelector);
  return (
    <ListPagination
      count={rowCount}
      page={page}
      rowsPerPage={pageSize}
      onPageChange={(next) => apiRef.current.setPage(next)}
      onRowsPerPageChange={(size) => apiRef.current.setPageSize(size)}
    />
  );
}
