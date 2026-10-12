'use client';

import { useParams, useRouter } from 'next/navigation';
import { Alert, Avatar, Box, Card, Divider, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import BackIcon from '@mui/icons-material/ArrowBackRounded';
import EditIcon from '@mui/icons-material/EditOutlined';
import PersonIcon from '@mui/icons-material/PersonOutlineRounded';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import PageHeader from '@/components/common/PageHeader';
import { usePagePermission } from '@/components/layout/PagePermission';
import { ACCENT } from '@/theme/accents';
import { userTypeColor } from '@/theme/userTypeColors';
import { softCard } from '@/theme/surfaces';
import { useAcademicData } from './AcademicDataProvider';
import { STUDENT_GROUP_ROLES } from './StudentMembersPicker';

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { canManage } = usePagePermission();
  const { students, accounts, groups, subjects, organization, permissionGroups } = useAcademicData();
  const student = students.find((item) => item.id === id);
  const back = () => router.push('/academic-data/students');
  if (!student) return <Stack spacing={2}><Alert severity="warning">ไม่พบนักศึกษา ข้อมูลทดลองอาจถูกรีเซ็ตเมื่อรีเฟรชหน้า</Alert><Button onClick={back}>กลับหน้ารายการ</Button></Stack>;
  const account = accounts.find((item) => item.id === student.userId);
  const faculty = organization.find((item) => item.children?.some((department) => department.id === student.departmentId));
  const department = faculty?.children?.find((item) => item.id === student.departmentId);
  const memberships = groups.filter((group) => group.memberIds.includes(id));
  const permissions = permissionGroups.filter((group) => account?.permissionGroupIds.includes(group.id));
  const safeProfileUrl = account?.profileUrl && /^https?:\/\//i.test(account.profileUrl) ? account.profileUrl : undefined;
  const studentTypeColor = userTypeColor('STUDENT');
  return <Stack spacing={2.5}>
    <PageHeader title="รายละเอียดนักศึกษา" eyebrow="ACADEMIC DATA" icon={PersonIcon} description="ข้อมูลนักศึกษา โปรไฟล์บัญชี กลุ่มสิทธิ์ และสมาชิกทีม"
      actions={<Stack direction="row" spacing={1}><Button variant="soft" color="#ffffff" startIcon={BackIcon} onClick={back}>กลับหน้ารายการ</Button>{canManage && <Button color="#ffffff" startIcon={EditIcon} onClick={() => router.push(`/academic-data/students/edit/${encodeURIComponent(id)}`)}>แก้ไขนักศึกษา</Button>}</Stack>} />
    <Alert severity="info">ข้อมูลโปรไฟล์และกลุ่มสิทธิ์ในหน้านี้เป็นข้อมูลทดลอง ไม่ใช่สิทธิ์เข้าสู่ระบบจริง</Alert>
    <Grid container spacing={2.5}>
      <Grid size={{ xs: 12, lg: 4 }}><Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
          <Avatar
            src={safeProfileUrl}
            alt={student.name}
            sx={{
              width: 88,
              height: 88,
              flexShrink: 0,
              fontSize: 30,
              fontWeight: 700,
              ...(safeProfileUrl ? {
                bgcolor: 'action.hover',
                border: '2px solid',
                borderColor: 'background.paper',
                boxShadow: (theme) => `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
              } : {
                color: studentTypeColor,
                background: `linear-gradient(145deg, ${alpha(studentTypeColor, 0.2)}, ${alpha(studentTypeColor, 0.08)})`,
                border: `1px solid ${alpha(studentTypeColor, 0.24)}`,
                boxShadow: `0 3px 10px ${alpha(studentTypeColor, 0.14)}`,
              }),
            }}
          >
            {student.name.slice(0, 1)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6">{student.name}</Typography>
            <Typography color="text.secondary" variant="body2">{account?.email ?? `รหัสนักศึกษา ${student.code}`}</Typography>
            <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 0.75, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Chip size="sm" variant="plain" label="นักศึกษา" color={studentTypeColor} />
              <Chip size="sm" variant="plain" label={`เข้าศึกษาปี ${student.enrollYear}`} color={ACCENT.violet} />
            </Stack>
          </Box>
        </Stack>
        <Divider sx={{ my: 2.5 }} />
        <Stack spacing={2}>{[['คณะ', faculty?.name], ['ภาควิชา / สาขา', department?.name], ['ชื่อผู้ใช้', account?.username], ['อีเมล', account?.email]].map(([label, value]) => <Box key={label}><Typography variant="caption" color="text.secondary">{label}</Typography><Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{value || '—'}</Typography></Box>)}</Stack>
      </Card></Grid>
      <Grid size={{ xs: 12, lg: 8 }}><Stack spacing={2.5}>
        <Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>บัญชีผู้ใช้และกลุ่มสิทธิ์</Typography>
          {account ? <Stack spacing={2}>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}><Chip color={account.status === 'ACTIVE' ? ACCENT.green : ACCENT.gray} label={account.status === 'ACTIVE' ? 'บัญชีพร้อมใช้งาน (จำลอง)' : 'บัญชีไม่ใช้งาน'} /><Chip color={ACCENT.blue} label={account.mustChangePassword ? 'ต้องเปลี่ยนรหัสผ่านครั้งแรก' : 'เชื่อมบัญชีเดิม'} /></Stack>
            <Typography variant="body2" color="text.secondary">ชื่อในบัญชี: {account.name}</Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>{permissions.length ? permissions.map((group) => <Chip key={group.id} variant="plain" color={ACCENT.violet} label={group.name} />) : <Typography variant="body2" color="text.secondary">ยังไม่มีกลุ่มสิทธิ์</Typography>}</Stack>
          </Stack> : <Alert severity="info">ยังไม่ได้เชื่อมบัญชีผู้ใช้ สามารถนำเข้าโดยใช้รหัสนักศึกษานี้ พร้อมระบุชื่อผู้ใช้ อีเมล และกลุ่มสิทธิ์</Alert>}
        </Card>
        <Card sx={(theme) => ({ ...softCard(theme), p: 3 })}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}><GroupsIcon sx={{ color: ACCENT.violet }} /><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>กลุ่มเรียน / ทีม</Typography><Chip size="sm" label={`${memberships.length} กลุ่ม`} color={ACCENT.violet} /></Stack>
          {!memberships.length ? <Alert severity="info">นักศึกษายังไม่ได้อยู่ในทีมใด</Alert> : <Stack spacing={2}>{memberships.map((group) => {
            const subject = subjects.find((item) => item.id === group.subjectId);
            const membership = group.memberDetails?.find((item) => item.studentId === id);
            const role = membership?.roleId ?? (group.memberIds[0] === id ? 'LEADER' : 'MEMBER');
            return <Box key={group.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 2 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
                <Box><Typography variant="subtitle2">{group.name}</Typography><Typography variant="body2" color="text.secondary">{subject ? `${subject.code} · ${subject.name}` : 'ไม่พบรายวิชา'}</Typography></Box>
                <Chip size="sm" color={STUDENT_GROUP_ROLES[role].color} label={STUDENT_GROUP_ROLES[role].label} />
              </Stack>
              {membership?.position && <Typography variant="body2" sx={{ mt: 1 }}>ตำแหน่ง: {membership.position}</Typography>}
              <Divider sx={{ my: 1.5 }} />
              <Typography variant="caption" color="text.secondary">สมาชิก {group.memberIds.length} คน</Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>{group.memberIds.map((memberId) => students.find((item) => item.id === memberId)?.name ?? 'ไม่พบข้อมูลนักศึกษา').join(', ')}</Typography>
            </Box>;
          })}</Stack>}
        </Card>
      </Stack></Grid>
    </Grid>
  </Stack>;
}
