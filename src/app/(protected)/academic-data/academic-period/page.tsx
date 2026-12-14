"use client";

import { ToastMessage } from '@/components/common/AppToast';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Box, Card, Grid, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { type GridColDef, type GridPaginationModel, type GridSortModel } from '@mui/x-data-grid';
import { alpha } from '@mui/material/styles';
import DataTable from '@/components/common/DataTable';
import AddIcon from '@mui/icons-material/AddRounded';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import DateRangeIcon from '@mui/icons-material/DateRangeOutlined';
import EventAvailableIcon from '@mui/icons-material/EventAvailableOutlined';
import PageHeader from '@/components/common/PageHeader';
import FilterBar from '@/components/common/FilterBar';
import KpiCard from '@/components/common/KpiCard';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { usePagePermission } from '@/components/layout/PagePermission';
import type { AcademicTermDto } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  deleteAcademicTerm,
  fetchAcademicTermPage,
  selectAcademicTermPage,
  selectAcademicTermPageError,
  selectAcademicTermPageStatus,
  selectAcademicTermPageSummary,
  selectAcademicTermPageTotal,
} from '@/redux/slices/academicTermSlice';
import PageSkeleton from '@/components/common/PageSkeleton';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { formatThaiDate, toBE, toCE } from '@/utils/buddhistYear';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';

const TERM_LABELS = ['ภาคเรียนที่ 1', 'ภาคเรียนที่ 2', 'ภาคฤดูร้อน'];

