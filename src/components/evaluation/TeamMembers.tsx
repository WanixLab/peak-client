'use client';

import * as React from 'react';
import { Avatar, Box, InputAdornment, MenuItem, Pagination, Stack, TextField, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { alpha } from '@mui/material/styles';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import type { MyEvaluationTargetMemberDto } from '@/models';
import { RADIUS } from '@/theme/surfaces';
import { groupRoleColor } from '@/config';

const LEADER = 'LEADER';
/** แสดงสูงสุด 3 แถวต่อหน้า เกินนั้นแบ่งหน้า */
const ROWS = 3;
const initial = (name: string) => name.replace(/^(นาย|นางสาว|นาง)\s*/, '').trim().charAt(0) || '?';

/** รายชื่อสมาชิกของทีมที่ถูกประเมิน — `compact` แสดงเป็นแถวอวาตาร์ (การ์ด), ปกติแสดงเป็นรายการเต็ม */
export default function TeamMembers({ members, compact = false }: { members: MyEvaluationTargetMemberDto[]; compact?: boolean }) {
  const theme = useTheme();
  const xl = useMediaQuery(theme.breakpoints.up('xl'));
  const sm = useMediaQuery(theme.breakpoints.up('sm'));
  const columns = xl ? 3 : sm ? 2 : 1;
  const [query, setQuery] = React.useState('');
  const [role, setRole] = React.useState('all');
  const [page, setPage] = React.useState(1);
  if (!members.length) {
    return <Typography variant="caption" color="text.secondary">ยังไม่มีสมาชิกในรายวิชานี้</Typography>;
  }

  if (compact) {
    // แสดงอวาตาร์ซ้อนกันไม่เกิน MAX คน ที่เหลือรวมเป็น +N เพื่อไม่ให้เบียดชื่อกลุ่ม
    const MAX = 4;
    const visible = members.slice(0, MAX);
    const rest = members.length - visible.length;
    const ring = { width: 28, height: 28, fontSize: 12, border: '2px solid', borderColor: 'background.paper', ml: -0.75, '&:first-of-type': { ml: 0 } };
    return (
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'nowrap' }}>
        {visible.map((member) => (
          <Tooltip key={member.user_id} title={`${member.code ? `${member.code} ` : ''}${member.name}, ${member.role_name}`}>
            <Avatar sx={{ ...ring, bgcolor: alpha(groupRoleColor(member.role), 0.18), color: groupRoleColor(member.role) }}>
              {initial(member.name)}
            </Avatar>
          </Tooltip>
        ))}
        {rest > 0 && (
          <Tooltip title={`สมาชิกทั้งหมด ${members.length} คน`}>
            <Avatar sx={{ ...ring, fontSize: 11, fontWeight: 600, bgcolor: 'action.selected', color: 'text.secondary' }}>+{rest}</Avatar>
          </Tooltip>
        )}
      </Stack>
    );
  }

  // หัวหน้ากลุ่มขึ้นก่อน แล้วกรองตามคำค้นและบทบาท
  const roles = [...new Set(members.map((m) => m.role_name).filter(Boolean))];
  const sorted = [...members].sort((a, b) => Number(b.role === LEADER) - Number(a.role === LEADER));
  const q = query.trim().toLocaleLowerCase();
  const matched = sorted.filter((m) => (role === 'all' || m.role_name === role)
    && (!q || [m.name, m.code, m.role_name, m.position].filter(Boolean).join(' ').toLocaleLowerCase().includes(q)));
  const pageSize = columns * ROWS;
  const pages = Math.max(1, Math.ceil(matched.length / pageSize));
  const current = Math.min(page, pages);
  const shown = matched.slice((current - 1) * pageSize, current * pageSize);

  return (
    <Stack spacing={1.5}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.25} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
          <Typography variant="subtitle2">สมาชิกในทีม</Typography>
          <Typography variant="caption" color="text.secondary">{matched.length === members.length ? `${members.length} คน` : `${matched.length} จาก ${members.length} คน`}</Typography>
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ ml: { md: 'auto' } }}>
          <TextField
            size="small"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            placeholder="ค้นหาชื่อหรือรหัส"
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchRoundedIcon sx={{ fontSize: 19 }} /></InputAdornment> }, htmlInput: { 'aria-label': 'ค้นหาสมาชิก' } }}
            sx={{ width: { sm: 240 } }}
          />
          {roles.length > 1 && <TextField
            select
            size="small"
            value={role}
            onChange={(event) => { setRole(event.target.value); setPage(1); }}
            slotProps={{ htmlInput: { 'aria-label': 'กรองตามบทบาท' } }}
            sx={{ width: { sm: 180 } }}
          >
            <MenuItem value="all">ทุกบทบาท</MenuItem>
            {roles.map((name) => <MenuItem key={name} value={name}>{name}</MenuItem>)}
          </TextField>}
        </Stack>
      </Stack>

      {!shown.length && <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>ไม่พบสมาชิกที่ตรงกับเงื่อนไข</Typography>}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 1 }}>
        {shown.map((member) => {
          const leader = member.role === LEADER;
          const color = groupRoleColor(member.role);
          return (
            <Stack key={member.user_id} direction="row" spacing={1.25} sx={{ alignItems: 'center', px: 1.25, py: 1, borderRadius: RADIUS.card, bgcolor: alpha(theme.palette.text.primary, 0.03), minWidth: 0 }}>
              <Avatar sx={{ width: 34, height: 34, fontSize: 14, bgcolor: alpha(color, 0.14), color }}>{initial(member.name)}</Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <Typography variant="body2" noWrap >{member.name}</Typography>
                  {leader && <StarRoundedIcon sx={{ fontSize: 16, color }} />}
                </Stack>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                  {[member.code, member.role_name, member.position].filter(Boolean).join(', ')}
                </Typography>
              </Box>
            </Stack>
          );
        })}
      </Box>
      <Pagination count={pages} page={current} onChange={(_, value) => setPage(value)} showFirstButton showLastButton size="small" shape="rounded" color="primary" sx={{ alignSelf: 'center' }} />
    </Stack>
  );
}
