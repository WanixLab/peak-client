'use client';

import * as React from 'react';
import { Box, Stack, Typography } from '@mui/material';
import type { GridColDef, GridRowSelectionModel } from '@mui/x-data-grid';
import type { SvgIconComponent } from '@mui/icons-material';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import DataTable from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import SectionHeader from '@/components/common/SectionHeader';
import UserAvatar from '@/components/common/UserAvatar';
import { userTypeColor } from '@/theme/userTypeColors';
import * as userService from '@/services/userService';
import type { RefDto } from '@/models';
import { useDebounced, useServerTable, type ServerTablePage } from '@/components/common/useServerTable';

/** แถวที่เลือกได้ `key` คือค่าที่เก็บใน value */
export interface PeoplePickerRow {
  key: string;
  name: string;
  profileUrl?: string | null;
  /** บรรทัดรอง เช่น รหัสนักศึกษา */
  sub?: string | null;
  /** ชื่อหมวด เช่น นักศึกษา / กลุ่ม */
  kind?: string;
  /** จำนวนงานที่ส่งแล้ว (ตอนแก้ไข) */
  submitted?: number;
  /** user_types.code ใช้เลือกสี avatar */
  typeCode?: string | null;
  /** ชื่อประเภทผู้ใช้ */
  typeLabel?: string | null;
  /** สี avatar ของแถวที่ไม่มีประเภทผู้ใช้ เช่น กลุ่ม */
  color?: string;
}

/** query ที่ตารางส่งให้ `fetchPage` ทุกครั้งที่เปลี่ยนหน้า ขนาดหน้า คำค้น หรือตัวกรอง */
export interface PeoplePickerQuery {
  page: number;
  page_size: number;
  keyword?: string;
  selection?: 'only' | 'exclude';
  selected?: string[];
  /** ค่าของ `kinds` ที่เลือกในตัวกรอง */
  kind?: string;
  user_type_id?: string;
}

const ALL = '__all__';
const SELECTED = '__selected__';
const UNSELECTED = '__unselected__';

/**
 * เลือกผู้ประเมิน/ผู้ถูกประเมินจากตาราง แบบเดียวกับ "เลือกผู้ใช้" ของหน้าเพิ่มกลุ่ม
 * ดึงจาก server ทีละหน้าตามขนาดหน้าที่ตารางแสดง ค้นหา และกรองที่เลือกแล้วได้
 */