export default function AcademicTermPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canManage } = usePagePermission();
  const [yearFilter, setYearFilter] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const terms = useAppSelector(selectAcademicTermPage);
  const totalCount = useAppSelector(selectAcademicTermPageTotal);
  const pageSummary = useAppSelector(selectAcademicTermPageSummary);
  const loadStatus = useAppSelector(selectAcademicTermPageStatus);
  const loadError = useAppSelector(selectAcademicTermPageError);
  const loading = loadStatus === 'loading';
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  // หน้า/ขนาดหน้าคุมจาก state นี้ แล้วส่งไป server — ไม่พึ่ง initialState ของ DataGrid
  const [pagination, setPagination] = React.useState<GridPaginationModel>({ page: 0, pageSize: 10 });
  // เรียงที่ server ตามหัวคอลัมน์ที่กด
  const [sortModel, setSortModel] = React.useState<GridSortModel>([{ field: 'year', sort: 'desc' }]);
  const firstPage = () => setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));

  React.useEffect(() => {
    // A new search starts again from the first page.
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPagination((current) => (current.page === 0 ? current : { ...current, page: 0 }));
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  // ดึงเฉพาะหน้าที่แสดง — ค้นหา กรอง เรียง ทำที่ server
  const reload = React.useCallback(() => dispatch(fetchAcademicTermPage({
    page: pagination.page,
    page_size: pagination.pageSize,
    // ผู้ใช้ค้นด้วย พ.ศ. แต่ server เก็บ ค.ศ. — แปลงเมื่อพิมพ์ปีครบ 4 หลักแบบ พ.ศ.
    keyword: (/^\d{4}$/.test(debouncedSearch) && Number(debouncedSearch) >= 2400 ? String(toCE(debouncedSearch)) : debouncedSearch) || undefined,
    year: yearFilter === 'all' ? undefined : Number(yearFilter),
    sort_field: sortModel[0]?.field,
    sort_dir: sortModel[0]?.sort ?? undefined,
  })), [debouncedSearch, dispatch, pagination, sortModel, yearFilter]);

  React.useEffect(() => {
    // Drop the result of a superseded request (fast paging / typing).
    const request = reload();
    return () => request.abort();
  }, [reload]);

  const changeYearFilter = (value: string) => { setYearFilter(value); firstPage(); };
  const allYears = pageSummary.all_years;
  const latestYear = allYears.length ? String(allYears[0]) : undefined;
  const latestYearBE = latestYear ? String(toBE(latestYear)) : undefined;
  const defaultYear = yearFilter === 'all' ? latestYear : yearFilter;
  const summary = {
    years: pageSummary.years,
    semesters: pageSummary.semesters,
    emptyYears: pageSummary.empty_years,
  };
  const edit = (id: string) => router.push(`/academic-data/academic-period/edit/${encodeURIComponent(id)}`);
  const deleteYear = async (item: AcademicTermDto) => {
    // ปุ่มถูกซ่อนแล้ว แต่กันไว้อีกชั้นไม่ให้ยิง mutation เมื่อไม่มีสิทธิ์ MANAGE
    if (!canManage) return;
    if (!(await alert.confirm('ลบปีการศึกษา?', `ลบปีการศึกษา ${toBE(item.year)} พร้อมภาคเรียน ${item.semesters.length} รายการใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`, { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true }))) return;
    try {
      await pageLoading.run(() => dispatch(deleteAcademicTerm(item.id)).unwrap(), PAGE_LOADING.remove);
      void reload();
    } catch (message) {
      await alert.error('ลบไม่สำเร็จ', String(message));
      return;
    }
    if (yearFilter === String(item.year)) changeYearFilter('all');
    await alert.success('ลบแล้ว', `ลบปีการศึกษา ${toBE(item.year)} และภาคเรียนเรียบร้อยแล้ว`);
  };
  const semesterColumns: GridColDef<AcademicTermDto>[] = TERM_LABELS.map((label, index) => ({
    field: `semester${index + 1}`,
    headerName: label,
    flex: 1,
    minWidth: 200,
    // ตารางเรียงที่ server — ภาคเรียนเป็นข้อมูลย่อยของปี จึงเรียงได้แค่คอลัมน์ปี
    sortable: false,
    renderCell: ({ row }) => {
      const term = row.semesters.find((item) => item.name === label);
      if (!term) return <Box data-testid={`academic-period-row-semester${index + 1}`} sx={{ height: '100%', display: 'flex', alignItems: 'center' }}><Typography variant="body2" color="text.disabled" data-testid={`academic-period-row-semester${index + 1}-status`}>ยังไม่กำหนด</Typography></Box>;
      const ended = term.end_date < today;
      return (
        <Stack data-testid={`academic-period-row-semester${index + 1}`} sx={{ height: '100%', justifyContent: 'center' }}>
          <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }} color={ended ? 'text.secondary' : 'text.primary'} data-testid={`academic-period-row-semester${index + 1}-dates`}>
            {formatThaiDate(term.start_date)} ถึง {formatThaiDate(term.end_date)}
          </Typography>
          <Typography variant="caption" color={ended ? 'text.disabled' : 'success.main'} data-testid={`academic-period-row-semester${index + 1}-status`}>
            {ended ? 'สิ้นสุดแล้ว' : term.start_date > today ? 'ยังไม่เริ่ม' : 'กำลังดำเนินการ'}
          </Typography>
        </Stack>
      );
    },
  }));
  const actionColumn: GridColDef<AcademicTermDto> = {
    field: 'actions', headerName: 'จัดการ', width: 120, align: 'center', headerAlign: 'center', sortable: false, filterable: false, disableColumnMenu: true,
    renderCell: ({ row }) => <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%' }}>
      <Tooltip title="แก้ไข">
        <IconButton size="small" aria-label={`แก้ไขปีการศึกษา ${toBE(row.year)}`} data-testid="academic-period-row-edit-button" onClick={() => edit(row.id)}
          sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}>
          <EditIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="ลบ">
        <IconButton size="small" aria-label={`ลบปีการศึกษา ${toBE(row.year)}`} data-testid="academic-period-row-delete-button" onClick={() => void deleteYear(row)}
          sx={{ color: 'error.main', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) } }}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Tooltip>
    </Stack>,
  };
  const columns: GridColDef<AcademicTermDto>[] = [
    {
      field: 'year', headerName: 'ปีการศึกษา', width: 140,
      renderCell: ({ row }) => (
        <Stack sx={{ height: '100%', justifyContent: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid="academic-period-row-year">{toBE(row.year)}</Typography>
          <Typography variant="caption" color="text.secondary" data-testid="academic-period-row-semester-count">{row.semesters.length} ภาคเรียน</Typography>
        </Stack>
      ),
    },
    ...semesterColumns,
    ...(canManage ? [actionColumn] : []),
  ];

  if (loadStatus === 'idle' || (loading && terms.length === 0)) return <PageSkeleton filter={{ fields: 1 }} variant="list" kpis={4} />;

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="academic-period-header"
        eyebrow="ข้อมูลวิชาการ"
        icon={SchoolIcon}
        gradientTo={ACCENT.violet}
        title="ปีการศึกษา / ภาคเรียน"
        description="จัดการปีการศึกษาและภาคเรียนเป็นชุดเดียว พร้อมกำหนดช่วงเวลาของแต่ละภาคเรียน"
        actions={canManage ? <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: "stretch", width: { xs: "100%", sm: "auto" }, "& > *, & button": { width: { xs: "100%", sm: "auto" } } }}>
          <Button variant="outlined" color="#ffffff" startIcon={AddIcon} data-testid="academic-period-add-semester-button" disabled={loading || !defaultYear} onClick={() => defaultYear && router.push(`/academic-data/academic-period/add/semester/${encodeURIComponent(defaultYear)}`)}>เพิ่มภาคเรียน{defaultYear ? ` ปี ${toBE(defaultYear)}` : ''}</Button>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} data-testid="academic-period-add-year-button" onClick={() => router.push('/academic-data/academic-period/add')}>เพิ่มปีการศึกษา / ภาคเรียน</Button>
        </Stack> : undefined}
      />
      {loadError && (
        <ToastMessage message={loadError} testId="academic-period-error" onRetry={() => void reload()} />
      )}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="academic-period-years-kpi" label="ปีการศึกษาทั้งหมด" value={summary.years} icon={SchoolIcon} color={ACCENT.violet} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="academic-period-semesters-kpi" label="ภาคเรียนทั้งหมด" value={summary.semesters} icon={DateRangeIcon} color={ACCENT.green} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="academic-period-empty-years-kpi" label="ปีที่ยังไม่มีภาคเรียน" value={summary.emptyYears} icon={EventAvailableIcon} color={ACCENT.amber} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="academic-period-latest-year-kpi" label="ปีการศึกษาล่าสุด" value={latestYearBE ?? '-'} icon={SchoolIcon} color={ACCENT.blue} /></Grid>
      </Grid>
      <FilterBar
        testId="academic-period"
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาปีการศึกษา (พ.ศ.)…', minWidth: 260 }}
        filters={[{
          key: 'year', label: 'ปีการศึกษา', value: yearFilter, onChange: changeYearFilter, minWidth: 180,
          options: [{ value: 'all', label: 'ทุกปีการศึกษา' }, ...allYears.map((year) => ({ value: String(year), label: `พ.ศ. ${toBE(year)}` }))],
        }]}
        active={search !== '' || yearFilter !== 'all'}
        onReset={() => { setSearch(''); changeYearFilter('all'); }}
      />
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <DataTable<AcademicTermDto>
          loadError={loadError} onRetry={() => void reload()}
          testId="academic-period-table"
          rows={terms}
          columns={columns}
          getRowId={(row) => row.id}
          loading={loading}
          rowCount={totalCount}
          paginationMode="server"
          paginationModel={pagination}
          onPaginationModelChange={setPagination}
          sortingMode="server"
          sortModel={sortModel}
          onSortModelChange={(model) => { setSortModel(model); firstPage(); }}
          rowHeight={64}
          columnHeaderHeight={52}
          noRowsLabel="ไม่พบปีการศึกษา"
          noRowsActions={canManage ? <Button variant="solid" color={ACCENT.violet} startIcon={AddIcon} data-testid="academic-period-empty-add-button" onClick={() => router.push('/academic-data/academic-period/add')}>เพิ่มปีการศึกษา</Button> : undefined} />
      </Card>
    </Stack>
  );
}
