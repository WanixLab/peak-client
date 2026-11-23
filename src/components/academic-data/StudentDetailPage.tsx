'use client';

import PageSkeleton from '@/components/common/PageSkeleton';
import { toBeYear } from '@/components/validate/studentForm';
import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Avatar, Box, Card, Divider, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import BackIcon from '@mui/icons-material/ArrowBackRounded';
import EditIcon from '@mui/icons-material/EditOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlineRounded';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { usePagePermission } from '@/components/layout/PagePermission';
import type { DepartmentDto, GroupDto, GroupMemberRoleCode, StudentDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as groupService from '@/services/groupService';
import { getDepartment } from '@/services/organizationService';
import * as studentService from '@/services/studentService';
import { ACCENT } from '@/theme/accents';
import { userTypeColor } from '@/theme/userTypeColors';
import { softCard } from '@/theme/surfaces';
import { STUDENT_GROUP_ROLES } from './StudentMembersPicker';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';

const LIST_PATH = '/academic-data/students';

const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short', calendar: 'gregory' }) : undefined;

/** รายการ "หัวข้อ: ค่า" ในการ์ด — ค่าว่างแสดงเป็น — */
function InfoList({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <Grid container spacing={2} data-testid="student-detail-info">
      {items.map(([label, value]) => (
        <Grid key={label} size={{ xs: 12, sm: 6 }}>
          <Typography variant="caption" color="text.secondary">{label}</Typography>
          <Typography variant="body2" component="div" sx={{ overflowWrap: 'anywhere' }}>{value || '—'}</Typography>
        </Grid>
      ))}
    </Grid>
  );
}

const roleOf = (code: string) => STUDENT_GROUP_ROLES[code as GroupMemberRoleCode] ?? STUDENT_GROUP_ROLES.MEMBER;

/**
 * หน้ารายละเอียดนักศึกษา — โหลดนักศึกษา (GET /students/:id) แล้วโหลดสาขาเพื่อหาคณะ
 * และกลุ่มของรายวิชาที่นักศึกษาสังกัด (GET /groups/by-course) เพื่อแสดงรายชื่อสมาชิกในทีม
 */
export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { canManage } = usePagePermission();
  const [student, setStudent] = React.useState<StudentDto>();
  useBreadcrumbLabel(id, student?.name);
  const [department, setDepartment] = React.useState<DepartmentDto>();
  /** กลุ่ม (พร้อมสมาชิก) แยกตาม `${courseId}:${groupId}` */
  const [groupDetails, setGroupDetails] = React.useState<Map<string, GroupDto>>(new Map());
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let current = true;
    studentService.get(decodeURIComponent(id))
      .then(async (row) => {
        // สาขา (หาคณะ) และสมาชิกทีมเป็นข้อมูลเสริม — โหลดไม่ได้ก็ยังแสดงนักศึกษาได้
        const courseIds = [...new Set(row.groups.map((group) => group.course.id))];
        const [departmentRow, groupLists] = await Promise.all([
          getDepartment(row.department.id).catch(() => undefined),
          Promise.all(courseIds.map((courseId) => groupService.listByCourse(courseId).catch(() => []))),
        ]);
        if (!current) return;
        setStudent(row);
        setDepartment(departmentRow);
        setGroupDetails(new Map(groupLists.flat().map((group) => [`${group.course.id}:${group.id}`, group])));
      })
      .catch((err: unknown) => {
        if (current) setLoadError(err instanceof ApiError && err.status === 404 ? 'ไม่พบนักศึกษา' : err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ');
      })
      .finally(() => { if (current) setLoaded(true); });
    return () => { current = false; };
  }, [id]);

  const back = () => router.push(LIST_PATH);

  if (!loaded) return <PageSkeleton variant="detail" />;
  if (loadError || !student) {
    return <Stack spacing={2}><Alert severity="warning" data-testid="student-detail-not-found-message">{loadError ?? 'ไม่พบนักศึกษา'}</Alert><Button onClick={back} data-testid="student-detail-back-button">กลับหน้ารายการ</Button></Stack>;
  }

  const studentTypeColor = userTypeColor('STUDENT');
  const studentActive = student.status.code.toUpperCase() === 'ACTIVE';

  return <Stack spacing={2.5}>
    <PageHeader testId="student-detail" title="รายละเอียดนักศึกษา" eyebrow="ข้อมูลวิชาการ" icon={PersonIcon} description="ข้อมูลนักศึกษา"
      actions={<Stack direction="row" spacing={1}><Button variant="soft" color="#ffffff" startIcon={BackIcon} onClick={back} data-testid="student-detail-back-button">กลับหน้ารายการ</Button>{canManage && <Button color="#ffffff" startIcon={EditIcon} data-testid="student-detail-edit-button" onClick={() => router.push(`/academic-data/students/edit/${encodeURIComponent(student.id)}`)}>แก้ไขนักศึกษา</Button>}</Stack>} />
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, lg: 4 }}><Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar
            alt={student.name}
            sx={{
              width: 88,
              height: 88,
              flexShrink: 0,
              fontSize: 30,
              fontWeight: 700,
              color: studentTypeColor,
              background: alpha(studentTypeColor, 0.12),
              border: `1px solid ${alpha(studentTypeColor, 0.24)}`,
              boxShadow: `0 3px 10px ${alpha(studentTypeColor, 0.14)}`,
            }}
          >
            {student.name.slice(0, 1)}
          </Avatar>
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
        ] as const).map(([label, value]) => <Box key={label}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{value || '—'}</Typography></Box>)}</Stack>
      </Card></Grid>
      <Grid size={{ xs: 12, lg: 8 }}><Stack spacing={2.5}>
        <Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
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
        <Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
            <GroupsIcon sx={{ color: ACCENT.violet }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>กลุ่มเรียน / ทีม</Typography>
            <Chip size="sm" label={`${new Set(student.groups.map((group) => group.id)).size} กลุ่ม`} color={ACCENT.violet} testId="student-detail-group-count" />
          </Stack>
          {!student.groups.length ? <Alert severity="info" data-testid="student-detail-no-group-message">นักศึกษายังไม่ได้อยู่ในทีมใด</Alert> : <Stack spacing={2}>{student.groups.map((membership) => {
            const detail = groupDetails.get(`${membership.course.id}:${membership.id}`);
            const role = roleOf(membership.role.code);
            return <Box key={`${membership.course.id}:${membership.id}`} sx={{ border: 1, borderColor: 'divider', borderRadius: 1.25, p: 2 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
                <Box>
                  <Typography variant="subtitle2" data-testid="student-detail-group-name">{membership.name}</Typography>
                  <Typography variant="body2" color="text.secondary">{membership.course.code} {membership.course.name}</Typography>
                </Box>
                <Chip size="sm" color={role.color} label={role.label} />
              </Stack>
              {membership.position && <Typography variant="body2" sx={{ mt: 1 }}>ตำแหน่ง: {membership.position}</Typography>}
              <Divider sx={{ my: 1.5 }} />
              {detail ? <>
                <Typography variant="caption" color="text.secondary">สมาชิก {detail.members.length} คน</Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>{detail.members.map((member) => member.student?.name ?? member.user.name).join(', ')}</Typography>
              </> : <Typography variant="caption" color="text.secondary">โหลดรายชื่อสมาชิกไม่สำเร็จ</Typography>}
            </Box>;
          })}</Stack>}
        </Card>
      </Stack></Grid>
    </Grid>
  </Stack>;
}
