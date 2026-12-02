'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  InputAdornment,
  Link as MuiLink,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react';
import { resetPassword } from '@/services/authService';
import { ApiError } from '@/services/apiClient';
import { alert } from '@/components/alert/AlertProvider';
import { fieldSx, glassCard, hairlineSx, submitButtonSx } from '../authStyles';

const schema = z
  .object({
    newPassword: z.string().min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'),
    confirmPassword: z.string().min(1, 'กรุณายืนยันรหัสผ่าน'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'รหัสผ่านไม่ตรงกัน',
  });
type FormValues = z.infer<typeof schema>;

function ResetPasswordForm() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const validToken = /^[a-f0-9]{64}$/i.test(token);
  const [show, setShow] = React.useState(false);
  const [error, setError] = React.useState<string | null>(
    validToken ? null : 'ลิงก์ไม่ถูกต้อง กรุณาขอลิงก์ตั้งรหัสผ่านใหม่อีกครั้ง',
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async ({ newPassword }: FormValues) => {
    setError(null);
    try {
      await resetPassword(token, newPassword);
      await alert.fire({
        icon: 'success',
        title: 'ตั้งรหัสผ่านใหม่เรียบร้อย',
        text: 'กรุณาเข้าสู่ระบบด้วยรหัสผ่านใหม่',
        confirmText: 'ไปหน้าเข้าสู่ระบบ',
        dismissible: false,
      });
      router.replace('/login');
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 400
          ? 'ลิงก์หมดอายุหรือถูกใช้งานแล้ว กรุณาขอลิงก์ตั้งรหัสผ่านใหม่อีกครั้ง'
          : 'ไม่สามารถตั้งรหัสผ่านได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      );
    }
  };

  const passwordField = (name: keyof FormValues, label: string, testId: string, autoFocus = false) => (
    <TextField
      label={label}
      type={show ? 'text' : 'password'}
      fullWidth
      autoFocus={autoFocus}
      autoComplete="new-password"
      disabled={!validToken}
      error={Boolean(errors[name])}
      helperText={errors[name]?.message}
      sx={fieldSx}
      slotProps={{
        htmlInput: { 'data-testid': testId },
        formHelperText: { 'data-testid': testId.replace(/-input$/, '-helper') } as React.HTMLAttributes<HTMLParagraphElement>,
        input: {
          startAdornment: (
            <InputAdornment position="start" sx={{ color: 'var(--auth-card-muted)' }}>
              <Lock size={18} />
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                onClick={() => setShow((v) => !v)}
                edge="end"
                size="small"
                aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                sx={{ color: 'var(--auth-card-muted)' }}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
      {...register(name)}
    />
  );

  return (
    <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack spacing={2.25}>
        {error && (
          <Alert severity="error" variant="outlined" sx={{ borderRadius: 1.5 }} data-testid="reset-password-error">
            {error}{' '}
            {!validToken || error.startsWith('ลิงก์') ? (
              <MuiLink component={Link} href="/forgot-password" sx={{ fontWeight: 600 }}>
                ขอลิงก์ใหม่
              </MuiLink>
            ) : null}
          </Alert>
        )}
        {passwordField('newPassword', 'รหัสผ่านใหม่', 'reset-password-new-input', true)}
        {passwordField('confirmPassword', 'ยืนยันรหัสผ่านใหม่', 'reset-password-confirm-input')}
        <Button
          type="submit"
          data-testid="reset-password-submit-button"
          variant="contained"
          size="large"
          fullWidth
          disabled={isSubmitting || !validToken}
          startIcon={isSubmitting ? <CircularProgress size={18} thickness={5} color="inherit" /> : null}
          sx={submitButtonSx}
        >
          {isSubmitting ? 'กำลังบันทึก…' : 'ตั้งรหัสผ่านใหม่'}
        </Button>
      </Stack>
    </Box>
  );
}

export default function ResetPasswordPage() {
  return (
    <Card variant="elevation" sx={glassCard}>
      <CardContent sx={{ p: { xs: 3, sm: 4.5 } }}>
        <Stack spacing={1} sx={{ mb: 3.5, textAlign: 'center', alignItems: 'center' }}>
          <Box
            component="img"
            src="/PEAK-icon.png"
            alt="PEAK"
            sx={{ width: 60, height: 60, mb: 1, filter: 'drop-shadow(0 8px 22px rgba(109, 40, 217, 0.35))' }}
          />
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--auth-card-text)' }} data-testid="reset-password-title">
            ตั้งรหัสผ่านใหม่
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
            กำหนดรหัสผ่านใหม่อย่างน้อย 8 ตัวอักษร
          </Typography>
        </Stack>

        <React.Suspense fallback={null}>
          <ResetPasswordForm />
        </React.Suspense>

        <Box sx={{ mt: 3.5, ...hairlineSx }} />
        <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
          <MuiLink
            component={Link}
            href="/login"
            underline="hover"
            data-testid="reset-password-login-link"
            sx={{ color: 'var(--auth-card-accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
          >
            <ArrowLeft size={16} /> กลับไปหน้าเข้าสู่ระบบ
          </MuiLink>
        </Typography>
      </CardContent>
    </Card>
  );
}
