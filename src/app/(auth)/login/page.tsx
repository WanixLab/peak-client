'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  // Divider, // ← เปิดใช้คู่กับบล็อก "OR + Continue with Google" ด้านล่าง
  FormControlLabel,
  IconButton,
  InputAdornment,
  Link as MuiLink,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearAuthError, fetchSession, loginUser } from '@/redux/slices/authSlice';
import { alert } from '@/components/alert/AlertProvider';
import { appConfig } from '@/config';
import { fieldSx, glassCard, hairlineSx, submitButtonSx } from '../authStyles';

const loginSchema = z.object({
  // The backend takes either a username or an email in `identifier`.
  identifier: z.string().min(1, 'กรุณากรอกชื่อผู้ใช้หรืออีเมล'),
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน'),
  remember: z.boolean(),
});

type LoginForm = z.infer<typeof loginSchema>;

interface LoginErrorContent {
  title: string;
  detail: string;
}

const INDEFINITE_SUSPENSION_THRESHOLD_SECONDS = 50 * 365 * 24 * 60 * 60;

function formatRemainingTime(totalSeconds: number): string {
  let remaining = Math.max(1, Math.floor(totalSeconds));
  const parts: string[] = [];
  const units = [
    { label: 'วัน', seconds: 24 * 60 * 60 },
    { label: 'ชั่วโมง', seconds: 60 * 60 },
    { label: 'นาที', seconds: 60 },
    { label: 'วินาที', seconds: 1 },
  ];

  for (const unit of units) {
    const value = Math.floor(remaining / unit.seconds);
    if (value > 0) {
      parts.push(`${value.toLocaleString('th-TH')} ${unit.label}`);
      remaining %= unit.seconds;
    }
    if (parts.length === 2) break;
  }

  return parts.join(' ') || '1 วินาที';
}

function formatUnlockDateTime(value: Date): string {
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(value);
}

function loginErrorContent(message: string): LoginErrorContent {
  const locked = message.match(/Account locked\.\s*Try again in\s*(\d+)\s*second/i);
  if (locked) {
    const remainingSeconds = Number(locked[1]);
    if (remainingSeconds >= INDEFINITE_SUSPENSION_THRESHOLD_SECONDS) {
      return {
        title: 'บัญชีถูกระงับ',
        detail: 'บัญชีนี้ถูกระงับโดยผู้ดูแลระบบ กรุณาติดต่อผู้ดูแลระบบเพื่อขอปลดระงับบัญชี',
      };
    }
    const unlockAt = new Date(Date.now() + remainingSeconds * 1000);
    return {
      title: 'บัญชีถูกระงับชั่วคราว',
      detail: `กรุณาลองใหม่ในอีก ${formatRemainingTime(remainingSeconds)} ระบบจะปลดระงับอัตโนมัติวันที่ ${formatUnlockDateTime(unlockAt)} น.`,
    };
  }

  if (/Account (?:is )?inactive|User is inactive/i.test(message)) {
    return {
      title: 'บัญชีถูกปิดการใช้งาน',
      detail: 'บัญชีนี้ไม่สามารถเข้าสู่ระบบได้ กรุณาติดต่อผู้ดูแลระบบเพื่อขอเปิดใช้งานอีกครั้ง',
    };
  }

  if (/Invalid credentials/i.test(message)) {
    return {
      title: 'เข้าสู่ระบบไม่สำเร็จ',
      detail: 'ชื่อผู้ใช้/อีเมล หรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบแล้วลองใหม่',
    };
  }

  return { title: 'เข้าสู่ระบบไม่สำเร็จ', detail: message };
}

