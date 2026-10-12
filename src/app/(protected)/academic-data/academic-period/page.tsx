"use client";

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Box, Card, Grid, IconButton, Stack, Tooltip, Typography } from '@mui/material';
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
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { useAcademicData } from '@/components/academic-data/AcademicDataProvider';
import type { AcademicYear } from '@/data/academicData';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';

export default function AcademicTermPage() {
  const { years, setYears } = useAcademicData();
  const router = useRouter();
  const [yearFilter, setYearFilter] = React.useState('all');
  const [search, setSearch] = React.useState('');
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const rows = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return years.filter((item) =>
      (yearFilter === 'all' || item.year === yearFilter) &&
      (!query || item.year.includes(query) || item.semesters.some((term) => term.label.toLowerCase().includes(query))),
    );
  }, [years, yearFilter, search]);
  const latestYear = [...years].sort((a, b) => b.year.localeCompare(a.year))[0]?.year;
  const defaultYear = yearFilter === 'all' ? latestYear : yearFilter;
  const summary = {
    semesters: years.reduce((total, item) => total + item.semesters.length, 0),
    emptyYears: years.filter((item) => item.semesters.length === 0).length,
  };
  const edit = (year: string) => router.push(`/academic-data/academic-period/edit/${encodeURIComponent(year)}`);
  const deleteYear = async (item: AcademicYear) => {
    if (!(await alert.confirm('ลบปีการศึกษา?', `ลบปีการศึกษา ${item.year} พร้อมภาคเรียน ${item.semesters.length} รายการใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`, { confirmText: 'ลบ', cancelText: 'ยกเลิก', danger: true }))) return;
    setYears((previous) => previous.filter((year) => year.year !== item.year));
    if (yearFilter === item.year) setYearFilter('all');
    await alert.success('ลบแล้ว', `ลบปีการศึกษา ${item.year} และภาคเรียนเรียบร้อยแล้ว`);
  };
  const semesterColumns: GridColDef<AcademicYear>[] = ['ภาคเรียนที่ 1', 'ภาคเรียนที่ 2', 'ภาคฤดูร้อน'].map((label, index) => ({
    field: `semester${index + 1}`,
    headerName: label,
    flex: 1,
    minWidth: 190,
    sortable: false,
    headerAlign: 'center',
    renderCell: ({ row }) => {
      const term = row.semesters.find((item) => item.label === label);
      const ended = Boolean(term && term.end < today);
      return (
        <Stack spacing={0.75} sx={{ height: '100%', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
          {term ? <>
            <Chip size="sm" variant="plain" color={ended ? ACCENT.gray : ACCENT.green} icon={DateRangeIcon} label={ended ? 'สิ้นสุดแล้ว' : 'กำหนดแล้ว'} />
            <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{term.start}</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>ถึง {term.end}</Typography>
          </> : <>
            <Typography variant="body2" color="text.disabled">—</Typography>
            <Typography variant="caption" color="text.disabled">ยังไม่กำหนด</Typography>
          </>}
        </Stack>
      );
    },
  }));
  const columns: GridColDef<AcademicYear>[] = [
    {
      field: 'year', headerName: 'ปีการศึกษา', width: 155,
      renderCell: ({ row }) => <Stack spacing={1} sx={{ justifyContent: 'center', alignItems: 'flex-start', height: '100%' }}>
        <Chip size="md" variant="plain" icon={SchoolIcon} color={ACCENT.violet} label={`พ.ศ. ${row.year}`} />
        <Typography variant="caption" color="text.secondary">{row.semesters.length} ภาคเรียน</Typography>
      </Stack>,
    },
    ...semesterColumns,
    {
      field: 'actions', headerName: 'จัดการ', width: 120, align: 'center', headerAlign: 'center', sortable: false, filterable: false, disableColumnMenu: true,
      renderCell: ({ row }) => <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%' }}>
        <Tooltip title="แก้ไข">
          <IconButton size="small" aria-label={`แก้ไขปีการศึกษา ${row.year}`} onClick={() => edit(row.year)}
            sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.08) } }}>
            <EditIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="ลบ">
          <IconButton size="small" aria-label={`ลบปีการศึกษา ${row.year}`} onClick={() => void deleteYear(row)}
            sx={{ color: 'text.secondary', '&:hover': { color: 'error.main', bgcolor: alpha('#ef4444', 0.08) } }}>
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>,
    },
  ];

  return (
    <Stack spacing={2.5}>
      <PageHeader
        eyebrow="ACADEMIC DATA"
        icon={SchoolIcon}
        gradientTo={ACCENT.violet}
        title="ปีการศึกษา / ภาคเรียน"
        description="จัดการปีการศึกษาและภาคเรียนเป็นชุดเดียว พร้อมกำหนดช่วงเวลาของแต่ละภาคเรียน"
        actions={<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} onClick={() => router.push('/academic-data/academic-period/add')}>เพิ่มปีการศึกษา / ภาคเรียน</Button>
          <Button variant="solid" color="#ffffff" startIcon={AddIcon} disabled={!defaultYear} onClick={() => defaultYear && router.push(`/academic-data/academic-period/add/semester/${encodeURIComponent(defaultYear)}`)}>เพิ่มภาคเรียน{defaultYear ? ` ปี ${defaultYear}` : ''}</Button>
        </Stack>}
      />
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ปีการศึกษาทั้งหมด" value={years.length} icon={SchoolIcon} color={ACCENT.violet} caption="จัดการภาคเรียนแยกตามปี" /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ภาคเรียนทั้งหมด" value={summary.semesters} icon={DateRangeIcon} color={ACCENT.green} caption="ครบทุกปีการศึกษา" /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ปีที่ยังไม่มีภาคเรียน" value={summary.emptyYears} icon={EventAvailableIcon} color={ACCENT.amber} caption="เพิ่มภาคเรียนได้ในหน้าแก้ไข" /></Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}><KpiCard label="ปีการศึกษาล่าสุด" value={latestYear ?? '—'} icon={SchoolIcon} color={ACCENT.blue} caption="ปีล่าสุดในรายการ" /></Grid>
      </Grid>
      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, alignItems: { lg: 'center' }, justifyContent: 'space-between', gap: 2, mb: 2 }}>
          <Box>
            <Typography variant="subtitle2">รายการปีการศึกษา {rows.length} รายการ</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>กดแก้ไขข้อมูลเพื่อจัดการปีการศึกษาและภาคเรียนทั้งหมด</Typography>
          </Box>
          <FilterBar align="right" disableCard search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาปีการศึกษา หรือภาคเรียน…', minWidth: 260 }} filters={[{
            key: 'year', label: 'ปีการศึกษา', value: yearFilter, onChange: setYearFilter, minWidth: 160,
            options: [{ value: 'all', label: 'ทุกปีการศึกษา' }, ...years.map((item) => ({ value: item.year, label: item.year }))],
          }]} active={search !== '' || yearFilter !== 'all'} onReset={() => { setSearch(''); setYearFilter('all'); }} />
        </Box>
        <DataTable<AcademicYear> rows={rows} columns={columns} getRowId={(row) => row.year} rowHeight={120}
          disableRowSelectionOnClick columnHeaderHeight={64} pageSizeOptions={[10, 25, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } }, sorting: { sortModel: [{ field: 'year', sort: 'desc' }] } }}
          noRowsLabel="ไม่พบปีการศึกษา" />
      </Card>
    </Stack>
  );
}
