'use client';

import * as React from 'react';
import { Box, Pagination, Stack, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { alpha } from '@mui/material/styles';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import type { MyEvaluationTargetMemberDto } from '@/models';
import { RADIUS } from '@/theme/surfaces';
import { groupRoleColor } from '@/config';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import FilterBar from '@/components/common/FilterBar';
import UserAvatar from '@/components/common/UserAvatar';

const LEADER = 'LEADER';
/** แสดงสูงสุด 3 แถวต่อหน้า เกินนั้นแบ่งหน้า */
const ROWS = 3;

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
    return <EmptyState size="sm" icon={GroupsOutlinedIcon} title="ยังไม่มีสมาชิกในรายวิชานี้" />;
  }

  if (compact) {
    // แสดงอวาตาร์ซ้อนกันไม่เกิน MAX คน ที่เหลือรวมเป็น +N เพื่อไม่ให้เบียดชื่อกลุ่ม
    const MAX = 4;
    const visible = members.slice(0, MAX);
    const rest = members.length - visible.length;
    return (
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'nowrap' }}>
        {visible.map((member) => (
          <Tooltip key={member.user_id} title={`${member.code ? `${member.code} ` : ''}${member.name}, ${member.role_name}`}>
            <UserAvatar name={member.name} color={groupRoleColor(member.role)} size={28} sx={{ ml: -0.75, '&:first-of-type': { ml: 0 } }} />
          </Tooltip>
        ))}
        {rest > 0 && (
          <Tooltip title={`สมาชิกทั้งหมด ${members.length} คน`}>
            <UserAvatar size={28} sx={{ ml: -0.75, background: (theme) => theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[200], color: 'text.secondary', fontSize: 11 }}>+{rest}</UserAvatar>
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
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
        <Typography variant="subtitle2">สมาชิกในทีม</Typography>
        <Typography variant="caption" color="text.secondary">{matched.length === members.length ? `${members.length} คน` : `${matched.length} จาก ${members.length} คน`}</Typography>
      </Stack>
      <FilterBar
        disableCard
        testId="team-members"
        search={{ value: query, onChange: (value) => { setQuery(value); setPage(1); }, placeholder: 'ค้นหาชื่อหรือรหัส' }}
        filters={roles.length > 1 ? [{
          key: 'role',
          label: 'บทบาท',
          value: role,
          onChange: (value) => { setRole(value); setPage(1); },
          options: [{ value: 'all', label: 'ทุกบทบาท' }, ...roles.map((name) => ({ value: name, label: name }))],
        }] : []}
        active={Boolean(query.trim()) || role !== 'all'}
        onReset={() => { setQuery(''); setRole('all'); setPage(1); }}
      />

      {!shown.length && <EmptyState size="sm" icon={SearchOffRoundedIcon} title="ไม่พบสมาชิกที่ตรงกับเงื่อนไข" description="ลองเปลี่ยนคำค้นหาหรือตัวกรอง" />}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: 1 }}>
        {shown.map((member) => {
          const leader = member.role === LEADER;
          const color = groupRoleColor(member.role);
          return (
            <Stack key={member.user_id} direction="row" spacing={1.25} sx={{ alignItems: 'center', px: 1.25, py: 1, borderRadius: RADIUS.card, bgcolor: alpha(theme.palette.text.primary, 0.03), minWidth: 0 }}>
              <UserAvatar name={member.name} color={color} size={34} />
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
