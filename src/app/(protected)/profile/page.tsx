'use client';

import * as React from 'react';
import {
  Alert,
  Avatar,
  Box,
  Card,
  CardContent,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { useSession } from '@/hooks/useSession';
import { useAppDispatch } from '@/redux/hooks';
import { fetchSession } from '@/redux/slices/authSlice';
import { ApiError } from '@/services/apiClient';
import * as authService from '@/services/authService';
import { ACCENT } from '@/theme/accents';
import { userTypeColor } from '@/theme/userTypeColors';
import { softCard } from '@/theme/surfaces';

interface ProfileFormValue {
  name: string;
  email: string;
  profile_url: string;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function displayDateTime(value: string | null | undefined): string {
  if (!value) return 'ไม่มีข้อมูล';
  const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  return match ? `${match[1]} ${match[2]}` : value;
}

function messageOf(error: unknown): string {
  const message = error instanceof ApiError || error instanceof Error
    ? error.message
    : 'ดำเนินการไม่สำเร็จ';
  if (/Email already exists/i.test(message)) return 'อีเมลนี้ถูกใช้งานโดยบัญชีอื่นแล้ว';
  if (/Current password is incorrect/i.test(message)) return 'รหัสผ่านปัจจุบันไม่ถูกต้อง';
  if (/Validation failed/i.test(message)) return 'ข้อมูลไม่ถูกต้อง กรุณาตรวจสอบแล้วลองใหม่';
  return message;
}

function PasswordField({
  label,
  value,
  visible,
  onChange,
  onToggle,
  autoComplete,
  error,
  helperText,
  testId,
}: {
  label: string;
  value: string;
  visible: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
  autoComplete: string;
  error?: boolean;
  helperText?: string;
  testId?: string;
}) {
  return (
    <TextField
      label={label}
      value={value}
      type={visible ? 'text' : 'password'}
      onChange={(event) => onChange(event.target.value)}
      autoComplete={autoComplete}
      error={error}
      helperText={helperText}
      fullWidth
      slotProps={{
        htmlInput: { 'data-testid': testId ? `${testId}-input` : undefined },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                onClick={onToggle}
                data-testid={testId ? `${testId}-visibility-button` : undefined}
                aria-label={visible ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
              >
                {visible ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export default function ProfilePage() {
  const dispatch = useAppDispatch();
  const session = useSession();
  const user = session.user;
  const baseProfile: ProfileFormValue = {
    name: user?.name ?? '',
    email: user?.email ?? '',
    profile_url: user?.profile_url ?? '',
  };
  const [profileEdits, setProfileEdits] = React.useState<Partial<ProfileFormValue>>({});
  const profile = { ...baseProfile, ...profileEdits };
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [password, setPassword] = React.useState({ current: '', next: '', confirm: '' });
  const [passwordVisible, setPasswordVisible] = React.useState({ current: false, next: false, confirm: false });
  const [savingPassword, setSavingPassword] = React.useState(false);

  const profileDirty = profile.name !== baseProfile.name
    || profile.email !== baseProfile.email
    || profile.profile_url !== baseProfile.profile_url;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email.trim());
  const profileValid = Boolean(profile.name.trim() && emailValid);
  const passwordMatches = password.next === password.confirm;
  const passwordValid = Boolean(
    password.current
      && password.next.length >= 8
      && passwordMatches
      && password.next !== password.current,
  );
  const color = userTypeColor(user?.userType?.code ?? user?.role ?? 'USER');
  const hasProfile = Boolean(profile.profile_url.trim());

  const saveProfile = async () => {
    if (!profileValid || !profileDirty) return;
    setSavingProfile(true);
    try {
      await authService.updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        profile_url: profile.profile_url.trim(),
      });
      await dispatch(fetchSession()).unwrap();
      setProfileEdits({});
      await alert.success('บันทึกโปรไฟล์แล้ว', 'ข้อมูลของคุณได้รับการอัปเดตเรียบร้อย');
    } catch (error) {
      await alert.error('บันทึกโปรไฟล์ไม่สำเร็จ', messageOf(error));
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async () => {
    if (!passwordValid) return;
    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: password.current,
        newPassword: password.next,
      });
      await dispatch(fetchSession()).unwrap();
      setPassword({ current: '', next: '', confirm: '' });
      setPasswordVisible({ current: false, next: false, confirm: false });
      await alert.success('เปลี่ยนรหัสผ่านแล้ว', 'กรุณาใช้รหัสผ่านใหม่ในการเข้าสู่ระบบครั้งถัดไป');
    } catch (error) {
      await alert.error('เปลี่ยนรหัสผ่านไม่สำเร็จ', messageOf(error));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay
        open={!session.hydrated}
        title="กำลังโหลดโปรไฟล์"
        description="กรุณารอสักครู่ ระบบกำลังเตรียมข้อมูลบัญชีและข้อมูลส่วนตัวของคุณ"
      />

      <PageHeader
        testId="profile-header"
        title="โปรไฟล์ของฉัน"
        description="จัดการข้อมูลส่วนตัว ความปลอดภัย และตรวจสอบเซสชันที่กำลังใช้งาน"
      />

      {user?.must_change_password && (
        <Alert
          severity="warning"
          variant="outlined"
          sx={(theme) => ({
            borderRadius: 1,
            borderColor: alpha(ACCENT.amber, 0.38),
            bgcolor: alpha(ACCENT.amber, 0.1),
            color: 'text.primary',
            '& .MuiAlert-icon': {
              color: ACCENT.amber,
              opacity: 1,
            },
            '& .MuiAlert-message': {
              fontWeight: 600,
              lineHeight: 1.6,
            },
            ...theme.applyStyles('dark', {
              borderColor: alpha(ACCENT.amber, 0.5),
              bgcolor: alpha(ACCENT.amber, 0.17),
            }),
          })}
        >
          บัญชีนี้กำลังใช้รหัสผ่านชั่วคราว กรุณาเปลี่ยนรหัสผ่านก่อนเริ่มใช้งานระบบ
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.35fr) minmax(320px, 0.65fr)' },
          gap: 3,
          alignItems: 'start',
        }}
      >
        <Stack spacing={3}>
          <Card sx={softCard}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack spacing={3}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2.5} sx={{ alignItems: { sm: 'center' } }}>
                  <Avatar
                    src={profile.profile_url.trim() || undefined}
                    alt={profile.name || user?.name || 'User'}
                    sx={{
                      width: 88,
                      height: 88,
                      flexShrink: 0,
                      fontSize: 26,
                      fontWeight: 700,
                      letterSpacing: 0.6,
                      ...(hasProfile ? {
                        bgcolor: 'action.hover',
                        border: '3px solid',
                        borderColor: 'background.paper',
                        boxShadow: (theme) => `0 0 0 1px ${alpha(theme.palette.divider, 0.8)}`,
                      } : {
                        color,
                        background: alpha(color, 0.12),
                        border: `1px solid ${alpha(color, 0.24)}`,
                        boxShadow: `0 8px 24px ${alpha(color, 0.16)}`,
                      }),
                    }}
                  >
                    {initials(profile.name || user?.name || 'User')}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }} noWrap>
                      {profile.name || user?.name || 'ผู้ใช้งาน'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      @{user?.username}
                    </Typography>
                    <Box sx={{ mt: 1 }}>
                      <Chip
                        size="sm"
                        variant="plain"
                        color={color}
                        label={user?.userType?.name ?? user?.role ?? 'ผู้ใช้งาน'}
                      />
                    </Box>
                  </Box>
                </Stack>

                <Divider />

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                    gap: 2,
                  }}
                >
                  <TextField
                    label="ชื่อ-นามสกุล"
                    value={profile.name}
                    onChange={(event) => setProfileEdits((current) => ({ ...current, name: event.target.value }))}
                    error={!profile.name.trim()}
                    helperText={!profile.name.trim() ? 'กรุณากรอกชื่อ-นามสกุล' : 'ชื่อที่แสดงในระบบ'}
                    fullWidth
                    slotProps={{
                      htmlInput: { 'data-testid': 'profile-name-input' },
                      input: {
                        startAdornment: <InputAdornment position="start"><PersonOutlineIcon /></InputAdornment>,
                      },
                    }}
                  />
                  <TextField
                    label="ชื่อผู้ใช้"
                    value={user?.username ?? ''}
                    disabled
                    helperText="ชื่อผู้ใช้ไม่สามารถเปลี่ยนได้จากหน้าโปรไฟล์"
                    fullWidth
                    slotProps={{
                      htmlInput: { 'data-testid': 'profile-username-input' },
                      input: {
                        startAdornment: <InputAdornment position="start"><BadgeOutlinedIcon /></InputAdornment>,
                      },
                    }}
                  />
                  <TextField
                    label="อีเมล"
                    type="email"
                    value={profile.email}
                    onChange={(event) => setProfileEdits((current) => ({ ...current, email: event.target.value }))}
                    error={Boolean(profile.email) && !emailValid}
                    helperText={profile.email && !emailValid ? 'รูปแบบอีเมลไม่ถูกต้อง' : 'ใช้สำหรับติดต่อและแจ้งเตือน'}
                    fullWidth
                    slotProps={{
                      htmlInput: { 'data-testid': 'profile-email-input' },
                      input: {
                        startAdornment: <InputAdornment position="start"><EmailOutlinedIcon /></InputAdornment>,
                      },
                    }}
                  />
                  <TextField
                    label="URL รูปโปรไฟล์"
                    value={profile.profile_url}
                    onChange={(event) => setProfileEdits((current) => ({ ...current, profile_url: event.target.value }))}
                    helperText="วาง URL รูปภาพ หรือเว้นว่างเพื่อลบรูป"
                    fullWidth
                    slotProps={{ htmlInput: { 'data-testid': 'profile-avatar-url-input' } }}
                  />
                </Box>

                <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    color={ACCENT.slate}
                    disabled={!profileDirty || savingProfile}
                    onClick={() => setProfileEdits({})}
                    data-testid="profile-cancel-button"
                  >
                    ยกเลิกการแก้ไข
                  </Button>
                  <Button
                    color={ACCENT.green}
                    startIcon={SaveOutlinedIcon}
                    loading={savingProfile}
                    disabled={!profileDirty || !profileValid}
                    onClick={() => void saveProfile()}
                    data-testid="profile-save-button"
                  >
                    บันทึกโปรไฟล์
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          <Card id="security" sx={[softCard, { scrollMarginTop: 92 }]}>
            <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
              <Stack spacing={2.5}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>เปลี่ยนรหัสผ่าน</Typography>
                  <Typography variant="body2" color="text.secondary">
                    ยืนยันรหัสผ่านปัจจุบันก่อนตั้งรหัสผ่านใหม่อย่างน้อย 8 ตัวอักษร
                  </Typography>
                </Box>
                <PasswordField
                  label="รหัสผ่านปัจจุบัน"
                  value={password.current}
                  visible={passwordVisible.current}
                  onChange={(value) => setPassword((current) => ({ ...current, current: value }))}
                  onToggle={() => setPasswordVisible((current) => ({ ...current, current: !current.current }))}
                  autoComplete="current-password"
                  testId="profile-current-password"
                />
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                    gap: 2,
                  }}
                >
                  <PasswordField
                    label="รหัสผ่านใหม่"
                    value={password.next}
                    visible={passwordVisible.next}
                    onChange={(value) => setPassword((current) => ({ ...current, next: value }))}
                    onToggle={() => setPasswordVisible((current) => ({ ...current, next: !current.next }))}
                    testId="profile-new-password"
                    autoComplete="new-password"
                    error={Boolean(password.next) && (password.next.length < 8 || password.next === password.current)}
                    helperText={password.next && password.next.length < 8
                      ? 'ต้องมีอย่างน้อย 8 ตัวอักษร'
                      : password.next && password.next === password.current
                        ? 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม'
                        : undefined}
                  />
                  <PasswordField
                    label="ยืนยันรหัสผ่านใหม่"
                    value={password.confirm}
                    visible={passwordVisible.confirm}
                    onChange={(value) => setPassword((current) => ({ ...current, confirm: value }))}
                    onToggle={() => setPasswordVisible((current) => ({ ...current, confirm: !current.confirm }))}
                    testId="profile-confirm-password"
                    autoComplete="new-password"
                    error={Boolean(password.confirm) && !passwordMatches}
                    helperText={password.confirm && !passwordMatches ? 'รหัสผ่านใหม่ไม่ตรงกัน' : undefined}
                  />
                </Box>
                <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                  <Button
                    color={ACCENT.violet}
                    startIcon={LockResetOutlinedIcon}
                    loading={savingPassword}
                    disabled={!passwordValid}
                    onClick={() => void changePassword()}
                    data-testid="profile-change-password-button"
                  >
                    เปลี่ยนรหัสผ่าน
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Stack>

        <Card sx={softCard}>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2.25}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>ข้อมูลบัญชี</Typography>
                <Typography variant="body2" color="text.secondary">
                  ข้อมูลบัญชีและเซสชันที่กำลังใช้งาน
                </Typography>
              </Box>
              <Divider />
              {[
                ['รหัสผู้ใช้', user?.id ?? 'ไม่มีข้อมูล'],
                ['ชื่อผู้ใช้', user?.username ?? 'ไม่มีข้อมูล'],
                ['ประเภทผู้ใช้งาน', user?.userType?.name ?? user?.role ?? 'ไม่มีข้อมูล'],
                ['เข้าสู่ระบบล่าสุด', displayDateTime(user?.lastLoginAt)],
                ['เริ่มเซสชัน', displayDateTime(session.session?.issuedAt)],
                ['เซสชันหมดอายุ', displayDateTime(session.session?.expiresAt)],
                ['IP Address', session.session?.ipAddress ?? 'ไม่มีข้อมูล'],
              ].map(([label, value]) => (
                <Box key={label}>
                  <Typography variant="caption" color="text.secondary">{label}</Typography>
                  <Typography variant="body2" sx={{ mt: 0.25, fontWeight: 600, overflowWrap: 'anywhere' }}>
                    {value}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Stack>
  );
}
