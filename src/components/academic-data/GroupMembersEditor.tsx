'use client';

import * as React from 'react';
import { Avatar, Box, IconButton, MenuItem, Select, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import SectionHeader from '@/components/common/SectionHeader';
import { MembersPicker } from '@/components/group-permission/sections/MembersSection';
import { groupRoleIcon } from '@/config';
import { userTypeColor } from '@/theme/userTypeColors';
import type { SystemUserDto } from '@/models';
import {
  STUDENT_GROUP_ROLES,
  type GroupMemberRole,
  type MemberCandidate,
  type StudentGroupMembership,
} from './StudentMembersPicker';
import { useFormTestId } from './formKit';
import FilterBar from '@/components/common/FilterBar';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import DataTable from '@/components/common/DataTable';
import type { GridColDef, GridRowSelectionModel } from '@mui/x-data-grid';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';

/** แสดงช่องค้นหาเมื่อเลือกเกินจำนวนนี้ */
const ROLE_PAGE_SIZE = 10;

type MemberRow = StudentGroupMembership & { id: string };

/** กันไม่ให้ DataGrid จับปุ่มคีย์บอร์ด (เช่น space, ลูกศร) ขณะพิมพ์ในช่อง */
/** ปุ่มไอคอนแดงแบบเดียวกับปุ่มลบในแถวของหน้ารายการ */
const rowActionSx = { color: 'error.main', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) } } as const;

const stopGridKeys = (event: React.KeyboardEvent) => event.stopPropagation();

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

/**
 * สมาชิกและบทบาทในกลุ่ม
 *
 * - เลือกคนด้วยตัวเลือกเดียวกับ "เพิ่มคน" ของสิทธิ์กลุ่มผู้ใช้ (`MembersPicker`):
 *   ตารางรายบุคคลค้นหาจาก server และแท็บเลือกทั้งประเภท
 * - ตาม logic ของกลุ่มรายวิชา: คนที่เลือกเข้ามาเป็น "สมาชิก" ก่อน แล้วกำหนดบทบาท
 *   (อาจารย์ที่ปรึกษา หัวหน้า สมาชิก) และตำแหน่งได้ในรายการสมาชิกที่เลือกด้านล่าง
 * - เลือกได้เฉพาะบัญชีที่ใช้งานอยู่ สมาชิกเดิมที่บัญชีถูกปิดยังอยู่ในรายการเพื่อนำออกได้
 */
