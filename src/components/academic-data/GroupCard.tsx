'use client';

import * as React from 'react';
import {
  Avatar,
  AvatarGroup,
  Box,
  Card,
  CardContent,
  IconButton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import GroupsIcon from '@mui/icons-material/Groups';
import PeopleIcon from '@mui/icons-material/People';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { softCardHover } from '@/theme/surfaces';
import { membersOf, type Group } from '@/data/academicData';
import { STUDENT_GROUP_ROLES } from '@/components/academic-data/StudentMembersPicker';

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

const AVATAR_PALETTE = [
  { bg: '#ede9fe', color: ACCENT.violet },
  { bg: '#dbeafe', color: ACCENT.blue },
  { bg: '#cffafe', color: ACCENT.cyan },
  { bg: '#dcfce7', color: ACCENT.green },
];

/** การ์ดสรุปหนึ่งกลุ่ม — แสดงสมาชิกและจำนวนตามบทบาท พร้อมปุ่มแก้ไข/ลบ */
export default function GroupCard({
  group,
  onEdit,
  onDelete,
}: {
  group: Group;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const members = membersOf(group);
  const roleCounts = (
    group.memberDetails ??
    members.map((member, index) => ({
      studentId: member.id,
      roleId: index === 0 ? 'LEADER' : 'MEMBER',
      position: '',
    }))
  ).reduce<Record<string, number>>(
    (counts, member) => ({
      ...counts,
      [member.roleId]: (counts[member.roleId] ?? 0) + 1,
    }),
    {},
  );

  return (
    <Card
      sx={[
        softCardHover,
        {
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          '@keyframes groupCardSheen': {
            '0%': { backgroundPosition: '0% 50%' },
            '100%': { backgroundPosition: '200% 50%' },
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: '0 0 auto 0',
            height: 4,
            backgroundImage: `linear-gradient(90deg, ${alpha(ACCENT.violet, 0.35)}, ${
              ACCENT.violet
            }, ${alpha(ACCENT.violet, 0.35)}, ${ACCENT.violet}, ${alpha(
              ACCENT.violet,
              0.35,
            )})`,
            backgroundSize: '200% 100%',
            backgroundPosition: '0% 50%',
          },
          '&:hover::before': {
            animation: 'groupCardSheen 2.5s linear infinite',
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          },
        },
      ]}
    >
      <CardContent sx={{ p: 2.25, pt: 2.5, '&:last-child': { pb: 2.25 } }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', mb: 2 }}>
          <Avatar
            variant="rounded"
            sx={{
              background: `linear-gradient(135deg, ${alpha(ACCENT.violet, 0.18)}, ${alpha(
                ACCENT.violet,
                0.08,
              )})`,
              color: ACCENT.violet,
              width: 44,
              height: 44,
              borderRadius: 2.5,
              boxShadow: `inset 0 0 0 1px ${alpha(ACCENT.violet, 0.15)}`,
            }}
          >
            <GroupsIcon />
          </Avatar>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 500,
                lineHeight: 1.35,
                display: '-webkit-box',
                WebkitBoxOrient: 'vertical',
                WebkitLineClamp: 2,
                overflow: 'hidden',
              }}
            >
              {group.name}
            </Typography>
          </Box>
          <Stack direction="row" spacing={0.25}>
            <Tooltip title="แก้ไข">
              <IconButton
                size="small"
                onClick={onEdit}
                sx={{ '&:hover': { bgcolor: alpha(ACCENT.blue, 0.1), color: ACCENT.blue } }}
              >
                <EditIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="ลบ">
              <IconButton
                size="small"
                onClick={onDelete}
                sx={{
                  color: 'text.secondary',
                  '&:hover': { color: 'error.main', bgcolor: alpha(ACCENT.red, 0.08) },
                }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        <Box
          sx={{
            p: 1.5,
            borderRadius: 2.5,
            bgcolor: alpha(ACCENT.violet, 0.05),
            border: '1px solid',
            borderColor: alpha(ACCENT.violet, 0.12),
          }}
        >
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}
          >
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              สมาชิกในทีม
            </Typography>
            <Chip
              size="sm"
              variant="plain"
              icon={PeopleIcon}
              color={ACCENT.violet}
              label={`${members.length} คน`}
            />
          </Stack>
          <AvatarGroup
            max={5}
            sx={{
              justifyContent: 'flex-start',
              mb: 1.5,
              '& .MuiAvatar-root': {
                width: 34,
                height: 34,
                fontSize: 12,
                fontWeight: 700,
                border: '3px solid',
                borderColor: 'background.paper',
                boxShadow: '0 0 0 1px rgba(109, 40, 217, 0.08)',
              },
            }}
          >
            {members.map((member, index) => {
              const color = AVATAR_PALETTE[index % AVATAR_PALETTE.length];
              return (
                <Tooltip key={member.id} title={`${member.name} (${member.code})`}>
                  <Avatar sx={{ bgcolor: color.bg, color: color.color }}>
                    {initials(member.name)}
                  </Avatar>
                </Tooltip>
              );
            })}
          </AvatarGroup>
          <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
            {Object.entries(roleCounts).map(([role, count]) => {
              const meta = STUDENT_GROUP_ROLES[role as keyof typeof STUDENT_GROUP_ROLES];
              return meta ? (
                <Chip
                  key={role}
                  size="sm"
                  variant="plain"
                  color={meta.color}
                  label={`${meta.label} ${count}`}
                />
              ) : null;
            })}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
}
