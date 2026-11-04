import type { GridLocaleText } from '@mui/x-data-grid';
import type { Theme } from '@mui/material/styles';
import { alpha } from '@mui/material/styles';
import type { SystemStyleObject } from '@mui/system';

/**
 * Borderless DataGrid styling shared by the academic-data tables (courses,
 * students, academic-term). Tints the header with the primary colour and adds a
 * subtle row-hover so every grid reads the same. Pass as a theme callback:
 * `sx={dataGridSx}`.
 */
export const dataGridSx = (theme: Theme): SystemStyleObject<Theme> => ({
  border: 'none',
  minHeight: 440,
  '& .MuiDataGrid-cell': { borderBottom: 'none' },
  '& .MuiDataGrid-columnHeaders': { borderBottom: 'none' },
  '& .MuiDataGrid-footerContainer': { borderTop: 'none' },
  '& .MuiDataGrid-columnHeader': {
    backgroundColor: alpha(theme.palette.primary.main, 0.08),
  },
  '& .MuiDataGrid-columnHeaderTitle': { color: theme.palette.primary.main },
  '& .MuiDataGrid-row': { transition: 'background-color .15s ease' },
  '& .MuiDataGrid-row:hover': {
    backgroundColor: alpha(theme.palette.primary.main, 0.035),
  },
});

/**
 * Thai DataGrid locale text. The theme sets it as the default, but a grid that
 * passes its own `localeText` replaces the whole object, so spread this first.
 */
export const thaiGridLocaleText: Partial<GridLocaleText> = {
  noRowsLabel: 'ไม่มีข้อมูล',
  paginationRowsPerPage: 'แถวต่อหน้า:',
  paginationDisplayedRows: ({ from, to, count }) => {
    const n = (v: number) => v.toLocaleString('th-TH');
    return `${n(from)}–${n(to)} จาก ${count === -1 ? `มากกว่า ${n(to)}` : n(count)}`;
  },
  paginationItemAriaLabel: (type) =>
    ({ first: 'ไปหน้าแรก', last: 'ไปหน้าสุดท้าย', next: 'ไปหน้าถัดไป', previous: 'ไปหน้าก่อนหน้า' })[type],
  footerRowSelected: (count) => `เลือก ${count.toLocaleString('th-TH')} แถว`,
  columnMenuSortAsc: 'เรียงจากน้อยไปมาก',
  columnMenuSortDesc: 'เรียงจากมากไปน้อย',
  columnMenuUnsort: 'ยกเลิกการเรียง',
  columnMenuHideColumn: 'ซ่อนคอลัมน์',
  columnMenuManageColumns: 'จัดการคอลัมน์',
  columnMenuFilter: 'กรอง',
  columnMenuLabel: 'เมนู',
  columnHeaderSortIconLabel: 'เรียง',
};
