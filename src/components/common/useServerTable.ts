'use client';

import * as React from 'react';
import type { GridPaginationModel, GridSortModel } from '@mui/x-data-grid';

/** Query every server-paged list receives (zero-based page, as the backend expects). */
export interface ServerTableQuery {
  page: number;
  page_size: number;
  sort_field?: string;
  sort_dir?: 'asc' | 'desc';
}

export interface ServerTablePage<T> {
  items: T[];
  total_count: number;
}

/**
 * State for a DataGrid that fetches only the page it shows: pagination, header
 * sorting, loading/error and a `reload()`. `filters` is any serialisable value
 * (search, selects …); changing it re-fetches from the first page.
 *
 * Spread `gridProps` onto `DataTable`.
 */
export function useServerTable<R extends ServerTablePage<unknown>>(
  fetchPage: (query: ServerTableQuery) => Promise<R>,
  filters: unknown,
  { pageSize = 10, defaultSort = [] as GridSortModel } = {},
) {
  type Row = R['items'][number];
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize });
  const [sortModel, setSortModel] = React.useState<GridSortModel>(defaultSort);
  const [loaded, setLoaded] = React.useState<{ key: string; result: R | null; error: string } | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);
  const fetchRef = React.useRef(fetchPage);
  React.useEffect(() => {
    fetchRef.current = fetchPage;
  });

  // ตัวกรองเปลี่ยน → กลับไปหน้าแรก (ปรับ state ระหว่าง render ตามแบบ "previous value")
  const filterKey = JSON.stringify(filters);
  const [prevFilterKey, setPrevFilterKey] = React.useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    if (pagination.page !== 0) setPagination({ ...pagination, page: 0 });
  }

  const sort = sortModel[0]?.sort ? sortModel[0] : undefined;
  const requestKey = JSON.stringify([pagination.page, pagination.pageSize, sort?.field, sort?.sort, filterKey, reloadKey]);

  React.useEffect(() => {
    let cancelled = false;
    fetchRef
      .current({
        page: pagination.page,
        page_size: pagination.pageSize,
        sort_field: sort?.field,
        sort_dir: sort?.sort ?? undefined,
      })
      .then((result) => {
        if (!cancelled) setLoaded({ key: requestKey, result, error: '' });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoaded((current) => ({
            key: requestKey,
            result: current?.result ?? null,
            error: err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ',
          }));
        }
      });
    return () => {
      cancelled = true;
    };
    // requestKey covers every input of the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey]);

  const reload = React.useCallback(() => setReloadKey((key) => key + 1), []);
  const result = loaded?.result ?? null;
  const loading = loaded?.key !== requestKey;
  const rows = (result?.items ?? []) as Row[];

  return {
    result,
    rows,
    total: result?.total_count ?? 0,
    loading,
    /** true only before the first response arrives — show PageSkeleton then */
    initialLoading: loaded === null,
    error: loaded?.error ?? '',
    reload,
    pagination,
    setPagination,
    sortModel,
    gridProps: {
      rows,
      rowCount: result?.total_count ?? 0,
      loading,
      paginationMode: 'server' as const,
      sortingMode: 'server' as const,
      paginationModel: pagination,
      onPaginationModelChange: setPagination,
      sortModel,
      onSortModelChange: (model: GridSortModel) => {
        setSortModel(model);
        setPagination((current) => ({ ...current, page: 0 }));
      },
    },
  };
}

/** Debounced copy of a value (for search boxes driving server queries). */
export function useDebounced<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timeout);
  }, [value, delay]);
  return debounced;
}
