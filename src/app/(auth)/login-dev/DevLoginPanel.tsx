'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Box,
  Card,
  CardContent,
  CircularProgress,
  Link as MuiLink,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearAuthError, fetchSession, loginUser } from '@/redux/slices/authSlice';
import { appConfig } from '@/config';
import * as authService from '@/services/authService';
import type { DevUserDto } from '@/services/authService';
import UserAvatar from '@/components/common/UserAvatar';
import { fieldSx, glassCard } from '../authStyles';

/** Scenario hints for the seeded `test.*` accounts (`npm run db:seed:test-users`). */
interface DevAccountHint {
  username: string;
  name: string;
  type: string;
  scenario: string;
}

const TEST_ACCOUNT_HINTS: DevAccountHint[] = [
  { username: 'test.superadmin', name: 'ผู้ดูแลระบบสูงสุด', type: 'ADMIN', scenario: 'กลุ่ม Super Admin ทุกเมนู ทุกภาควิชา' },
  { username: 'test.admin', name: 'ผู้ดูแลระบบ', type: 'ADMIN', scenario: 'กลุ่ม Administrator ทุกภาควิชา' },
  { username: 'test.sysmanager', name: 'ผู้จัดการระบบ', type: 'SYSTEM_MANAGER', scenario: 'สิทธิ์ตามกลุ่มสิทธิ์' },
  { username: 'test.fullaccess.teacher', name: 'อาจารย์ในกลุ่ม Super Admin', type: 'TEACHER', scenario: 'สิทธิ์ตามกลุ่มสิทธิ์' },
  { username: 'test.academic', name: 'เจ้าหน้าที่ข้อมูลการศึกษา', type: 'STAFF', scenario: 'จัดการข้อมูลการศึกษา' },
  { username: 'test.instructor.main', name: 'อาจารย์ ภาควิชาหลัก', type: 'TEACHER', scenario: 'ขอบเขตภาควิชาหลัก' },
  { username: 'test.instructor.other', name: 'อาจารย์ ภาควิชาอื่น', type: 'TEACHER', scenario: 'ขอบเขตภาควิชาอื่น' },
  { username: 'test.instructor.noscope', name: 'อาจารย์ ไม่มีขอบเขต', type: 'TEACHER', scenario: 'ไม่มีขอบเขต' },
  { username: 'test.viewer.main', name: 'ผู้ดูอย่างเดียว ภาควิชาหลัก', type: 'STAFF', scenario: 'VIEW อย่างเดียว ไม่มีปุ่มจัดการ' },
  { username: 'test.evaluator', name: 'ผู้ประเมิน', type: 'TEACHER', scenario: 'กลุ่มผู้ประเมิน' },
  { username: 'test.advisor', name: 'อาจารย์ที่ปรึกษา', type: 'ADVISOR', scenario: 'กลุ่มผู้ประเมิน' },
  { username: 'test.student', name: 'นักศึกษา', type: 'STUDENT', scenario: 'คะแนนของฉันและยื่นคำร้อง' },
  { username: 'test.leader', name: 'หัวหน้ากลุ่ม', type: 'LEADER', scenario: 'กลุ่มผู้เรียน' },
  { username: 'test.member', name: 'สมาชิกกลุ่ม', type: 'MEMBER', scenario: 'กลุ่มผู้เรียน' },
  { username: 'test.general', name: 'ผู้ใช้ทั่วไป', type: 'STAFF', scenario: 'VIEW หลายเมนู ไม่มี scope' },
  { username: 'test.noperm', name: 'ไม่มีสิทธิ์', type: 'TEACHER', scenario: 'ไม่อยู่กลุ่มสิทธิ์ใด (403)' },
  { username: 'test.mustchange', name: 'ต้องเปลี่ยนรหัสผ่าน', type: 'TEACHER', scenario: 'ถูกบังคับเปลี่ยนรหัสผ่าน' },
];

const HINT_BY_USERNAME = new Map(TEST_ACCOUNT_HINTS.map((h) => [h.username, h]));

