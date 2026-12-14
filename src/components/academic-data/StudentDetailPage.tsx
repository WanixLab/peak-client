'use client';

import PageSkeleton from '@/components/common/PageSkeleton';
import { toBeYear } from '@/components/validate/studentForm';
import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Avatar, Box, ButtonBase, Card, Divider, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { HeaderAction, HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import EditIcon from '@mui/icons-material/EditOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlineRounded';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRightRounded';
import EmptyState from '@/components/common/EmptyState';
import LoadErrorState from '@/components/common/LoadErrorState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { usePagePermission } from '@/components/layout/PagePermission';
import type { DepartmentDto, GroupMemberRoleCode, StudentDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as groupService from '@/services/groupService';
import { getDepartment } from '@/services/organizationService';
import * as studentService from '@/services/studentService';
import { ACCENT } from '@/theme/accents';
import { userTypeColor } from '@/theme/userTypeColors';
import { softCard } from '@/theme/surfaces';
import { STUDENT_GROUP_ROLES } from './StudentMembersPicker';
import { MemberAvatars } from './GroupCard';
import { CATEGORY_COLORS, groupRoleIcon } from '@/config';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import UserAvatar from '@/components/common/UserAvatar';
import { uiPx } from '@/lib/fontScale';

const LIST_PATH = '/academic-data/students';
const GROUP_VIEW_PATH = '/academic-data/groups/view';

const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : undefined; // th-TH แสดงเป็น พ.ศ.

/** รายการ "หัวข้อ: ค่า" ในการ์ด — ค่าว่างแสดงเป็น — */
function InfoList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <Grid container spacing={2} data-testid="student-detail-info">
      {items.map(([label, value]) => (
        <Grid key={label} size={{ xs: 12, sm: 6 }}>
          <Typography variant="caption" color="text.secondary">{label}</Typography>
          <Typography variant="body2" component="div" sx={{ overflowWrap: 'anywhere' }}>{value || '-'}</Typography>
        </Grid>
      ))}
    </Grid>
  );
}

const roleOf = (code: string) => STUDENT_GROUP_ROLES[code as GroupMemberRoleCode] ?? STUDENT_GROUP_ROLES.MEMBER;

