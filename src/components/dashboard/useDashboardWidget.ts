'use client';

import * as React from 'react';
import { errorMessage } from '@/utils/errorMessage';
import { PAGE_SIZE_OPTIONS } from '@/components/charts/ChartPagination';

/**
 * โหลดข้อมูลของ widget เดียว: เรียก `load` ใหม่เมื่อ `key` เปลี่ยน (ตัวกรอง/หน้า/ขนาด) หรือเมื่อ `version` เพิ่ม (ปุ่มรีเฟรช)
 * ระหว่างโหลดรอบถัดไปยังคงข้อมูลเดิมไว้ ไม่กระพริบ
 */
export function useDashboardWidget<T>(load: () => Promise<T>, key: string, version: number) {
  const requestKey = `${key}#${version}`;
  const [state, setState] = React.useState<{ data: T | null; error: string; doneKey: string | null }>({ data: null, error: '', doneKey: null });
  const run = React.useEffectEvent(() => load());

  React.useEffect(() => {
    let active = true;
    run()
      .then((data) => { if (active) setState({ data, error: '', doneKey: requestKey }); })
      .catch((err: unknown) => {
        if (active) setState((prev) => ({ ...prev, error: errorMessage(err, 'โหลดข้อมูลไม่สำเร็จ'), doneKey: requestKey }));
      });
    return () => { active = false; };
  }, [requestKey]);

  return { data: state.data, error: state.error, loading: state.doneKey !== requestKey };
}

/** สถานะหน้า/ขนาดของ widget ที่แบ่งหน้าฝั่ง server; กลับไปหน้า 1 เมื่อตัวกรองเปลี่ยน */
export function useServerPage(filterKey: string) {
  const [page, setPage] = React.useState(1);
  const [size, setSizeState] = React.useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [lastFilter, setLastFilter] = React.useState(filterKey);
  if (lastFilter !== filterKey) {
    setLastFilter(filterKey);
    setPage(1);
  }
  const setSize = React.useCallback((next: number) => { setSizeState(next); setPage(1); }, []);
  return { page, size, setPage, setSize };
}
