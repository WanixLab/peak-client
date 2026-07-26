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
