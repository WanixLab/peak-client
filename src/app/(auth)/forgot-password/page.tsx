'use client';

import * as React from 'react';
import Link from 'next/link';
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
  InputAdornment,
  Link as MuiLink,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { ArrowLeft, MailCheck, User } from 'lucide-react';
import { forgotPassword } from '@/services/authService';
import { ApiError } from '@/services/apiClient';
import { fieldSx, glassCard, hairlineSx, submitButtonSx } from '../authStyles';

const schema = z.object({
  identifier: z.string().trim().min(1, 'กรุณากรอกชื่อผู้ใช้หรืออีเมล'),
});
type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { identifier: '' } });

  const onSubmit = async ({ identifier }: FormValues) => {
    setError(null);
    try {
      await forgotPassword(identifier.trim());
      setSent(true);
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 429
          ? 'ส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่'
          : 'ไม่สามารถส่งคำขอได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
      );
    }
  };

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
          <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--auth-card-text)' }} data-testid="forgot-password-title">
            ลืมรหัสผ่าน
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
            กรอกชื่อผู้ใช้หรืออีเมล ระบบจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ไปยังอีเมลของบัญชี
          </Typography>
        </Stack>

        {sent ? (
          <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }} data-testid="forgot-password-sent">
            <Box sx={{ color: 'var(--auth-card-accent)' }}>
              <MailCheck size={44} />
            </Box>
            <Typography variant="body1" sx={{ fontWeight: 600, color: 'var(--auth-card-text)' }}>
              ส่งคำขอเรียบร้อยแล้ว
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)' }}>
              หากข้อมูลตรงกับบัญชีในระบบ ท่านจะได้รับอีเมลพร้อมลิงก์ตั้งรหัสผ่านใหม่ ซึ่งใช้ได้ภายใน 30 นาที
              กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์จดหมายขยะ
            </Typography>
          </Stack>
        ) : (
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Stack spacing={2.25}>
              {error && (
                <Alert severity="error" variant="outlined" sx={{ borderRadius: 1.5 }} data-testid="forgot-password-error">
                  {error}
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
                  htmlInput: { 'data-testid': 'forgot-password-identifier-input' },
                  formHelperText: { 'data-testid': 'forgot-password-identifier-helper' } as React.HTMLAttributes<HTMLParagraphElement>,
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
              <Button
                type="submit"
                data-testid="forgot-password-submit-button"
                variant="contained"
                size="large"
                fullWidth
                disabled={isSubmitting}
                startIcon={isSubmitting ? <CircularProgress size={18} thickness={5} color="inherit" /> : null}
                sx={submitButtonSx}
              >
                {isSubmitting ? 'กำลังส่ง…' : 'ส่งลิงก์ตั้งรหัสผ่านใหม่'}
              </Button>
            </Stack>
          </Box>
        )}

        <Box sx={{ mt: 3.5, ...hairlineSx }} />
        <Typography variant="body2" sx={{ mt: 2, textAlign: 'center' }}>
          <MuiLink
            component={Link}
            href="/login"
            underline="hover"
            data-testid="forgot-password-login-link"
            sx={{ color: 'var(--auth-card-accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
          >
            <ArrowLeft size={16} /> กลับไปหน้าเข้าสู่ระบบ
          </MuiLink>
        </Typography>
      </CardContent>
    </Card>
  );
}
