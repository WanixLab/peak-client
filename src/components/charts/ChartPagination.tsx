'use client';

import * as React from 'react';
import { MenuItem, Pagination, Select, Stack, Typography } from '@mui/material';

export const PAGE_SIZE_OPTIONS = [5, 10] as const;

/** แบ่งรายการเป็นหน้า ๆ (เลือกได้หน้าละ 5 หรือ 10) และกลับไปหน้าที่ใช้ได้เมื่อข้อมูลลดลง (เช่น เปลี่ยนตัวกรอง) */
export function usePaged<T>(items: T[], initialPageSize: number = PAGE_SIZE_OPTIONS[0]) {
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSizeState] = React.useState(initialPageSize);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pageCount);
  const visible = React.useMemo(() => items.slice((current - 1) * pageSize, current * pageSize), [current, items, pageSize]);
  const setPageSize = React.useCallback((size: number) => { setPageSizeState(size); setPage(1); }, []);
  return { page: current, setPage, pageCount, visible, total: items.length, pageSize, setPageSize };
}

/** แถบเปลี่ยนหน้าใต้กราฟ/รายการ: "แสดง 1–5 จาก N {unit}" + เลือกจำนวนต่อหน้า + ปุ่มหน้า แสดงตลอดแม้มีหน้าเดียว */
export default function ChartPagination({
  page,
  pageCount,
  total,
  pageSize,
  setPage,
  setPageSize,
  unit = 'รายการ',
}: {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  setPage: (page: number) => void;
  setPageSize?: (size: number) => void;
  unit?: string;
}) {
  return (
    <Stack direction="row" sx={{ mt: 'auto', pt: 1.5, borderTop: '1px solid', borderColor: 'divider', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          แสดง {total > 0 ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, total)} จาก {total} {unit}
        </Typography>
        {setPageSize && (
          <Select
            size="small"
            value={pageSize}
            onChange={(event) => setPageSize(Number(event.target.value))}
            inputProps={{ 'aria-label': 'จำนวนต่อหน้า' }}
            sx={{ fontSize: 12, '& .MuiSelect-select': { py: 0.4, pl: 1, pr: '24px !important' } }}
          >
            {PAGE_SIZE_OPTIONS.map((size) => <MenuItem key={size} value={size} sx={{ fontSize: 12 }}>{size}</MenuItem>)}
          </Select>
        )}
      </Stack>
      <Pagination size="small" shape="rounded" color="primary" count={pageCount} page={page} onChange={(_, value) => setPage(value)} />
    </Stack>
  );
}