export default function AssignmentPeoplePicker({
  title,
  description,
  fetchPage,
  fetchKey,
  kinds = [],
  value,
  color,
  emptyIcon,
  emptyLabel,
  onChange,
  onRowsLoaded,
  submittedOf,
  testId,
}: {
  title: string;
  description: string;
  fetchPage: (query: PeoplePickerQuery) => Promise<ServerTablePage<PeoplePickerRow>>;
  /** เปลี่ยนเมื่อแหล่งข้อมูลเปลี่ยน (เช่น รายวิชา) เพื่อโหลดใหม่ */
  fetchKey: string;
  /** ตัวเลือกหมวดในตัวกรอง (ไม่ส่ง = ไม่มีตัวกรองหมวด) */
  kinds?: Array<{ value: string; label: string }>;
  value: string[];
  color: string;
  emptyIcon: SvgIconComponent;
  emptyLabel: string;
  onChange: (value: string[]) => void;
  /** แถวของหน้าที่โหลดมา ใช้เก็บชื่อไว้แสดงที่อื่น */
  onRowsLoaded?: (rows: PeoplePickerRow[]) => void;
  /** จำนวนงานที่ส่งแล้วของแต่ละ key (ตอนแก้ไข) */
  submittedOf?: (key: string) => number;
  testId: string;
}) {
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState(ALL);
  const [userType, setUserType] = React.useState(ALL);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  React.useEffect(() => {
    let active = true;
    userService.types().then((rows) => { if (active) setUserTypes(rows); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const keyword = useDebounced(query.trim());
  const selectionFilter = filter === SELECTED || filter === UNSELECTED;
  // ส่งค่าที่เลือกไปด้วยเฉพาะตอนกรองตามการเลือก ไม่ให้ติ๊กแล้วโหลดหน้าใหม่ทุกครั้ง
  const filters = {
    fetchKey,
    keyword,
    filter,
    userType,
    ...(selectionFilter ? { selected: value } : {}),
  };
  const table = useServerTable(
    ({ page, page_size }) => fetchPage({
      page,
      page_size,
      ...(keyword ? { keyword } : {}),
      ...(filter === SELECTED ? { selection: 'only' as const, selected: value } : {}),
      ...(filter === UNSELECTED && value.length ? { selection: 'exclude' as const, selected: value } : {}),
      ...(!selectionFilter && filter !== ALL ? { kind: filter } : {}),
      ...(userType !== ALL ? { user_type_id: userType } : {}),
    }),
    filters,
  );
  const rows = React.useMemo(
    () => (table.rows as PeoplePickerRow[]).map((row) => (submittedOf ? { ...row, submitted: submittedOf(row.key) } : row)),
    // submittedOf เป็นฟังก์ชันใหม่ทุก render อ่านค่าตาม rows ก็พอ
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table.rows],
  );

  const onRowsLoadedRef = React.useRef(onRowsLoaded);
  React.useEffect(() => { onRowsLoadedRef.current = onRowsLoaded; });
  React.useEffect(() => {
    if (rows.length) onRowsLoadedRef.current?.(rows);
  }, [rows]);

  const selected = new Set(value);
  const selection: GridRowSelectionModel = { type: 'include', ids: new Set(rows.filter((row) => selected.has(row.key)).map((row) => row.key)) };
  const changeSelection = (model: GridRowSelectionModel) => {
    const pageKeys = new Set(rows.map((row) => row.key));
    const picked = rows
      .filter((row) => (model.type === 'include' ? model.ids.has(row.key) : !model.ids.has(row.key)))
      .map((row) => row.key);
    // คงค่าที่เลือกไว้ในหน้าอื่น
    onChange([...value.filter((key) => !pageKeys.has(key)), ...picked]);
  };

  const columns: GridColDef<PeoplePickerRow>[] = [
    {
      field: 'name',
      headerName: 'ชื่อ',
      flex: 1,
      minWidth: 220,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0, height: '100%' }}>
          <UserAvatar name={row.name} src={row.profileUrl} color={row.typeCode || row.typeLabel ? userTypeColor(row.typeCode ?? row.typeLabel) : (row.color ?? color)} size={32} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>{row.name}</Typography>
            {row.sub && <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.sub}</Typography>}
          </Box>
        </Stack>
      ),
    },
    {
      field: 'type',
      headerName: 'ประเภท',
      width: 160,
      sortable: false,
      valueGetter: (_v, row) => row.typeLabel ?? row.kind ?? '-',
    },
    ...(rows.some((row) => row.submitted)
      ? [{
          field: 'submitted',
          headerName: 'ส่งงานแล้ว',
          width: 120,
          align: 'center',
          headerAlign: 'center',
          sortable: false,
          renderCell: ({ row }) => (row.submitted ? `${row.submitted} งาน` : '-'),
        } as GridColDef<PeoplePickerRow>]
      : []),
  ];
  const filtered = Boolean(keyword) || filter !== ALL || userType !== ALL;

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ mb: 1 }}>
        <SectionHeader level={2} title={title} meta={`เลือก ${value.length} รายการ`} color={color} description={description} />
      </Box>
      <Box sx={{ mb: 1.5 }}>
        <FilterBar
          disableCard
          testId={`${testId}-filter`}
          search={{ value: query, onChange: setQuery, placeholder: `ค้นหา${title}…` }}
          filters={[{
            key: 'show',
            label: 'แสดง',
            value: filter,
            onChange: setFilter,
            options: [
              { value: ALL, label: 'ทั้งหมด' },
              { value: SELECTED, label: `ที่เลือกแล้ว (${value.length})` },
              { value: UNSELECTED, label: 'ยังไม่เลือก' },
              ...kinds,
            ],
          }, {
            key: 'user-type',
            label: 'ประเภทผู้ใช้',
            value: userType,
            onChange: setUserType,
            options: [{ value: ALL, label: 'ทุกประเภท' }, ...userTypes.map((type) => ({ value: type.id, label: type.name }))],
          }]}
          active={filtered || Boolean(query.trim())}
          onReset={() => { setQuery(''); setFilter(ALL); setUserType(ALL); }}
        />
      </Box>
      <DataTable<PeoplePickerRow>
          loadError={filtered ? undefined : table.error} onRetry={table.reload}
        {...table.gridProps}
        rows={rows}
        columns={columns}
        getRowId={(row) => row.key}
        rowHeight={60}
        testId={`${testId}-table`}
        checkboxSelection
        rowSelectionModel={selection}
        onRowSelectionModelChange={changeSelection}
        disableColumnMenu
        noRowsLabel={filtered ? 'ไม่พบรายชื่อที่ตรงกับตัวกรอง' : table.error ? 'โหลดรายชื่อไม่สำเร็จ' : emptyLabel}
        noRowsDescription={filtered ? 'ลองใช้คำค้นหรือตัวกรองอื่น' : table.error || undefined}
        noRowsIcon={filtered ? SearchOffRoundedIcon : emptyIcon}
      />
    </Box>
  );
}
