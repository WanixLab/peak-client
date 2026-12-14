'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import PageSkeleton from '@/components/common/PageSkeleton';
import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Avatar, Box, Card, Divider, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { HeaderAction, HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import EditIcon from '@mui/icons-material/EditOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import PeopleIcon from '@mui/icons-material/PeopleOutlined';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { usePagePermission } from '@/components/layout/PagePermission';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { CATEGORY_COLORS, groupRoleColor, groupRoleIcon, groupRolesConfig, type GroupRoleCode } from '@/config';
import type { GroupDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as groupService from '@/services/groupService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { RoleSummary, roleCountsOf } from './GroupCard';
import EmptyState from '@/components/common/EmptyState';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import UserAvatar from '@/components/common/UserAvatar';

const LIST_PATH = '/academic-data/groups';
const ROLE_ORDER: GroupRoleCode[] = ['ADVISOR', 'LEADER', 'MEMBER'];

type GroupMember = GroupDto['members'][number];

const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : undefined; // th-TH แสดงเป็น พ.ศ.

const roleLabel = (code: string) => groupRolesConfig[code as GroupRoleCode]?.label ?? code;
const memberName = (m: GroupMember) => m.student?.name ?? m.user.name;
const memberCode = (m: GroupMember) => m.student?.student_code ?? m.user.username;

/**
 * หน้ารายละเอียดกลุ่ม — /view/[id]?course= (กลุ่มโหลดผ่าน GET /groups/by-course แล้วหา id)
 */
export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { canManage } = usePagePermission();
  const groupId = decodeURIComponent(id);
  const courseId = searchParams.get('course') ?? '';
  const [group, setGroup] = React.useState<GroupDto>();
  useBreadcrumbLabel(id, group?.name);
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let current = true;
    (courseId ? groupService.listByCourse(courseId) : Promise.reject(new Error('ไม่พบรายวิชาของกลุ่ม')))
      .then((rows) => { if (current) setGroup(rows.find((row) => row.id === groupId)); })
      .catch((err: unknown) => {
        if (current) setLoadError(err instanceof ApiError && err.status === 404 ? 'ไม่พบกลุ่ม' : err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ');
      })
      .finally(() => { if (current) setLoaded(true); });
    return () => { current = false; };
  }, [courseId, groupId, attempt]);

  const back = () => router.push(LIST_PATH);

  if (!loaded) return <PageSkeleton variant="detail" aside="left" />;
  if (!group) {
    // keep the page frame (header + back) and show the state in a soft card, like the list pages
    return <Stack spacing={3}>
      <PageHeader testId="group-detail" title="รายละเอียดกลุ่ม" eyebrow="ข้อมูลวิชาการ" icon={GroupsIcon} gradientTo={ACCENT.violet} description="ข้อมูลกลุ่มและสมาชิก"
        actions={<HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" onClick={back} testId="group-detail-back-button" /></HeaderActionGroup>} />
      {loadError && loadError !== 'ไม่พบกลุ่ม'
        ? <LoadErrorState panel message={loadError} title="โหลดข้อมูลกลุ่มไม่สำเร็จ" onRetry={() => { setLoadError(undefined); setLoaded(false); setAttempt((n) => n + 1); }} testId="group-detail-load-error" />
        : <EmptyState panel icon={SearchOffRoundedIcon} title={<span data-testid="group-detail-not-found-message">ไม่พบกลุ่ม</span>} description="อาจถูกลบไปแล้ว ลองกลับไปเลือกจากรายการอีกครั้ง" />}
    </Stack>;
  }

  const members = [...group.members].sort((a, b) => ROLE_ORDER.indexOf(a.role.code as GroupRoleCode) - ROLE_ORDER.indexOf(b.role.code as GroupRoleCode));

  return <Stack spacing={3}>
    <PageHeader testId="group-detail" title="รายละเอียดกลุ่ม" eyebrow="ข้อมูลวิชาการ" icon={GroupsIcon} gradientTo={ACCENT.violet} description="ข้อมูลกลุ่มและสมาชิก"
      actions={<HeaderActionGroup>
        {canManage && <HeaderAction intent="edit" icon={EditIcon} testId="group-detail-edit-button"
          onClick={() => router.push(`/academic-data/groups/edit/${encodeURIComponent(group.id)}?course=${encodeURIComponent(group.course.id)}`)}>แก้ไขกลุ่ม</HeaderAction>}
        <HeaderBackAction label="กลับหน้ารายการ" onClick={back} testId="group-detail-back-button" />
      </HeaderActionGroup>} />
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, lg: 4 }}><Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar sx={{ width: 88, height: 88, color: CATEGORY_COLORS.group, background: alpha(CATEGORY_COLORS.group, 0.12), border: `1px solid ${alpha(CATEGORY_COLORS.group, 0.24)}` }}>
            <GroupsIcon sx={{ fontSize: 40 }} />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ overflowWrap: 'anywhere' }} data-testid="group-detail-name">{group.name}</Typography>
            <Typography color="text.secondary" variant="body2" data-testid="group-detail-course">{group.course.code} {group.course.name}</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.75, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Chip size="sm" variant="plain" label={`${group.members.length} คน`} color={ACCENT.violet} testId="group-detail-member-count" />
              <Chip size="sm" variant="plain" testId="group-detail-status" label={group.is_active ? 'ใช้งาน' : 'ปิดใช้งาน'} color={group.is_active ? ACCENT.green : ACCENT.gray} />
            </Stack>
          </Box>
        </Stack>
        <Divider sx={{ my: 2.5 }} />
        <Stack spacing={2}>{([
          ['รายวิชา', `${group.course.code} ${group.course.name}`],
          ['คำอธิบาย', group.description],
          ['เพิ่มโดย', group.created_by],
          ['เพิ่มเมื่อ', formatDateTime(group.created_at)],
          ['แก้ไขล่าสุดโดย', group.updated_by],
          ['แก้ไขล่าสุดเมื่อ', formatDateTime(group.updated_at)],
        ] as const).map(([label, value]) => <Box key={label}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{value || '-'}</Typography></Box>)}</Stack>
      </Card></Grid>
      <Grid size={{ xs: 12, lg: 8 }}><Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
          <PeopleIcon sx={{ color: ACCENT.violet }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>สมาชิกในกลุ่ม</Typography>
          <Chip size="sm" label={`${members.length} คน`} color={ACCENT.violet} />
        </Stack>
        {members.length === 0 ? <EmptyState size="sm" icon={GroupsOutlinedIcon} title="ยังไม่มีสมาชิก" /> : <>
          <Box sx={{ mb: 2 }}><RoleSummary counts={roleCountsOf(members)} /></Box>
          <Stack divider={<Divider flexItem />}>
            {members.map((m) => {
              const color = groupRoleColor(m.role.code);
              return <Stack key={m.id} direction="row" spacing={1.5} sx={{ py: 1.25, alignItems: 'center' }} data-testid="group-detail-member">
                <UserAvatar name={memberName(m)} src={m.user.profile_url} color={color} size={36} />
                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap data-testid="group-detail-member-name">{memberName(m)}</Typography>
                  <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }} data-testid="group-detail-member-position">
                    {memberCode(m)}{m.position ? `, ${m.position}` : ''}
                  </Typography>
                </Box>
                <Chip size="sm" color={color} icon={groupRoleIcon(m.role.code)} label={roleLabel(m.role.code)} testId="group-detail-member-role" />
              </Stack>;
            })}
          </Stack>
        </>}
      </Card></Grid>
    </Grid>
  </Stack>;
}
