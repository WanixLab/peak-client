'use client';

import { thaiGridLocaleText } from '@/theme/dataGrid';
import * as React from 'react';
import { Box, Checkbox, Stack, Tab, Tabs, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid';
import { GRID_EMPTY_HEIGHT, gridEmptySlots } from '@/components/common/DataTable';
import PeopleIcon from '@mui/icons-material/People';
import SectionAccordion from '../SectionAccordion';
import FilterBar from '@/components/common/FilterBar';
import Chip from '@/components/common/Chip';
import { userTypeColor } from '@/theme/userTypeColors';
import { ACCENT } from '@/theme/accents';
import { userTypeOptions, type UserTypeOption } from '../groupPermissionForm';
import type { SystemUserDto, UserTypeKind } from '@/models';
import { useDebounced, useServerTable, type ServerTableQuery } from '@/components/common/useServerTable';
import * as userService from '@/services/userService';
import UserAvatar from '@/components/common/UserAvatar';
import { uiPx } from '@/lib/fontScale';
import { scaleColumns, useUiScale } from '@/hooks/useFontScale';

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const colorOfType = (types: UserTypeOption[], typeId: string): string => {
  const type = types.find((item) => item.id === typeId);
  return userTypeColor(type?.code);
};

/**
 * Initials for an avatar: strips leading Thai academic/title prefixes
 * (อ. ดร. ผศ. …) and any "(…)" suffix, then takes the first character of the
 * remaining name. Falls back to the raw first character.
 */

// ---------------------------------------------------------------------------
// Individual users — DataGrid with a checkbox column bound to `userIds`.
// ---------------------------------------------------------------------------

function UsersGrid({
  types,
  userIds,
  onToggleUser,
  onSetMany,
  statusCode,
  tid,
}: {
  types: UserTypeOption[];
  userIds: string[];
  onToggleUser: (id: string) => void;
  /** เลือก/เอาออกหลายคนในครั้งเดียว (ไม่ส่ง = toggle ทีละคน) */
  onSetMany?: (ids: string[], selected: boolean) => void;
  statusCode?: string;
  tid: string;
}) {
  const uiScale = useUiScale();
  const headerHeight = Math.round(64 * uiScale);
  const rowHeight = Math.round(72 * uiScale);
  const [search, setSearch] = React.useState('');
  const keyword = useDebounced(search.trim());
  // คนที่ติ๊กไว้ตอนเปิดขึ้นบนสุด — ใช้ชุดตอนเปิด แถวจะได้ไม่กระโดดตอนติ๊กเพิ่ม/เอาออก
  const [pinnedIds] = React.useState(() => userIds.join(','));
  // ดึงเฉพาะหน้าที่แสดงจาก GET /user (ค้นหาใหม่ → กลับหน้าแรก)
  const fetchPage = React.useCallback(
    (query: ServerTableQuery) =>
      userService.list({
        page: query.page,
        page_size: query.page_size,
        keyword: keyword || undefined,
        pinned_ids: pinnedIds || undefined,
        status_code: statusCode,
      }),
    [keyword, pinnedIds, statusCode],
  );
  const { rows, total, loading, pagination, setPagination } = useServerTable(fetchPage, keyword);

  // id ของผู้ใช้ทุกคนที่ตรงกับคำค้น (ทุกหน้า) ใช้กับ checkbox เลือกทั้งหมด
  const [matchIds, setMatchIds] = React.useState<string[] | null>(null);
  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      const ids: string[] = [];
      try {
        for (let page = 0; ; page += 1) {
          const paged = await userService.list({ page, page_size: 200, keyword: keyword || undefined, status_code: statusCode });
          ids.push(...paged.items.map((user) => user.id));
          if (ids.length >= paged.total_count || paged.items.length === 0) break;
        }
        if (!cancelled) setMatchIds(ids);
      } catch {
        if (!cancelled) setMatchIds(null);
      }
    })();
    return () => { cancelled = true; };
  }, [keyword, statusCode]);

  const selectedSet = new Set(userIds);
  const matched = matchIds ?? rows.map((u) => u.id);
  const selectedCount = matched.filter((id) => selectedSet.has(id)).length;
  const allSelected = matched.length > 0 && selectedCount === matched.length;
  const someSelected = selectedCount > 0;

  /** เลือก/เอาออกผู้ใช้ทุกคนที่ตรงกับคำค้น (ทุกหน้า ไม่ใช่แค่หน้าที่เห็น) */
  const toggleAll = () => {
    const target = !allSelected;
    const changed = matched.filter((id) => selectedSet.has(id) !== target);
    if (onSetMany) onSetMany(changed, target);
    else changed.forEach((id) => onToggleUser(id));
  };

  const columns: GridColDef<SystemUserDto>[] = [
    {
      field: 'selection',
      headerName: '',
      width: 56,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      align: 'center',
      headerAlign: 'center',
      // Explicitly provide an empty value so the grid never renders fallback
      // text beside the custom checkbox.
      valueGetter: () => '',
      renderHeader: () => (
        <Checkbox
          size="small"
          checked={allSelected}
          indeterminate={someSelected && !allSelected}
          disabled={matchIds === null}
          slotProps={{ input: { 'data-testid': `${tid}-select-all-checkbox`, 'aria-label': keyword ? 'เลือกผู้ใช้ทั้งหมดที่ตรงกับคำค้น' : 'เลือกผู้ใช้ทั้งหมด' } as React.InputHTMLAttributes<HTMLInputElement> }}
          onChange={toggleAll}
        />
      ),
      // Visual only — the whole row toggles via onRowClick.
      renderCell: (p: GridRenderCellParams<SystemUserDto>) => (
        <Box sx={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <Checkbox size="small" checked={userIds.includes(p.row.id)} data-testid={`${tid}-user-checkbox`} slotProps={{ input: { 'data-testid': `${tid}-user-checkbox-input` } as React.InputHTMLAttributes<HTMLInputElement> }} sx={{ pointerEvents: 'none' }} />
        </Box>
      ),
    },
    {
      field: 'name',
      headerName: 'ผู้ใช้',
      flex: 1.4,
      minWidth: 190,
      valueGetter: (_v, row) => `${row.name} ${row.email} ${row.username}`,
      renderCell: (p: GridRenderCellParams<SystemUserDto>) => {
        const color = colorOfType(types, p.row.user_type.id);
        return (
          <Stack direction="row" spacing={1.5} sx={{ height: '100%', alignItems: 'center' }}>
            <UserAvatar name={p.row.name} src={p.row.profile_url} color={color} size={36} />
            <Box
              sx={{
                minWidth: 0,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                height: '100%',
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.3 }} noWrap>
                {p.row.name}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ lineHeight: 1.3 }}
                noWrap
              >
                {p.row.email}
              </Typography>
            </Box>
          </Stack>
        );
      },
    },
    {
      field: 'username',
      headerName: 'ชื่อผู้ใช้',
      flex: 1,
      minWidth: 110,
      renderCell: (p: GridRenderCellParams<SystemUserDto>) => (
        <Stack sx={{ height: '100%', justifyContent: 'center' }}>
          <Typography variant="body2" color="text.secondary" noWrap>
            {p.row.username}
          </Typography>
        </Stack>
      ),
    },
    {
      field: 'type',
      headerName: 'ประเภท',
      width: 120,
      valueGetter: (_v, row) => row.user_type.name,
      renderCell: (p: GridRenderCellParams<SystemUserDto>) => (
        <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'flex-start' }}>
          <Chip
            size="sm"
            variant="soft"
            color={colorOfType(types, p.row.user_type.id)}
            label={p.row.user_type.name}
          />
        </Stack>
      ),
    },
  ];

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box sx={{ mb: 2 }}>
        <FilterBar
          disableCard
          search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อ, ชื่อผู้ใช้ หรืออีเมล…' }}
          active={search.trim() !== ''}
          onReset={() => setSearch('')}
          testId={tid}
        />
      </Box>

      <DataGrid<SystemUserDto>
          rows={rows}
          columns={scaleColumns(columns, uiScale)}
          loading={loading}
          paginationMode="server"
          rowCount={total}
          paginationModel={pagination}
          onPaginationModelChange={setPagination}
          pageSizeOptions={PAGE_SIZE_OPTIONS}
          getRowId={(row) => row.id}
          slotProps={{ root: { 'data-testid': `${tid}-users-table` } as React.HTMLAttributes<HTMLDivElement> & Record<`data-${string}`, string>, row: { 'data-testid': `${tid}-users-table-row` } as React.HTMLAttributes<HTMLDivElement> & Record<`data-${string}`, string> }}
          onRowClick={(params) => onToggleUser(params.row.id)}
          disableRowSelectionOnClick
          disableColumnMenu
          columnHeaderHeight={headerHeight}
          rowHeight={rowHeight}
          localeText={{ ...thaiGridLocaleText, noRowsLabel: 'ไม่พบผู้ใช้' }}
          slots={gridEmptySlots('ไม่พบผู้ใช้', undefined, undefined, `${tid}-users-table`)}
          getRowClassName={(p) => (userIds.includes(p.row.id) ? 'row-selected' : '')}
          sx={(theme) => ({
            // Cap the height so long pages scroll; the footer holds the pager.
            height: rows.length ? headerHeight + Math.min(rows.length, 6) * rowHeight + 56 + 2 : headerHeight + GRID_EMPTY_HEIGHT + 56 + 2,
            '--DataGrid-overlayHeight': `${GRID_EMPTY_HEIGHT}px`,
            width: '100%',
            maxWidth: '100%',
            border: 'none',
            '& .MuiDataGrid-cell': { borderBottom: 'none' },
            '& .MuiDataGrid-columnHeaders': { borderBottom: 'none' },
            '& .MuiDataGrid-footerContainer': { borderTop: 'none' },
            // Soft-tinted header row (matches the group-permission list page).
            '& .MuiDataGrid-columnHeader': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            },
            '& .MuiDataGrid-columnHeaderTitle': {
              color: theme.palette.primary.main,
            },
            '& .MuiDataGrid-row': { cursor: 'pointer' },
            '& .row-selected': { bgcolor: alpha(ACCENT.violet, 0.08) },
            '& .row-selected:hover': { bgcolor: alpha(ACCENT.violet, 0.12) },
            '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within': { outline: 'none' },
          })}
      />
    </Box>
  );
}

