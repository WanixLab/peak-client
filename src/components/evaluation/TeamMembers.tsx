'use client';

import { Avatar, Box, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import type { MyEvaluationTargetMemberDto } from '@/models';
import { RADIUS } from '@/theme/surfaces';
import { ACCENT } from '@/theme/accents';

const LEADER = 'LEADER';
const initial = (name: string) => name.replace(/^(นาย|นางสาว|นาง)\s*/, '').trim().charAt(0) || '?';

/** รายชื่อสมาชิกของทีมที่ถูกประเมิน — `compact` แสดงเป็นแถวอวาตาร์ (การ์ด), ปกติแสดงเป็นรายการเต็ม */
export default function TeamMembers({ members, compact = false }: { members: MyEvaluationTargetMemberDto[]; compact?: boolean }) {
  if (!members.length) {
    return <Typography variant="caption" color="text.secondary">ยังไม่มีสมาชิกในรายวิชานี้</Typography>;
  }

  if (compact) {
    return (
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
        {members.map((member) => (
          <Tooltip key={member.user_id} title={`${member.code ? `${member.code} · ` : ''}${member.name} · ${member.role_name}`}>
            <Avatar sx={{ width: 26, height: 26, fontSize: 12, fontWeight: 700, bgcolor: alpha(member.role === LEADER ? ACCENT.amber : ACCENT.violet, 0.14), color: member.role === LEADER ? ACCENT.amber : ACCENT.violet }}>
              {initial(member.name)}
            </Avatar>
          </Tooltip>
        ))}
        <Typography variant="caption" color="text.secondary">{members.length} คน</Typography>
      </Stack>
    );
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' }, gap: 1 }}>
      {members.map((member) => {
        const leader = member.role === LEADER;
        const color = leader ? ACCENT.amber : ACCENT.violet;
        return (
          <Stack key={member.user_id} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1, borderRadius: RADIUS.card, border: '1px solid', borderColor: 'divider', minWidth: 0 }}>
            <Avatar sx={{ width: 34, height: 34, fontSize: 14, fontWeight: 700, bgcolor: alpha(color, 0.14), color }}>{initial(member.name)}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{member.name}</Typography>
                {leader && <StarRoundedIcon sx={{ fontSize: 16, color }} />}
              </Stack>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                {[member.code, member.role_name, member.position].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
          </Stack>
        );
      })}
    </Box>
  );
}