export default function GroupMembersEditor({
  users,
  people,
  memberships,
  getMemberships,
  onChange,
}: {
  /** ผู้ใช้ที่ใช้งานอยู่ทั้งหมด (ใช้นับและเลือกตามประเภท) */
  users: SystemUserDto[];
  /** ชื่อ/รหัสของทุกคนที่อาจเป็นสมาชิก รวมสมาชิกเดิมที่บัญชีถูกปิด */
  people: MemberCandidate[];
  memberships: StudentGroupMembership[];
  /** ค่าล่าสุดของฟอร์ม (การเลือกทั้งประเภทจะ toggle หลายคนต่อกันในครั้งเดียว) */
  getMemberships: () => StudentGroupMembership[];
  onChange: (memberships: StudentGroupMembership[]) => void;
}) {
  const tid = useFormTestId()('members') ?? 'members';
  // ประเภทที่ติ๊กไว้ใช้แค่เป็นทางลัดในหน้านี้ กลุ่มเก็บสมาชิกเป็นรายคน
  const [types, setTypes] = React.useState<string[]>([]);
  const byId = React.useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);
  const userIds = React.useMemo(() => memberships.map((member) => member.userId), [memberships]);
  // รายการบทบาทแบ่งหน้า + ค้นหา กันหน้าค้างตอนเลือกคนจำนวนมาก (เช่น ติ๊กทั้งหมด)
  const [roleQuery, setRoleQuery] = React.useState('');
  const q = roleQuery.trim().toLocaleLowerCase();
  const filteredMembers = q
    ? memberships.filter((member) => {
        const person = byId.get(member.userId);
        return [person?.name, person?.code, person?.typeLabel, member.position].filter(Boolean).join(' ').toLocaleLowerCase().includes(q);
      })
    : memberships;

  const toggleUser = (userId: string) => {
    const current = getMemberships();
    onChange(
      current.some((member) => member.userId === userId)
        ? current.filter((member) => member.userId !== userId)
        : [...current, { userId, roleId: 'MEMBER', position: '' }],
    );
  };
  const setMany = (ids: string[], selected: boolean) => {
    const current = getMemberships();
    if (selected) {
      const have = new Set(current.map((member) => member.userId));
      onChange([...current, ...ids.filter((id) => !have.has(id)).map((userId) => ({ userId, roleId: 'MEMBER' as const, position: '' }))]);
    } else {
      const drop = new Set(ids);
      onChange(current.filter((member) => !drop.has(member.userId)));
    }
  };
  const toggleType = (typeId: string) =>
    setTypes((current) => (current.includes(typeId) ? current.filter((id) => id !== typeId) : [...current, typeId]));
  const update = (userId: string, patch: Partial<StudentGroupMembership>) =>
    onChange(getMemberships().map((member) => (member.userId === userId ? { ...member, ...patch } : member)));

  // ติ๊กหลายคนแล้วกำหนดบทบาท/ตำแหน่งพร้อมกัน
  const [selection, setSelection] = React.useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });
  const [bulkRole, setBulkRole] = React.useState<GroupMemberRole | ''>('');
  const [bulkPosition, setBulkPosition] = React.useState('');
  const visibleIds = filteredMembers.map((member) => member.userId);
  const selectedIds = selection.type === 'include'
    ? visibleIds.filter((id) => selection.ids.has(id))
    : visibleIds.filter((id) => !selection.ids.has(id));
  const clearSelection = () => setSelection({ type: 'include', ids: new Set() });
  const applyBulk = () => {
    const ids = new Set(selectedIds);
    onChange(getMemberships().map((member) => (ids.has(member.userId)
      ? { ...member, ...(bulkRole ? { roleId: bulkRole } : {}), ...(bulkPosition.trim() ? { position: bulkPosition.trim() } : {}) }
      : member)));
    setBulkRole('');
    setBulkPosition('');
    clearSelection();
  };
  const removeSelected = () => {
    setMany(selectedIds, false);
    clearSelection();
  };

  const roleColumns: GridColDef<MemberRow>[] = [
    {
      field: 'member',
      headerName: 'สมาชิก',
      flex: 1,
      minWidth: 220,
      sortable: false,
      valueGetter: (_v, row) => byId.get(row.userId)?.name ?? row.userId,
      renderCell: ({ row }) => {
        const person = byId.get(row.userId);
        const color = userTypeColor(person?.typeCode ?? person?.typeLabel);
        return (
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Avatar sx={{ width: 32, height: 32, fontSize: 12, flexShrink: 0, bgcolor: alpha(color, 0.12), color }}>
              {initials(person?.name ?? '?')}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>{person?.name ?? row.userId}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                {[person?.code, person?.typeLabel].filter(Boolean).join(', ') || '-'}
              </Typography>
            </Box>
          </Stack>
        );
      },
    },
    {
      field: 'roleId',
      headerName: 'บทบาท',
      width: 190,
      sortable: false,
      renderCell: ({ row }) => {
        const role = STUDENT_GROUP_ROLES[row.roleId];
        return (
          <Select
            size="small"
            fullWidth
            value={row.roleId}
            onKeyDown={stopGridKeys}
            SelectDisplayProps={{ 'data-testid': `${tid}-option-role-select` } as React.HTMLAttributes<HTMLDivElement>}
            onChange={(event) => update(row.userId, { roleId: event.target.value as GroupMemberRole })}
            renderValue={(code) => {
              const RoleIcon = groupRoleIcon(code);
              return (
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <RoleIcon sx={{ fontSize: 16, color: role.color }} />
                  <span>{STUDENT_GROUP_ROLES[code].label}</span>
                </Stack>
              );
            }}
            sx={{ fontSize: 14 }}
          >
            {(Object.keys(STUDENT_GROUP_ROLES) as GroupMemberRole[]).map((code) => {
              const RoleIcon = groupRoleIcon(code);
              return (
                <MenuItem key={code} value={code} sx={{ gap: 1 }}>
                  <RoleIcon sx={{ fontSize: 18, color: STUDENT_GROUP_ROLES[code].color }} />
                  {STUDENT_GROUP_ROLES[code].label}
                </MenuItem>
              );
            })}
          </Select>
        );
      },
    },
    {
      field: 'position',
      headerName: 'ตำแหน่ง',
      flex: 0.8,
      minWidth: 200,
      sortable: false,
      renderCell: ({ row }) => (
        <TextField
          size="small"
          fullWidth
          value={row.position}
          onKeyDown={stopGridKeys}
          onChange={(event) => update(row.userId, { position: event.target.value })}
          slotProps={{ htmlInput: { 'data-testid': `${tid}-option-position-input`, 'aria-label': 'ตำแหน่ง' } }}
          placeholder="ตำแหน่ง (ไม่บังคับ)"
        />
      ),
    },
    {
      field: 'remove',
      headerName: '',
      width: 56,
      sortable: false,
      align: 'center',
      renderCell: ({ row }) => (
        <Tooltip title="นำออก">
          <IconButton
            size="small"
            aria-label={`นำ ${byId.get(row.userId)?.name ?? row.userId} ออก`}
            data-testid={`${tid}-selected-remove-button`}
            onClick={() => toggleUser(row.userId)}
            sx={rowActionSx}
          >
            <DeleteOutlineRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Stack spacing={3} sx={{ minWidth: 0 }}>
      <Box>
        <Box sx={{ mb: 1 }}>
          <SectionHeader level={2} title="เลือกผู้ใช้" meta={`${memberships.length} คน`} description="ติ๊กทีละคนจากตาราง หรือเลือกทั้งประเภทผู้ใช้" />
        </Box>
      <MembersPicker
        users={users}
        userIds={userIds}
        types={types}
        onToggleUser={toggleUser}
        onToggleType={toggleType}
        onSetMany={setMany}
        statusCode="ACTIVE"
        testId={tid}
      />
      </Box>

      <Box>
        <Box sx={{ mb: 1.5 }} data-testid={`${tid}-selected-count`}>
          <SectionHeader level={2} title="บทบาทและตำแหน่งของสมาชิก" meta={`${memberships.length} คน`} description="คนที่เพิ่มเข้ามาเริ่มเป็นสมาชิก เปลี่ยนบทบาทและระบุตำแหน่งได้ที่นี่" />
        </Box>

        {memberships.length > ROLE_PAGE_SIZE && (
          <Box sx={{ mb: 1.5 }}>
            <FilterBar
              disableCard
              testId={`${tid}-roles`}
              search={{ value: roleQuery, onChange: setRoleQuery, placeholder: 'ค้นหาสมาชิกที่เลือก…' }}
              active={Boolean(roleQuery.trim())}
              onReset={() => setRoleQuery('')}
            />
          </Box>
        )}

        {selectedIds.length > 0 && (
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1}
            data-testid={`${tid}-bulk-bar`}
            sx={{ alignItems: { md: 'center' }, mb: 1.5, p: 1.25, borderRadius: 1.5, bgcolor: alpha(ACCENT.violet, 0.06), border: '1px solid', borderColor: alpha(ACCENT.violet, 0.2) }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600, color: ACCENT.violet, flexShrink: 0, mr: { md: 1 } }}>
              เลือก {selectedIds.length} คน
            </Typography>
            <Select
              size="small"
              displayEmpty
              value={bulkRole}
              onChange={(event) => setBulkRole(event.target.value as GroupMemberRole | '')}
              SelectDisplayProps={{ 'data-testid': `${tid}-bulk-role-select` } as React.HTMLAttributes<HTMLDivElement>}
              renderValue={(code) => (code ? STUDENT_GROUP_ROLES[code as GroupMemberRole].label : <Box component="span" sx={{ color: 'text.secondary' }}>บทบาท (ไม่เปลี่ยน)</Box>)}
              sx={{ minWidth: 180, bgcolor: 'background.paper', fontSize: 14 }}
            >
              <MenuItem value="">ไม่เปลี่ยนบทบาท</MenuItem>
              {(Object.keys(STUDENT_GROUP_ROLES) as GroupMemberRole[]).map((code) => {
                const RoleIcon = groupRoleIcon(code);
                return (
                  <MenuItem key={code} value={code} sx={{ gap: 1 }}>
                    <RoleIcon sx={{ fontSize: 18, color: STUDENT_GROUP_ROLES[code].color }} />
                    {STUDENT_GROUP_ROLES[code].label}
                  </MenuItem>
                );
              })}
            </Select>
            <TextField
              size="small"
              value={bulkPosition}
              onChange={(event) => setBulkPosition(event.target.value)}
              placeholder="ตำแหน่ง (เว้นว่าง = ไม่เปลี่ยน)"
              slotProps={{ htmlInput: { 'data-testid': `${tid}-bulk-position-input` } }}
              sx={{ flex: 1, bgcolor: 'background.paper' }}
            />
            <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignItems: 'center' }}>
              <Button size="sm" variant="solid" color={ACCENT.green} startIcon={CheckRoundedIcon} disabled={!bulkRole && !bulkPosition.trim()} onClick={applyBulk} data-testid={`${tid}-bulk-apply-button`}>
                ใช้กับที่เลือก
              </Button>
              <Button size="sm" variant="solid" color={ACCENT.red} startIcon={DeleteOutlineRoundedIcon} onClick={removeSelected} data-testid={`${tid}-bulk-remove-button`}>
                นำออก
              </Button>
              <Tooltip title="ยกเลิกการเลือก">
                <IconButton size="small" aria-label="ยกเลิกการเลือก" data-testid={`${tid}-bulk-cancel-button`} onClick={clearSelection} sx={rowActionSx}>
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          </Stack>
        )}
        <DataTable<MemberRow>
          rows={filteredMembers.map((member) => ({ ...member, id: member.userId }))}
          columns={roleColumns}
          getRowId={(row) => row.id}
          rowHeight={64}
          testId={`${tid}-roles-table`}
          noRowsLabel={memberships.length ? 'ไม่พบสมาชิกที่ตรงกับคำค้น' : 'ยังไม่ได้เลือกสมาชิก'}
          noRowsDescription={memberships.length ? 'ลองใช้คำค้นอื่น' : 'ติ๊กผู้ใช้จากตารางด้านบน หรือเลือกทั้งประเภท'}
          noRowsIcon={memberships.length ? SearchOffRoundedIcon : GroupsOutlinedIcon}
          disableColumnMenu
          checkboxSelection
          rowSelectionModel={selection}
          onRowSelectionModelChange={setSelection}
        />
      </Box>
    </Stack>
  );
}