// ---------------------------------------------------------------------------
// By type — cards (a new user of this type inherits the group automatically).
// ---------------------------------------------------------------------------

function TypesPicker({
  options,
  types,
  onToggleType,
  tid,
}: {
  options: UserTypeOption[];
  types: string[];
  onToggleType: (id: string) => void;
  tid: string;
}) {
  return (
    <Stack spacing={1}>
      <Typography variant="caption" color="text.secondary">
        เลือกทั้งประเภท — ติ๊กแล้วผู้ใช้ทุกคนของประเภทนั้นจะถูกเลือกเป็นสมาชิกให้ทันที
      </Typography>
      {options.map((t) => {
        const checked = types.includes(t.id);
        const color = colorOfType(options, t.id);
        return (
          <Stack
            key={t.id}
            direction="row"
            spacing={1.5}
            data-testid={`${tid}-type-option`}
            onClick={() => onToggleType(t.id)}
            sx={{
              alignItems: 'center',
              p: 1.25,
              borderRadius: 1.5,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: checked ? color : 'divider',
              bgcolor: checked ? alpha(color, 0.06) : 'transparent',
            }}
          >
            <Checkbox size="small" checked={checked} sx={{ p: 0 }} slotProps={{ input: { 'data-testid': `${tid}-type-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }} />
            <Box sx={{ flexGrow: 1 }}>
              <Chip size="sm" variant="soft" color={color} label={t.label} testId={`${tid}-type-label`} />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }} data-testid={`${tid}-type-count`}>
                ผู้ใช้ {t.count} คนในระบบ
              </Typography>
            </Box>
          </Stack>
        );
      })}
    </Stack>
  );
}

/**
 * The member picker body (per-person + by-type tabs). Exported so it can be
 * reused outside the accordion — e.g. in the "เพิ่มคน" dialog on the list page.
 */
export function MembersPicker({
  users,
  userIds,
  types,
  onToggleUser,
  onToggleType,
  onSetMany,
  statusCode,
  typeKinds = ['USER'],
  testId = 'group-members',
}: {
  /** Every user in the system (`GET /user`) — ใช้นับและเลือกตามประเภท */
  users: SystemUserDto[];
  userIds: string[];
  types: string[];
  onToggleUser: (id: string) => void;
  onToggleType: (id: string) => void;
  /** เลือก/เอาออกหลายคนในครั้งเดียว ใช้เมื่อการ toggle ทีละคนแพง (เช่น ฟอร์มที่ re-render ทุกครั้ง) */
  onSetMany?: (ids: string[], selected: boolean) => void;
  /** กรองตารางรายบุคคลตามสถานะบัญชี เช่น `ACTIVE` (ไม่ส่ง = ทุกสถานะ) */
  statusCode?: string;
  /** แท็บ "ตามประเภท" แสดงเฉพาะ `user_type.kind` เหล่านี้ — ค่าเริ่มต้นเฉพาะประเภทผู้ใช้หลัก (USER) */
  typeKinds?: UserTypeKind[];
  /** `data-testid` prefix ค่าเริ่มต้น `group-members` */
  testId?: string;
}) {
  const [tab, setTab] = React.useState(0);
  const typeOptions = React.useMemo(
    () => userTypeOptions(users.filter((user) => typeKinds.includes(user.user_type.kind ?? 'USER'))),
    [users, typeKinds],
  );

  /**
   * Toggling a type also (un)ticks every individual user of that type, so the
   * per-person list reflects it. Unticking a single person later doesn't clear
   * the type; re-ticking the type re-selects all of its users again.
   *
   * Only the resulting `userIds` reach the API — the group stores its members
   * one by one, so a type is a selection shortcut and nothing more.
   */
  const handleToggleType = (typeId: string) => {
    const willBeOn = !types.includes(typeId);
    onToggleType(typeId);
    const changed = users
      .filter((u) => u.user_type.id === typeId && userIds.includes(u.id) !== willBeOn)
      .map((u) => u.id);
    if (onSetMany) onSetMany(changed, willBeOn);
    else changed.forEach((id) => onToggleUser(id));
  };

  return (
    <Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, minHeight: uiPx(40) }}>
        <Tab label={`รายบุคคล (${userIds.length})`} data-testid={`${testId}-users-tab`} sx={{ minHeight: uiPx(40), textTransform: 'none' }} />
        <Tab label={`ตามประเภท (${types.length})`} data-testid={`${testId}-types-tab`} sx={{ minHeight: uiPx(40), textTransform: 'none' }} />
      </Tabs>

      {tab === 0 ? (
        <UsersGrid types={typeOptions} userIds={userIds} onToggleUser={onToggleUser} onSetMany={onSetMany} statusCode={statusCode} tid={testId} />
      ) : (
        <TypesPicker options={typeOptions} types={types} onToggleType={handleToggleType} tid={testId} />
      )}
    </Box>
  );
}

/** "สมาชิกในกลุ่ม" — per-user and per-type member picker. */
export default function MembersSection({
  users,
  userIds,
  types,
  onToggleUser,
  onToggleType,
  open,
  onToggle,
}: {
  users: SystemUserDto[];
  userIds: string[];
  types: string[];
  onToggleUser: (id: string) => void;
  onToggleType: (id: string) => void;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <SectionAccordion icon={PeopleIcon} title="สมาชิกในกลุ่ม" hint="เลือกผู้ใช้ทีละคน หรือเลือกทั้งประเภทผู้ใช้ สมาชิกจะได้สิทธิ์ตามกลุ่มนี้" expanded={open} onToggle={onToggle} testId="group-form-members-section">
      <MembersPicker
        users={users}
        userIds={userIds}
        types={types}
        onToggleUser={onToggleUser}
        onToggleType={onToggleType}
      />
    </SectionAccordion>
  );
}