export default function DevLoginPanel() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { error } = useAppSelector((state) => state.auth);
  const [pending, setPending] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const [users, setUsers] = React.useState<DevUserDto[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  React.useEffect(() => {
    authService
      .devListUsers()
      .then((list) => {
        // Seeded test accounts first, then everyone else by username.
        const rank = (u: DevUserDto) => (HINT_BY_USERNAME.has(u.username) ? 0 : 1);
        setUsers([...list].sort((a, b) => rank(a) - rank(b) || a.username.localeCompare(b.username)));
      })
      .catch((err: unknown) =>
        setLoadError(err instanceof Error ? err.message : 'โหลดรายชื่อผู้ใช้ไม่สำเร็จ'),
      );
  }, []);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!users || !q) return users ?? [];
    return users.filter((u) => {
      const hint = HINT_BY_USERNAME.get(u.username);
      return [u.username, u.name, u.email, hint?.type, hint?.scenario].some((v) =>
        v?.toLowerCase().includes(q),
      );
    });
  }, [users, query]);

  const loginAs = async (user: DevUserDto) => {
    if (pending) return;
    setPending(user.id);
    const result = await dispatch(loginUser({ devUserId: user.id, rememberMe: true }));
    if (loginUser.fulfilled.match(result)) {
      const session = await dispatch(fetchSession());
      const mustChange =
        fetchSession.fulfilled.match(session) && session.payload.user.must_change_password;
      router.replace(mustChange ? '/profile' : appConfig.routes.afterLogin);
      return;
    }
    setPending(null);
  };

  return (
    <Card variant="elevation" sx={glassCard}>
      <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
        <Stack spacing={0.5} sx={{ mb: 2.5, textAlign: 'center' }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--auth-card-text)' }}>
            เข้าสู่ระบบสำหรับนักพัฒนา
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
            เลือกผู้ใช้คนใดก็ได้ในระบบเพื่อเข้าสู่ระบบทันทีโดยไม่ต้องใช้รหัสผ่าน (ใช้ได้เฉพาะโหมด dev)
          </Typography>
        </Stack>

        <Stack spacing={2}>
          {error && (
            <Alert severity="error" variant="outlined" sx={{ borderRadius: 1.5 }}>
              {error}
            </Alert>
          )}
          {loadError && (
            <Alert severity="error" variant="outlined" sx={{ borderRadius: 1.5 }}>
              {loadError} ตรวจสอบว่า peak-server รันในโหมด dev
            </Alert>
          )}

          <TextField
            size="small"
            placeholder="ค้นหาชื่อ username อีเมล หรือกรณีทดสอบ"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={fieldSx}
          />

          <List dense disablePadding sx={{ maxHeight: 440, overflowY: 'auto', mx: -1 }}>
            {users === null && !loadError && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={24} />
              </Box>
            )}
            {filtered.map((u) => {
              const hint = HINT_BY_USERNAME.get(u.username);
              const secondary = hint
                ? `${u.username} (${hint.type}) ${hint.scenario}`
                : `${u.username} ${u.email}`;
              return (
                <ListItemButton
                  key={u.id}
                  disabled={Boolean(pending)}
                  onClick={() => loginAs(u)}
                  sx={{ borderRadius: 1.5, gap: 1.5 }}
                >
                  <UserAvatar name={u.name} src={u.profile_url} size={34} />
                  <ListItemText
                    primary={u.name}
                    secondary={secondary}
                    slotProps={{
                      primary: { sx: { fontWeight: 600, color: 'var(--auth-card-text)' } },
                      secondary: { sx: { color: 'var(--auth-card-muted)' } },
                    }}
                  />
                  {pending === u.id && <CircularProgress size={18} />}
                </ListItemButton>
              );
            })}
            {users !== null && filtered.length === 0 && (
              <Typography
                variant="body2"
                sx={{ textAlign: 'center', py: 3, color: 'var(--auth-card-muted)' }}
              >
                ไม่พบผู้ใช้
              </Typography>
            )}
          </List>

          <Box sx={{ textAlign: 'center' }}>
            <MuiLink component={Link} href="/login" variant="body2">
              กลับไปหน้าเข้าสู่ระบบปกติ
            </MuiLink>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}
