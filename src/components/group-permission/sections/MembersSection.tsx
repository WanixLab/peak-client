'use client';

import * as React from 'react';
import { Avatar, Box, Checkbox, Stack, Tab, Tabs, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { DataGrid, type GridColDef, type GridRenderCellParams } from '@mui/x-data-grid';
import PeopleIcon from '@mui/icons-material/People';
import SectionAccordion from '../SectionAccordion';
import FilterBar from '@/components/common/FilterBar';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  SYSTEM_USERS,
  USER_TYPES,
  userInitial,
  userTypeMeta,
  type SystemUser,
} from '@/data/groupPermissions';

// ---------------------------------------------------------------------------
// Individual users — DataGrid with a checkbox column bound to `userIds`.
// ---------------------------------------------------------------------------

function UsersGrid({
  userIds,
  onToggleUser,
}: {
  userIds: string[];
  onToggleUser: (id: string) => void;
}) {
  const [search, setSearch] = React.useState('');

  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = SYSTEM_USERS.filter(
      (u) =>
        q === '' ||
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q),
    );
    // Selected users float to the top (stable within each group).
    return [...filtered].sort(
      (a, b) => Number(userIds.includes(b.id)) - Number(userIds.includes(a.id)),
    );
  }, [search, userIds]);

  const allSelected = rows.length > 0 && rows.every((u) => userIds.includes(u.id));
  const someSelected = rows.some((u) => userIds.includes(u.id));

  /** Select/clear every currently-filtered row. */
  const toggleAll = () => {
    const target = !allSelected;
    rows.forEach((u) => {
      if (userIds.includes(u.id) !== target) onToggleUser(u.id);
    });
  };

  const columns: GridColDef<SystemUser>[] = [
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
          onChange={toggleAll}
        />
      ),
      // Visual only — the whole row toggles via onRowClick.
      renderCell: (p: GridRenderCellParams<SystemUser>) => (
        <Box sx={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <Checkbox size="small" checked={userIds.includes(p.row.id)} sx={{ pointerEvents: 'none' }} />
        </Box>
      ),
    },
    {
      field: 'name',
      headerName: 'ผู้ใช้',
      flex: 1.4,
      minWidth: 190,
      valueGetter: (_v, row) => `${row.name} ${row.email} ${row.username}`,
      renderCell: (p: GridRenderCellParams<SystemUser>) => {
        const color = userTypeMeta(p.row.type)?.color ?? ACCENT.violet;
        return (
          <Stack direction="row" spacing={1.5} sx={{ height: '100%', alignItems: 'center' }}>
            <Avatar
              sx={{
                width: 36,
                height: 36,
                fontSize: 14,
                color,
                bgcolor: alpha(color, 0.14),
              }}
            >
              {userInitial(p.row.name)}
            </Avatar>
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
      renderCell: (p: GridRenderCellParams<SystemUser>) => (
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
      valueGetter: (_v, row) => userTypeMeta(row.type)?.label ?? row.type,
      renderCell: (p: GridRenderCellParams<SystemUser>) => {
        const meta = userTypeMeta(p.row.type);
        return (
          <Stack sx={{ height: '100%', justifyContent: 'center', alignItems: 'flex-start' }}>
            {meta && <Chip size="sm" variant="soft" color={meta.color} label={meta.label} />}
          </Stack>
        );
      },
    },
  ];

  return (
    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 }, minWidth: 0, overflow: 'hidden' })}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 1.5,
          mb: 2,
        }}
      >
        <Typography variant="subtitle2">
          รายชื่อผู้ใช้ {rows.length} รายการ
        </Typography>
        <FilterBar
          disableCard
          search={{ value: search, onChange: setSearch, placeholder: 'ค้นหาชื่อ, ชื่อผู้ใช้ หรืออีเมล…' }}
          active={search.trim() !== ''}
          onReset={() => setSearch('')}
        />
      </Box>

      <DataGrid<SystemUser>
          rows={rows}
          columns={columns}
          getRowId={(row) => row.id}
          onRowClick={(params) => onToggleUser(params.row.id)}
          disableRowSelectionOnClick
          disableColumnMenu
          columnHeaderHeight={64}
          rowHeight={72}
          hideFooter
          localeText={{ noRowsLabel: 'ไม่พบผู้ใช้' }}
          getRowClassName={(p) => (userIds.includes(p.row.id) ? 'row-selected' : '')}
          sx={(theme) => ({
            // Cap the height so the row list scrolls instead of paginating.
            height: 64 + Math.min(rows.length || 1, 6) * 72 + 2,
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
  types,
  onToggleType,
}: {
  types: string[];
  onToggleType: (id: string) => void;
}) {
  return (
    <Stack spacing={1}>
      <Typography variant="caption" color="text.secondary">
        เพิ่มทั้งประเภท — ผู้ใช้ใหม่ที่เป็นประเภทนี้จะได้รับสิทธิ์นี้โดยอัตโนมัติ
      </Typography>
      {USER_TYPES.map((t) => {
        const checked = types.includes(t.id);
        return (
          <Stack
            key={t.id}
            direction="row"
            spacing={1.5}
            onClick={() => onToggleType(t.id)}
            sx={{
              alignItems: 'center',
              p: 1.25,
              borderRadius: 1.5,
              cursor: 'pointer',
              border: '1px solid',
              borderColor: checked ? t.color : 'divider',
              bgcolor: checked ? alpha(t.color, 0.06) : 'transparent',
            }}
          >
            <Checkbox size="small" checked={checked} sx={{ p: 0 }} />
            <Box sx={{ flexGrow: 1 }}>
              <Chip size="sm" variant="soft" color={t.color} label={t.label} />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {t.description}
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
  userIds,
  types,
  onToggleUser,
  onToggleType,
}: {
  userIds: string[];
  types: string[];
  onToggleUser: (id: string) => void;
  onToggleType: (id: string) => void;
}) {
  const [tab, setTab] = React.useState(0);

  /**
   * Toggling a type also (un)ticks every individual user of that type, so the
   * per-person list reflects it. Unticking a single person later doesn't clear
   * the type; re-ticking the type re-selects all of its users again.
   */
  const handleToggleType = (typeId: string) => {
    const willBeOn = !types.includes(typeId);
    onToggleType(typeId);
    SYSTEM_USERS.filter((u) => u.type === typeId).forEach((u) => {
      if (userIds.includes(u.id) !== willBeOn) onToggleUser(u.id);
    });
  };

  return (
    <Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, minHeight: 40 }}>
        <Tab label={`รายบุคคล (${userIds.length})`} sx={{ minHeight: 40, textTransform: 'none' }} />
        <Tab label={`ตามประเภท (${types.length})`} sx={{ minHeight: 40, textTransform: 'none' }} />
      </Tabs>

      {tab === 0 ? (
        <UsersGrid userIds={userIds} onToggleUser={onToggleUser} />
      ) : (
        <TypesPicker types={types} onToggleType={handleToggleType} />
      )}
    </Box>
  );
}

/** "สมาชิกในกลุ่ม" — per-user and per-type member picker. */
export default function MembersSection({
  userIds,
  types,
  onToggleUser,
  onToggleType,
  open,
  onToggle,
}: {
  userIds: string[];
  types: string[];
  onToggleUser: (id: string) => void;
  onToggleType: (id: string) => void;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <SectionAccordion icon={PeopleIcon} title="สมาชิกในกลุ่ม" expanded={open} onToggle={onToggle}>
      <MembersPicker userIds={userIds} types={types} onToggleUser={onToggleUser} onToggleType={onToggleType} />
    </SectionAccordion>
  );
}
