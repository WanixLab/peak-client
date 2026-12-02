'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  InputAdornment,
  LinearProgress,
  Link as MuiLink,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useAppDispatch } from '@/redux/hooks';
import { loginSuccess, type User } from '@/redux/slices/authSlice';
import { saveSession } from '@/lib/authStorage';
import { appConfig } from '@/config';
import { fieldSx, glassCard, hairlineSx, submitButtonSx } from '../authStyles';

const registerSchema = z
  .object({
    name: z.string().min(1, 'กรุณากรอกชื่อ-นามสกุล'),
    email: z.string().min(1, 'กรุณากรอกอีเมล').email('รูปแบบอีเมลไม่ถูกต้อง'),
    password: z.string().min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
    confirmPassword: z.string().min(1, 'กรุณายืนยันรหัสผ่าน'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

/** Build a demo session for the newly registered user. Replace with a real API call. */
function createRegistrationSession(name: string, email: string): { token: string; user: User } {
  return {
    token: `demo-token-${Date.now()}`,
    user: { id: '1', name, username: email, role: 'user' },
  };
}

/**
 * Rough password strength on a 0–4 scale: one point each for a decent length,
 * mixed case, a digit and a symbol. Purely an on-screen hint — the only rule
 * the form actually enforces is the 6-character minimum in `registerSchema`.
 */
function scorePassword(value: string): { score: number; label: string; color: string } {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  const levels = [
    { label: 'อ่อนมาก', color: '#ef4444' },
    { label: 'อ่อน', color: '#f97316' },
    { label: 'พอใช้', color: '#eab308' },
    { label: 'ดี', color: '#22c55e' },
    { label: 'แข็งแรงมาก', color: '#16a34a' },
  ];

  return { score, ...levels[score] };
}

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  // `useWatch` rather than `watch()`: it subscribes to just this field and
  // stays memoizable, so the component isn't excluded from React Compiler.
  const password = useWatch({ control, name: 'password' });
  const strength = scorePassword(password);

  const onSubmit = (data: RegisterForm) => {
    // Demo registration — replace with a real API call.
    const session = createRegistrationSession(data.name, data.email);
    saveSession(session);
    dispatch(loginSuccess(session));
    router.replace(appConfig.routes.afterLogin);
  };

  return (
    <Card variant="elevation" sx={glassCard}>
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
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--auth-card-text)' }} data-testid="register-title">
            สร้างบัญชีผู้ใช้
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
            เริ่มต้นใช้งาน {appConfig.shortName}
          </Typography>
        </Stack>

        <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack spacing={2.25}>
            <TextField
              label="ชื่อ-นามสกุล"
              fullWidth
              autoFocus
              autoComplete="name"
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              sx={fieldSx}
              slotProps={{
                htmlInput: { 'data-testid': 'register-name-input' },
                formHelperText: { 'data-testid': 'register-name-helper' } as React.HTMLAttributes<HTMLParagraphElement>,
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ color: 'var(--auth-card-muted)' }}>
                      <UserRound size={18} />
                    </InputAdornment>
                  ),
                },
              }}
              {...register('name')}
            />
            <TextField
              label="อีเมล"
              type="email"
              fullWidth
              autoComplete="email"
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              sx={fieldSx}
              slotProps={{
                htmlInput: { 'data-testid': 'register-email-input' },
                formHelperText: { 'data-testid': 'register-email-helper' } as React.HTMLAttributes<HTMLParagraphElement>,
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ color: 'var(--auth-card-muted)' }}>
                      <Mail size={18} />
                    </InputAdornment>
                  ),
                },
              }}
              {...register('email')}
            />

            <Box>
              <TextField
                label="รหัสผ่าน"
                type={showPassword ? 'text' : 'password'}
                fullWidth
                autoComplete="new-password"
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                sx={fieldSx}
                slotProps={{
                  htmlInput: { 'data-testid': 'register-password-input' },
                  formHelperText: { 'data-testid': 'register-password-helper' } as React.HTMLAttributes<HTMLParagraphElement>,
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
                          data-testid="register-toggle-password-button"
                          edge="end"
                          size="small"
                          aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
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

              {/* Strength meter — appears only once there's something to score. */}
              {password.length > 0 && (
                <Stack
                  direction="row"
                  spacing={1.5}
                  sx={{ alignItems: 'center', mt: 1.25, px: 0.5 }}
                >
                  <LinearProgress
                    variant="determinate"
                    value={((strength.score + 1) / 5) * 100}
                    aria-label="ความแข็งแรงของรหัสผ่าน"
                    data-testid="register-password-strength"
                    sx={{
                      flex: 1,
                      height: 5,
                      borderRadius: 999,
                      backgroundColor: 'var(--auth-card-field-hover)',
                      '& .MuiLinearProgress-bar': {
                        borderRadius: 999,
                        backgroundColor: strength.color,
                        transition: 'transform 300ms ease, background-color 300ms ease',
                      },
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{ color: strength.color, fontWeight: 600, minWidth: 62 }}
                    data-testid="register-password-strength-label"
                  >
                    {strength.label}
                  </Typography>
                </Stack>
              )}
            </Box>

            <TextField
              label="ยืนยันรหัสผ่าน"
              type={showConfirm ? 'text' : 'password'}
              fullWidth
              autoComplete="new-password"
              error={Boolean(errors.confirmPassword)}
              helperText={errors.confirmPassword?.message}
              sx={fieldSx}
              slotProps={{
                htmlInput: { 'data-testid': 'register-confirm-password-input' },
                formHelperText: { 'data-testid': 'register-confirm-password-helper' } as React.HTMLAttributes<HTMLParagraphElement>,
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ color: 'var(--auth-card-muted)' }}>
                      <ShieldCheck size={18} />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowConfirm((prev) => !prev)}
                        data-testid="register-toggle-confirm-password-button"
                        edge="end"
                        size="small"
                        aria-label={showConfirm ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        sx={{ color: 'var(--auth-card-muted)' }}
                      >
                        {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
              {...register('confirmPassword')}
            />

            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={isSubmitting}
              startIcon={
                isSubmitting ? <CircularProgress size={18} thickness={5} color="inherit" /> : null
              }
              sx={submitButtonSx}
              data-testid="register-submit-button"
            >
              {isSubmitting ? 'กำลังสร้างบัญชี…' : 'สร้างบัญชี'}
            </Button>
          </Stack>
        </Box>

        {/* Hairline separator before the footer. */}
        <Box sx={{ mt: 3.5, ...hairlineSx }} />

        <Typography
          variant="body2"
          sx={{ mt: 2.5, textAlign: 'center', color: 'var(--auth-card-muted)' }}
        >
          มีบัญชีผู้ใช้อยู่แล้ว?{' '}
          <MuiLink
            component={Link}
            href="/login"
            underline="hover"
            data-testid="register-login-link"
            sx={{ color: 'var(--auth-card-accent)', fontWeight: 600 }}
          >
            เข้าสู่ระบบ
          </MuiLink>
        </Typography>
      </CardContent>
    </Card>
  );
}
