'use client';

import * as React from 'react';
import { Avatar, AvatarGroup, Box, Card, Divider, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import { ACCENT } from '@/theme/accents';
import { softCardHover } from '@/theme/surfaces';
import { groupRoleColor, groupRolesConfig, type GroupRoleCode } from '@/config';
import type { GroupDto } from '@/models';
import EmptyState from '@/components/common/EmptyState';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';

type GroupMember = GroupDto['members'][number];
/** ข้อมูลที่อวาตาร์ใช้จริง — รองรับทั้งสมาชิกเต็มและแบบย่อ (member-previews) */
type AvatarMember = Pick<GroupMember, 'id'> & {
  role: { code: string };
  user: Pick<GroupMember['user'], 'name' | 'username' | 'profile_url'>;
  student: Pick<NonNullable<GroupMember['student']>, 'name' | 'student_code'> | null;
};

const ROLE_ORDER: GroupRoleCode[] = ['ADVISOR', 'LEADER', 'MEMBER'];

const initials = (name: string) =>
  name.replace(/^(นาย|นางสาว|นาง)\s*/, '').split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

const memberName = (m: AvatarMember) => m.student?.name ?? m.user.name;
const memberCode = (m: AvatarMember) => m.student?.student_code ?? m.user.username;
const roleLabel = (code: string) => groupRolesConfig[code as GroupRoleCode]?.label ?? code;

/** เรียงที่ปรึกษา หัวหน้า แล้วสมาชิก */
const sortByRole = <T extends { role: { code: string } }>(members: T[]) =>
  [...members].sort((a, b) => ROLE_ORDER.indexOf(a.role.code as GroupRoleCode) - ROLE_ORDER.indexOf(b.role.code as GroupRoleCode));

/** อวาตาร์ซ้อน — ใช้รูปโปรไฟล์ ไม่มีรูปใช้อักษรย่อสีตามบทบาท */
export function MemberAvatars({ members, max, size, total }: { members: AvatarMember[]; max: number; size: number; total?: number }) {
  return (
    <AvatarGroup
      max={max}
      total={total}
      sx={{
        justifyContent: 'flex-start',
        '& .MuiAvatar-root': { width: size, height: size, fontSize: size * 0.4, fontWeight: 600, border: '2px solid', borderColor: 'background.paper' },
      }}
    >
      {sortByRole(members).map((m) => {
        const color = groupRoleColor(m.role.code);
        return (
          <Tooltip key={m.id} title={`${memberName(m)} (${memberCode(m)}), ${roleLabel(m.role.code)}`}>
            <Avatar src={m.user.profile_url || undefined} alt={memberName(m)} sx={{ bgcolor: alpha(color, 0.14), color }}>
              {initials(memberName(m))}
            </Avatar>
          </Tooltip>
        );
      })}
    </AvatarGroup>
  );
}

/** จำนวนตามบทบาท แสดงเป็นจุดสีกับข้อความ */
export const roleCountsOf = (members: { role: { code: string } }[]) =>
  members.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.role.code]: (acc[m.role.code] ?? 0) + 1 }), {});

export function RoleSummary({ counts }: { counts: Record<string, number> }) {
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', columnGap: 2, rowGap: 0.5, alignItems: 'center' }}>
      {ROLE_ORDER.filter((code) => counts[code]).map((code) => (
        <Stack key={code} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: groupRoleColor(code) }} />
          <Typography variant="caption" color="text.secondary">
            {roleLabel(code)} <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>{counts[code]}</Box>
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

/** `testId` prefix → `<testId>-view-button` / `<testId>-edit-button` / `<testId>-delete-button`. ไม่ส่ง onEdit/onDelete = ดูได้อย่างเดียว */
export function GroupActions({ group, onEdit, onDelete, testId }: { group: { name: string }; onEdit?: () => void; onDelete?: () => void; testId?: string }) {
  return (
    <Stack direction="row" sx={{ flexShrink: 0, mr: -0.75 }}>
      {onEdit &&       <Tooltip title="แก้ไข">
        <IconButton size="small" aria-label={`แก้ไขกลุ่ม ${group.name}`} data-testid={testId ? `${testId}-edit-button` : undefined} onClick={onEdit}
          sx={{ color: 'text.secondary', '&:hover': { color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.1) } }}>
          <EditIcon fontSize="small" />
        </IconButton>
      </Tooltip>}
      {onDelete && <Tooltip title="ลบ">
        <IconButton size="small" aria-label={`ลบกลุ่ม ${group.name}`} data-testid={testId ? `${testId}-delete-button` : undefined} onClick={onDelete}
          sx={{ color: 'error.main', '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) } }}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      </Tooltip>}
    </Stack>
  );
}

type Props = {
  group: GroupDto;
  canManage?: boolean;
  /** แสดงรายวิชาของกลุ่ม — ใช้ตอนหน้ารายการแสดงกลุ่มของทุกรายวิชา */
  showCourse?: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

/** การ์ดสรุปหนึ่งกลุ่ม — ชื่อกลุ่ม สมาชิก และจำนวนตามบทบาท */
export default function GroupCard({ group, canManage = true, showCourse = false, onEdit, onDelete }: Props) {
  const members = group.members;
  return (
    <Card sx={[softCardHover, { height: '100%', display: 'flex', flexDirection: 'column' }]}>
      <Stack direction="row" spacing={1} sx={{ px: 2.5, pt: 2.25, pb: 2, alignItems: 'flex-start' }}>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, lineHeight: 1.4 }} noWrap title={group.name}>
            {group.name}
          </Typography>
          {showCourse && (
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
              {group.course.code} {group.course.name}
            </Typography>
          )}
        </Box>
        {canManage && <GroupActions group={group} onEdit={onEdit} onDelete={onDelete} />}
      </Stack>
      <Divider />
      <Stack spacing={1.5} sx={{ px: 2.5, py: 2, flexGrow: 1 }}>
        {members.length === 0 ? (
          <EmptyState size="sm" icon={GroupsOutlinedIcon} title="ยังไม่มีสมาชิก" />
        ) : (
          <>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <MemberAvatars members={members} max={6} size={30} />
              <Typography variant="body2" color="text.secondary">{members.length} คน</Typography>
            </Stack>
            <RoleSummary counts={roleCountsOf(members)} />
          </>
        )}
      </Stack>
    </Card>
  );
}
