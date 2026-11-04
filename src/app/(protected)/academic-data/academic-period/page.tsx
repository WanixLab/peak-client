"use client";

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Box, Card, Grid, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { type GridColDef } from '@mui/x-data-grid';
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
import { useAppDispatch } from '@/redux/hooks';
import { deleteAcademicTerm } from '@/redux/slices/academicTermSlice';
import * as academicTermService from '@/services/academicTermService';
import PageSkeleton from '@/components/common/PageSkeleton';
import { useDebounced, useServerTable } from '@/components/common/useServerTable';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { formatThaiDate, toBE, toCE } from '@/utils/buddhistYear';

const TERM_LABELS = ['ภาคเรียนที่ 1', 'ภาคเรียนที่ 2', 'ภาคฤดูร้อน'];

export default function AcademicTermPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { canManage } = usePagePermission();
  const [yearFilter, setYearFilter] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const keyword = useDebounced(search.trim());
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  // ดึงเฉพาะหน้าที่แสดง — ค้นหา กรอง เรียง ทำที่ server
  const table = useServerTable(
    (query) => academicTermService.listPage({
      ...query,
      // ผู้ใช้ค้นด้วย พ.ศ. แต่ server เก็บ ค.ศ. — แปลงเมื่อพิมพ์ปีครบ 4 หลักแบบ พ.ศ.
      keyword: (/^\d{4}$/.test(keyword) && Number(keyword) >= 2400 ? String(toCE(keyword)) : keyword) || undefined,
      year: yearFilter === 'all' ? undefined : Number(yearFilter),
    }),
    { keyword, yearFilter },
    { defaultSort: [{ field: 'year', sort: 'desc' }] },
  );
  const loading = table.loading;
  const loadError = table.error || null;
  const allYears = table.result?.summary.all_years ?? [];
  const latestYear = allYears.length ? String(allYears[0]) : undefined;
  const latestYearBE = latestYear ? String(toBE(latestYear)) : undefined;
  const defaultYear = yearFilter === 'all' ? latestYear : yearFilter;
  const summary = {
    years: table.result?.summary.years ?? 0,
    semesters: table.result?.summary.semesters ?? 0,
    emptyYears: table.result?.summary.empty_years ?? 0,
  };
  const edit = (id: string) => router.push(`/academic-data/academic-period/edit/${encodeURIComponent(id)}`);
  const deleteYear = async (item: AcademicTermDto) => {
    // ปุ่มถูกซ่อนแล้ว แต่กันไว้อีกชั้นไม่ให้ยิง mutation เมื่อไม่มีสิทธิ์ MANAGE
    if (!canManage) return;
    if (!(await alert.confirm('ลบปีการศึกษา?', `ลบปีการศึกษา ${toBE(item.year)} พร้อมภาคเรียน ${item.semesters.length} รายการใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`, { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true }))) return;
    try {
      await dispatch(deleteAcademicTerm(item.id)).unwrap();
      table.reload();
    } catch (message) {
      await alert.error('ลบไม่สำเร็จ', String(message));
      return;
    }
    if (yearFilter === String(item.year)) setYearFilter('all');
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
      if (!term) return <Box sx={{ height: '100%', display: 'flex', alignItems: 'center' }}><Typography variant="body2" color="text.disabled">ยังไม่กำหนด</Typography></Box>;
      const ended = term.end_date < today;
      return (
        <Stack sx={{ height: '100%', justifyContent: 'center' }}>
          <Typography variant="body2" sx={{ whiteSpace: 'nowrap' }} color={ended ? 'text.secondary' : 'text.primary'}>
            {formatThaiDate(term.start_date)} ถึง {formatThaiDate(term.end_date)}
          </Typography>
          <Typography variant="caption" color={ended ? 'text.disabled' : 'success.main'}>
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
        <IconButton size="small" aria-label={`แก้ไขปีการศึกษา ${toBE(row.year)}`} onClick={() => edit(row.id)}
          sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}>
          <EditIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="ลบ">
        <IconButton size="small" aria-label={`ลบปีการศึกษา ${toBE(row.year)}`} onClick={() => void deleteYear(row)}
          sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: alpha('#ef4444', 0.08) } }}>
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
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{toBE(row.year)}</Typography>
          <Typography variant="caption" color="text.secondary">{row.semesters.length} ภาคเรียน</Typography>
        </Stack>
      ),
    },
    ...semesterColumns,
    ...(canManage ? [actionColumn] : []),
  ];

  if (table.initialLoading) return <PageSkeleton variant="list" />;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ข้อมูลวิชาการ"
        icon={SchoolIcon}
        gradientTo={ACCENT.violet}
        title="ปีการศึกษา / ภาคเรียน"
        description="จัดการปีการศึกษาและภาคเรียนเป็นชุดเดียว พร้อมกำหนดช่วงเวลาของแต่ละภาคเรียน"
        actions={canManage ? <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={() => router.push('/academic-data/academic-period/add')}>เพิ่มปีการศึกษา / ภาคเรียน</Button>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} disabled={loading || !defaultYear} onClick={() => defaultYear && router.push(`/academic-data/academic-period/add/semester/${encodeURIComponent(defaultYear)}`)}>เพิ่มภาคเรียน{defaultYear ? ` ปี ${toBE(defaultYear)}` : ''}</Button>
        </Stack> : undefined}
      />
      {loadError && (
        <Alert severity="error" action={<Button variant="ghost" size="sm" onClick={table.reload}>ลองใหม่</Button>}>
          {loadError}
        </Alert>
      )}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ปีการศึกษาทั้งหมด" value={summary.years} icon={SchoolIcon} color={ACCENT.violet} /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ภาคเรียนทั้งหมด" value={summary.semesters} icon={DateRangeIcon} color={ACCENT.green} /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ปีที่ยังไม่มีภาคเรียน" value={summary.emptyYears} icon={EventAvailableIcon} color={ACCENT.amber} /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ปีการศึกษาล่าสุด" value={latestYearBE ?? '—'} icon={SchoolIcon} color={ACCENT.blue} /></Grid>
      </Grid>
      <FilterBar
        align="right"
        leading={<Box>
          <Typography variant="subtitle2">รายการปีการศึกษา {table.total} รายการ</Typography>
          {canManage && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>กดแก้ไขข้อมูลเพื่อจัดการปีการศึกษาและภาคเรียนทั้งหมด</Typography>}
        </Box>}
        search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาปีการศึกษา (พ.ศ.)…', minWidth: 260 }}
        filters={[{
          key: 'year', label: 'ปีการศึกษา', value: yearFilter, onChange: setYearFilter, minWidth: 180,
          options: [{ value: 'all', label: 'ทุกปีการศึกษา' }, ...allYears.map((year) => ({ value: String(year), label: `พ.ศ. ${toBE(year)}` }))],
        }]}
        active={search !== '' || yearFilter !== 'all'}
        onReset={() => { setSearch(''); setYearFilter('all'); }}
      />
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <DataTable<AcademicTermDto> {...table.gridProps} columns={columns} getRowId={(row) => row.id} rowHeight={64}
          columnHeaderHeight={52} pageSizeOptions={[10, 25, 50]}
          noRowsLabel="ไม่พบปีการศึกษา" />
      </Card>
    </Stack>
  );
}