/* ---------------------------------------------------------------------------
 * เก็บไว้: หน้าตาเดิม (demo login + ปุ่ม Google) — ปิดไว้เฉย ๆ ยังไม่ลบ
 *
 * ตอนนี้หน้า login ยิง API จริงที่ `POST /auth/login` แล้ว ส่วนด้านล่างนี้คือ
 * ของเดิมที่เป็น demo ล้วน ๆ (ไม่มี OAuth ฝั่ง server) เปิดกลับมาใช้ได้โดย:
 *   1) uncomment `GoogleIcon` + `createDemoSession` ในบล็อกนี้
 *   2) uncomment `handleGoogleLogin` ในคอมโพเนนต์
 *   3) uncomment บล็อก JSX "Demo hint + OR + Continue with Google"
 *   4) uncomment `Divider` ที่ import ด้านบน
 *   5) import `loginStart` / `loginSuccess` / `type User` จาก authSlice
 *      และ `saveSession` จาก '@/lib/authStorage'
 *      (`appConfig.auth.demo` ถูกเอาออกจาก app.config.json แล้ว
 *       ถ้าจะใช้ demo hint ต้องใส่คีย์นั้นกลับไปด้วย)

// The 4-colour Google "G" logo.
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden focusable="false">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6.1 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5 13.2 4.5 4.5 13.2 4.5 24S13.2 43.5 24 43.5c11 0 19.5-8 19.5-19.5 0-1.3-.1-2.3-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.5 29.3 4.5 24 4.5 16.3 4.5 9.7 8.9 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 43.5c5.2 0 9.9-2 13.4-5.2l-6.2-5.2c-2 1.5-4.6 2.4-7.2 2.4-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.6 39 16.2 43.5 24 43.5z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4.1 5.6l6.2 5.2c-.4.4 6.6-4.8 6.6-14.8 0-1.3-.1-2.3-.4-3.5z"
      />
    </svg>
  );
}

// Build a demo session. Replace with a real API response in production.
function createDemoSession(
  email: string,
  name = 'Administrator',
  role = 'admin',
  roles?: string[],
): { token: string; user: User } {
  return {
    token: `demo-token-${Date.now()}`,
    user: { id: '1', name, username: email, role, roles },
  };
}
--------------------------------------------------------------------------- */

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { hydrated, isAuthenticated, error, status } = useAppSelector((state) => state.auth);
  const [showPassword, setShowPassword] = React.useState(false);
  const [loginSubmissionActive, setLoginSubmissionActive] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', remember: false },
  });

  // If already logged in, skip the login screen.
  React.useEffect(() => {
    if (hydrated && isAuthenticated && !loginSubmissionActive) {
      router.replace(appConfig.routes.afterLogin);
    }
  }, [hydrated, isAuthenticated, loginSubmissionActive, router]);

  // Don't carry a previous failure into a fresh visit.
  React.useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const onSubmit = async (data: LoginForm) => {
    setLoginSubmissionActive(true);
    const result = await dispatch(
      loginUser({
        identifier: data.identifier.trim(),
        password: data.password,
        rememberMe: data.remember,
      }),
    );

    if (loginUser.fulfilled.match(result)) {
      // Pull the session straight after signing in — one `GET /auth/me` you can
      // open in DevTools → Network to see exactly what the session holds.
      const sessionResult = await dispatch(fetchSession());
      if (
        fetchSession.fulfilled.match(sessionResult)
        && sessionResult.payload.user.must_change_password
      ) {
        await alert.fire({
          icon: 'warning',
          title: 'กรุณาเปลี่ยนรหัสผ่าน',
          text: 'บัญชีนี้กำลังใช้รหัสผ่านชั่วคราว เพื่อความปลอดภัยกรุณาตั้งรหัสผ่านใหม่ก่อนเริ่มใช้งานระบบ',
          confirmText: 'ไปเปลี่ยนรหัสผ่าน',
          dismissible: false,
        });
        router.replace('/profile');
        return;
      }
      router.replace(appConfig.routes.afterLogin);
      return;
    }
    setLoginSubmissionActive(false);
  };

  /* เก็บไว้: flow เดิมแบบ demo (ไม่เรียก API) — ปิดไว้ ยังไม่ลบ

  // Persist (only when "remember me") + set the session and go home.
  const completeLogin = (session: { token: string; user: User }, remember: boolean) => {
    if (remember) saveSession(session);
    dispatch(loginSuccess(session));
    router.replace(appConfig.routes.afterLogin);
  };

  // Placeholder for real OAuth — signs in a demo user who holds several
  // permissions (teacher + mentor + student), so the home page shows its
  // multi-role view switcher.
  const handleGoogleLogin = () => {
    dispatch(loginStart());
    completeLogin(
      createDemoSession('demo.user@gmail.com', 'Google User', 'teacher', [
        'teacher',
        'mentor',
        'student',
      ]),
      true,
    );
  };
  */

  const loading = status === 'loading';
  const displayedError = error ? loginErrorContent(error) : null;

  return (
    <Card
      variant="elevation"
      sx={glassCard}
    >
      <CardContent sx={{ p: { xs: 3, sm: 4.5 } }}>
        <Stack spacing={1} sx={{ mb: 3.5, textAlign: 'center', alignItems: 'center' }}>
          <Box
            component="img"
            src="/PEAK-icon.png"
            alt={appConfig.shortName}
            sx={{
              width: 68,
              height: 68,
              mb: 1,
              // Soft halo around the mark itself, no container.
              filter: 'drop-shadow(0 8px 22px rgba(109, 40, 217, 0.35))',
            }}
          />
          <Typography variant="h5" data-testid="login-title" sx={{ fontWeight: 700, color: 'var(--auth-card-text)' }}>
            ยินดีต้อนรับกลับ
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
            เข้าสู่ระบบเพื่อใช้งาน {appConfig.shortName}
          </Typography>
        </Stack>

        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack spacing={2.25}>
            {displayedError && (
              <Alert
                severity="error"
                variant="outlined"
                data-testid="login-error"
                sx={(theme) => ({
                  borderRadius: 1.5,
                  color: 'var(--auth-card-danger)',
                  borderColor: 'color-mix(in srgb, var(--auth-card-danger) 45%, transparent)',
                  backgroundColor: 'rgba(220, 38, 38, 0.08)',
                  '& .MuiAlert-icon': { color: 'var(--auth-card-danger)' },
                  ...theme.applyStyles('dark', {
                    backgroundColor: 'rgba(127, 29, 29, 0.25)',
                  }),
                })}
              >
                <AlertTitle sx={{ mb: 0.25, fontWeight: 700 }}>
                  {displayedError.title}
                </AlertTitle>
                {displayedError.detail}
              </Alert>
            )}

            <TextField
              label="ชื่อผู้ใช้ หรือ อีเมล"
              fullWidth
              autoFocus
              autoComplete="username"
              error={Boolean(errors.identifier)}
              helperText={errors.identifier?.message}
              sx={fieldSx}
              slotProps={{
                htmlInput: { 'data-testid': 'login-identifier-input' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ color: 'var(--auth-card-muted)' }}>
                      <User size={18} />
                    </InputAdornment>
                  ),
                },
              }}
              {...register('identifier')}
            />
            <TextField
              label="รหัสผ่าน"
              type={showPassword ? 'text' : 'password'}
              fullWidth
              autoComplete="current-password"
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              sx={fieldSx}
              slotProps={{
                htmlInput: { 'data-testid': 'login-password-input' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ color: 'var(--auth-card-muted)' }}>
                      <Lock size={18} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword((prev) => !prev)}
                        edge="end"
                        size="small"
                        aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        data-testid="login-toggle-password-button"
                        sx={{ color: 'var(--auth-card-muted)' }}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              {...register('password')}
            />

            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    size="small"
                    slotProps={{ input: { 'data-testid': 'login-remember-checkbox' } as React.InputHTMLAttributes<HTMLInputElement> }}
                    sx={{
                      color: 'var(--auth-card-muted)',
                      '&.Mui-checked': { color: 'var(--auth-card-accent)' },
                    }}
                    {...register('remember')}
                  />
                }
                label={
                  <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
                    จดจำการเข้าสู่ระบบ
                  </Typography>
                }
              />
              <MuiLink
                component={Link}
                href="/forgot-password"
                data-testid="login-forgot-password-link"
                variant="body2"
                underline="hover"
                sx={{ color: 'var(--auth-card-accent)', fontWeight: 500 }}
              >
                ลืมรหัสผ่าน?
              </MuiLink>
            </Stack>

            <Button
              type="submit"
              data-testid="login-submit-button"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading}
              startIcon={
                loading ? <CircularProgress size={18} thickness={5} color="inherit" /> : null
              }
              sx={submitButtonSx}
            >
              {loading ? 'กำลังเข้าสู่ระบบ…' : 'เข้าสู่ระบบ'}
            </Button>

            {/* เก็บไว้: demo hint + ตัวคั่น OR + ปุ่ม Continue with Google
                ปิดไว้เพราะ backend ยังไม่มี OAuth และไม่มีบัญชี demo แล้ว

            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
              Demo: {appConfig.auth.demo.username} / {appConfig.auth.demo.password}
            </Typography>

            <Divider sx={{ my: 2.5, color: 'text.secondary', fontSize: 13 }}>OR</Divider>

            <Button
              variant="outlined"
              size="large"
              fullWidth
              startIcon={<GoogleIcon />}
              onClick={handleGoogleLogin}
              disabled={status === 'loading'}
              sx={{ color: 'text.primary', borderColor: 'divider' }}
            >
              Continue with Google
            </Button>
            */}
          </Stack>
        </Box>

        {/* Hairline separator before the footer. */}
        <Box
          sx={{ mt: 3.5, ...hairlineSx }}
        />

        {/* <Typography variant="body2" sx={{ mt: 2.5, textAlign: 'center', color: 'var(--auth-card-muted)' }}>
          ยังไม่มีบัญชีผู้ใช้?{' '}
          <MuiLink
            component={Link}
            href="/register"
            underline="hover"
            sx={{ color: 'var(--auth-card-accent)', fontWeight: 600 }}
          >
            สมัครสมาชิก
          </MuiLink>
        </Typography> */}
        <Typography variant="body2" sx={{ mt: 1.25, textAlign: 'center', color: 'var(--auth-card-muted)' }}>
          เข้าสู่ระบบไม่ได้หรือต้องการความช่วยเหลือ?{' '}
          <MuiLink
            component={Link}
            href="/help"
            data-testid="login-support-link"
            underline="hover"
            sx={{ color: 'var(--auth-card-accent)', fontWeight: 600 }}
          >
            ติดต่อ Support
          </MuiLink>
        </Typography>
      </CardContent>
    </Card>
  );
}