/**
 * หน้ารายละเอียดนักศึกษา — โหลดนักศึกษา (GET /students/:id) แล้วโหลดสาขาเพื่อหาคณะ
 * และกลุ่มของรายวิชาที่นักศึกษาสังกัด (GET /groups/member-previews) เพื่อแสดง avatar สมาชิกในทีม
 */
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { canManage } = usePagePermission();
  const [student, setStudent] = React.useState<StudentDto>();
  useBreadcrumbLabel(id, student?.name);
  const [department, setDepartment] = React.useState<DepartmentDto>();
  /** avatar สมาชิกแบบย่อ แยกตาม `${courseId}:${groupId}` */
  const [groupDetails, setGroupDetails] = React.useState<Map<string, groupService.GroupMemberPreviewDto>>(new Map());
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let current = true;
    studentService.get(decodeURIComponent(id))
      .then(async (row) => {
        // สาขา (หาคณะ) และสมาชิกทีมเป็นข้อมูลเสริม — โหลดไม่ได้ก็ยังแสดงนักศึกษาได้
        const [departmentRow, previews] = await Promise.all([
          getDepartment(row.department.id).catch(() => undefined),
          groupService.memberPreviews(row.groups.map((group) => ({ groupId: group.id, courseId: group.course.id }))).catch(() => []),
        ]);
        if (!current) return;
        setStudent(row);
        setDepartment(departmentRow);
        setGroupDetails(new Map(previews.map((preview) => [`${preview.course_id}:${preview.group_id}`, preview])));
      })
      .catch((err: unknown) => {
        if (current) setLoadError(err instanceof ApiError && err.status === 404 ? 'ไม่พบนักศึกษา' : err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ');
      })
      .finally(() => { if (current) setLoaded(true); });
    return () => { current = false; };
  }, [id]);

  const back = () => router.push(LIST_PATH);

  if (!loaded) return <PageSkeleton variant="detail" aside="left" />;
  if (loadError || !student) {
    return <Stack spacing={3}>
      <PageHeader testId="student-detail" title="รายละเอียดนักศึกษา" eyebrow="ข้อมูลวิชาการ" icon={PersonIcon} description="ข้อมูลนักศึกษา"
        actions={<HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" onClick={back} testId="student-detail-back-button" /></HeaderActionGroup>} />
      {loadError && loadError !== 'ไม่พบนักศึกษา'
        ? <LoadErrorState panel message={loadError} title="โหลดข้อมูลนักศึกษาไม่สำเร็จ" onRetry={() => window.location.reload()} testId="student-detail-load-error" />
        : <EmptyState panel icon={SearchOffRoundedIcon} title={<span data-testid="student-detail-not-found-message">ไม่พบนักศึกษา</span>} description="อาจถูกลบไปแล้ว ลองกลับไปเลือกจากรายการอีกครั้ง" />}
    </Stack>;
  }

  const studentTypeColor = userTypeColor('STUDENT');
  const studentActive = student.status.code.toUpperCase() === 'ACTIVE';

  return <Stack spacing={3}>
    <PageHeader testId="student-detail" title="รายละเอียดนักศึกษา" eyebrow="ข้อมูลวิชาการ" icon={PersonIcon} description="ข้อมูลนักศึกษา"
      actions={<HeaderActionGroup>
        {canManage && <HeaderAction intent="edit" icon={EditIcon} testId="student-detail-edit-button" onClick={() => router.push(`/academic-data/students/edit/${encodeURIComponent(student.id)}`)}>แก้ไขนักศึกษา</HeaderAction>}
        <HeaderBackAction label="กลับหน้ารายการ" onClick={back} testId="student-detail-back-button" />
      </HeaderActionGroup>} />
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, lg: 4 }} sx={{ display: 'flex' }}><Card sx={(theme) => ({ ...softCard(theme), p: 3, flex: 1 })}>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <UserAvatar name={student.name} color={studentTypeColor} size={88} />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" data-testid="student-detail-name">{student.name}</Typography>
            <Typography color="text.secondary" variant="body2" data-testid="student-detail-code">รหัสนักศึกษา {student.student_code}</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.75, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Chip size="sm" variant="plain" label="นักศึกษา" color={studentTypeColor} />
              <Chip size="sm" variant="plain" label={`เข้าศึกษาปี ${toBeYear(student.admission_year)}`} color={ACCENT.violet} testId="student-detail-admission-year" />
              <Chip size="sm" variant="plain" testId="student-detail-status" label={student.status.name} color={studentActive ? ACCENT.green : ACCENT.gray} />
            </Stack>
          </Box>
        </Stack>
        <Divider sx={{ my: 2.5 }} />
        <Stack spacing={2}>{([
          ['รหัสนักศึกษา', student.student_code],
          ['คณะ', department?.faculty.name],
          ['ภาควิชา / สาขา', `${student.department.name} (${student.department.code})`],
        ] as const).map(([label, value]) => <Box key={label}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{value || '-'}</Typography></Box>)}</Stack>
      </Card></Grid>
      <Grid size={{ xs: 12, lg: 8 }} sx={{ display: 'flex' }}>
        <Card sx={(theme) => ({ ...softCard(theme), p: 3, flex: 1 })}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}><SchoolIcon sx={{ color: ACCENT.violet }} /><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>ข้อมูลนักศึกษา</Typography></Stack>
          <InfoList items={[
            ['รหัสนักศึกษา', student.student_code],
            ['ชื่อ-นามสกุล', student.name],
            ['คณะ', department?.faculty.name],
            ['ภาควิชา / สาขา', student.department.name],
            ['ปีที่เข้าศึกษา (พ.ศ.)', String(toBeYear(student.admission_year))],
            ['สถานะนักศึกษา', student.status.name],
            ['เพิ่มโดย', student.created_by],
            ['เพิ่มเมื่อ', formatDateTime(student.created_at)],
            ['แก้ไขล่าสุดโดย', student.updated_by],
            ['แก้ไขล่าสุดเมื่อ', formatDateTime(student.updated_at)],
          ]} />
        </Card>
      </Grid>
    </Grid>
    <Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
        <GroupsIcon sx={{ color: CATEGORY_COLORS.group }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>กลุ่มเรียน / ทีม</Typography>
        <Chip size="sm" label={`${new Set(student.groups.map((group) => group.id)).size} กลุ่ม`} color={CATEGORY_COLORS.group} testId="student-detail-group-count" />
      </Stack>
      {!student.groups.length ? <EmptyState size="sm" icon={GroupsIcon} title="นักศึกษายังไม่ได้อยู่ในทีมใด" testId="student-detail-no-group-message" /> : <Grid container spacing={1.5}>{student.groups.map((membership) => {
        const detail = groupDetails.get(`${membership.course.id}:${membership.id}`);
        const role = roleOf(membership.role.code);
        const href = `${GROUP_VIEW_PATH}/${encodeURIComponent(membership.id)}?course=${encodeURIComponent(membership.course.id)}`;
        return <Grid key={`${membership.course.id}:${membership.id}`} size={{ xs: 12, md: 6 }}>
          <ButtonBase
            data-testid="student-detail-group-card"
            onClick={() => router.push(href)}
            sx={(theme) => ({
              width: '100%', textAlign: 'left', justifyContent: 'flex-start', gap: 1.5, px: 2, py: 1.5, borderRadius: 2,
              bgcolor: alpha(theme.palette.text.primary, 0.03),
              transition: 'background-color .15s',
              '&:hover': { bgcolor: alpha(ACCENT.violet, 0.08) },
            })}
          >
            <Avatar sx={{ width: uiPx(40), height: uiPx(40), color: CATEGORY_COLORS.group, bgcolor: alpha(CATEGORY_COLORS.group, 0.14) }}><GroupsIcon fontSize="small" /></Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Typography variant="subtitle2" noWrap data-testid="student-detail-group-name">{membership.name}</Typography>
                <Chip size="sm" variant="plain" color={role.color} icon={groupRoleIcon(membership.role.code)} label={role.label} />
              </Stack>
              <Typography variant="body2" color="text.secondary" noWrap>{membership.course.code} {membership.course.name}</Typography>
              {membership.position && <Typography variant="caption" color="text.secondary" noWrap component="div">ตำแหน่ง {membership.position}</Typography>}
              {detail && detail.member_count > 0 && <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.75 }} data-testid="student-detail-group-members">
                <MemberAvatars members={detail.members} max={6} size={26} total={detail.member_count} />
                <Typography variant="caption" color="text.secondary">{detail.member_count} คน</Typography>
              </Stack>}
            </Box>
            <ChevronRightIcon sx={{ color: 'text.secondary' }} />
          </ButtonBase>
        </Grid>;
      })}</Grid>}
    </Card>
  </Stack>;
}
