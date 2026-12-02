'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  ButtonBase,
  Card,
  CardContent,
  CircularProgress,
  Button as MuiButton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import LogoutIcon from '@mui/icons-material/Logout';
import RefreshIcon from '@mui/icons-material/Refresh';
import Button from '@/components/common/Button';
import ErrorScreen from '@/components/common/ErrorScreen';
import { appConfig } from '@/config';
import type { PendingConsentDto } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { logoutUser } from '@/redux/slices/authSlice';
import { ApiError } from '@/services/apiClient';
import * as consentService from '@/services/consentService';
import { ACCENT } from '@/theme/accents';
import { glassCard, hairlineSx, submitButtonSx } from '@/app/(auth)/authStyles';
import { RichTextField } from '@/components/form-management/renderer/RichTextWidget';
import AuthShell from './AuthShell';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import { ToastMessage } from '@/components/common/AppToast';

function messageOf(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'เกิดข้อผิดพลาด';
}

/** Small muted label beside a topic title. */
function TopicTag({ label, accent = false }: { label: string; accent?: boolean }) {
  return (
    <Box
      component="span"
      sx={{
        px: 1,
        py: 0.25,
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 500,
        whiteSpace: 'nowrap',
        color: accent ? 'var(--auth-card-accent)' : 'var(--auth-card-muted)',
        border: '1px solid',
        borderColor: accent ? 'var(--auth-card-border-strong)' : 'var(--auth-card-border)',
      }}
    >
      {label}
    </Box>
  );
}

/** One selectable answer — a soft pill that fills with the accent when chosen. */
function Choice({
  selected,
  label,
  onClick,
  testId,
}: {
  selected: boolean;
  label: string;
  onClick: () => void;
  testId: string;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      role="radio"
      aria-checked={selected}
      data-testid={testId}
      sx={{
        flex: 1,
        justifyContent: 'flex-start',
        gap: 1.25,
        px: 1.75,
        py: 1.25,
        borderRadius: 2.5,
        textAlign: 'left',
        border: '1px solid',
        borderColor: selected ? 'var(--auth-card-accent)' : 'var(--auth-card-border)',
        backgroundColor: selected ? 'var(--auth-card-ring)' : 'var(--auth-card-field)',
        color: 'var(--auth-card-text)',
        transition: 'background-color 180ms ease, border-color 180ms ease',
        '&:hover': { borderColor: 'var(--auth-card-border-strong)', backgroundColor: 'var(--auth-card-field-hover)' },
        '&.Mui-focusVisible': { boxShadow: '0 0 0 4px var(--auth-card-ring)' },
      }}
    >
      <Box
        sx={{
          width: 20,
          height: 20,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          borderRadius: '50%',
          border: '1.5px solid',
          borderColor: selected ? 'var(--auth-card-accent)' : 'var(--auth-card-border-strong)',
          backgroundColor: selected ? 'var(--auth-card-accent)' : 'transparent',
          color: '#fff',
          transition: 'all 180ms ease',
        }}
      >
        {selected && <CheckRoundedIcon sx={{ fontSize: 14 }} />}
      </Box>
      <Typography variant="body2" sx={{ fontWeight: selected ? 600 : 400 }}>
        {label}
      </Typography>
    </ButtonBase>
  );
}

/**
 * Blocks the app until the signed-in user has answered every published consent
 * topic in its current version (PDPA). Topics needed to use the system must be
 * accepted; the others may be declined. Topics are managed at /settings/consent.
 */
export default function ConsentGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const userName = useAppSelector((state) => state.auth.user?.name);
  const [state, setState] = React.useState<{
    userId: string;
    pending: PendingConsentDto[] | null;
    error: string;
  } | null>(null);
  const [retry, setRetry] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, boolean | undefined>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState('');
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    if (!userId) return;
    let current = true;
    consentService
      .pending()
      .then((pending) => {
        if (!current) return;
        setState({ userId, pending, error: '' });
        // คำตอบเดิมของหัวข้อที่เลือกได้ ใช้เป็นค่าเริ่มต้น (หัวข้อที่จำเป็นต้องกดยอมรับเองทุกครั้ง)
        setAnswers(
          Object.fromEntries(
            pending.map((topic) => [
              topic.id,
              topic.is_required ? undefined : topic.previous_accepted ?? undefined,
            ]),
          ),
        );
      })
      .catch((error: unknown) => {
        if (current) setState({ userId, pending: null, error: messageOf(error) });
      });
    return () => {
      current = false;
    };
  }, [retry, userId]);

  const logout = async () => {
    setLoggingOut(true);
    await dispatch(logoutUser());
    router.replace(appConfig.routes.login);
  };

  const current = state?.userId === userId ? state : null;

  if (!current) {
    return (
      <Box sx={{ display: 'grid', minHeight: '100vh', placeItems: 'center' }}>
        <CircularProgress aria-label="กำลังตรวจสอบความยินยอม" />
      </Box>
    );
  }

  if (current.error) {
    return (
      <ErrorScreen
        code="500"
        title="ตรวจสอบความยินยอมไม่สำเร็จ"
        description="ระบบยังไม่สามารถตรวจสอบการให้ความยินยอมของบัญชีนี้ได้ กรุณาลองใหม่อีกครั้ง"
        detail={current.error}
        actions={
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <Button variant="solid" size="lg" startIcon={RefreshIcon} onClick={() => setRetry((v) => v + 1)}>
              ลองใหม่อีกครั้ง
            </Button>
            <Button variant="soft" size="lg" color={ACCENT.slate} startIcon={LogoutIcon} disabled={loggingOut} onClick={() => void logout()}>
              {loggingOut ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ'}
            </Button>
          </Stack>
        }
      />
    );
  }

  const pending = current.pending ?? [];
  if (pending.length === 0) return <>{children}</>;

  const isAnswered = (topic: PendingConsentDto) =>
    topic.is_required ? answers[topic.id] === true : answers[topic.id] !== undefined;
  const answeredCount = pending.filter(isAnswered).length;
  const complete = answeredCount === pending.length;
  const updated = pending.some((topic) => topic.previous_accepted !== null);

  const submit = async () => {
    if (!complete) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await pageLoading.run(() => consentService.submit(
        pending.map((topic) => ({
          topic_id: topic.id,
          version: topic.version,
          is_accepted: answers[topic.id] === true,
        })),
      ), PAGE_LOADING.submit);
      setState({ userId: current.userId, pending: [], error: '' });
    } catch (error) {
      setSubmitError(messageOf(error));
      // หัวข้อถูกแก้ระหว่างตอบ → โหลดเวอร์ชันล่าสุดมาให้ตอบใหม่
      if (error instanceof ApiError && error.status === 409) setRetry((v) => v + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <Card variant="elevation" sx={(theme) => ({ ...glassCard(theme), maxWidth: 600, my: { xs: 2, sm: 4 } })} data-testid="consent-gate">
        <CardContent sx={{ p: { xs: 3, sm: 4.5 } }}>
          <Stack spacing={1} sx={{ mb: 3.5, textAlign: 'center', alignItems: 'center' }}>
            <Box
              component="img"
              src="/PEAK-icon.png"
              alt={appConfig.shortName}
              sx={{ width: 60, height: 60, mb: 1, filter: 'drop-shadow(0 8px 22px rgba(109, 40, 217, 0.35))' }}
            />
            <Typography variant="h5" sx={{ fontWeight: 700, color: 'var(--auth-card-text)' }}>
              {updated ? 'มีการปรับปรุงข้อตกลง' : `ยินดีต้อนรับ${userName ? ` คุณ${userName}` : ''}`}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--auth-card-muted)', maxWidth: 440 }}>
              {updated
                ? 'เราได้ปรับปรุงรายละเอียดบางส่วน กรุณาอ่านและยืนยันอีกครั้งก่อนใช้งานต่อ'
                : `ก่อนเริ่มใช้งาน ${appConfig.shortName} กรุณาอ่านและให้ความยินยอมเกี่ยวกับการใช้ข้อมูลส่วนบุคคลของคุณ`}
            </Typography>
          </Stack>

          <Stack spacing={3}>
            {pending.map((topic, index) => (
              <Stack key={topic.id} spacing={1.5} data-testid="consent-gate-topic">
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                  <Box
                    sx={{
                      width: 26,
                      height: 26,
                      flexShrink: 0,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: '50%',
                      fontSize: 13,
                      fontWeight: 700,
                      color: isAnswered(topic) ? '#fff' : 'var(--auth-card-accent)',
                      backgroundColor: isAnswered(topic) ? 'var(--auth-card-accent)' : 'var(--auth-card-ring)',
                      transition: 'all 200ms ease',
                    }}
                  >
                    {isAnswered(topic) ? <CheckRoundedIcon sx={{ fontSize: 16 }} /> : index + 1}
                  </Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, flex: 1, color: 'var(--auth-card-text)' }} data-testid="consent-gate-topic-title">
                    {topic.title}
                  </Typography>
                  {topic.previous_accepted !== null && <TopicTag label="ปรับปรุงใหม่" accent />}
                  <TopicTag label={topic.is_required ? 'จำเป็น' : 'เลือกได้'} />
                </Stack>

                <Box
                  sx={(theme) => ({
                    maxHeight: 220,
                    overflowY: 'auto',
                    px: 2,
                    py: 1.75,
                    borderRadius: 2.5,
                    border: '1px solid var(--auth-card-border)',
                    backgroundColor: 'var(--auth-card-field)',
                    '&::-webkit-scrollbar': { width: 6 },
                    '&::-webkit-scrollbar-thumb': { borderRadius: 3, backgroundColor: alpha(theme.palette.text.primary, 0.18) },
                  })}
                >
                  <Box sx={{ color: 'var(--auth-card-muted)', '& .peak-rich-text': { fontSize: 14, lineHeight: 1.8 } }}>
                    <RichTextField value={topic.content} readOnly variant="plain" label={topic.title} />
                  </Box>
                </Box>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} role="radiogroup" aria-label={topic.title}>
                  {topic.is_required ? (
                    <Choice
                      selected={answers[topic.id] === true}
                      label="ฉันได้อ่านและยอมรับ"
                      testId={`consent-gate-accept-${topic.code}`}
                      onClick={() => setAnswers({ ...answers, [topic.id]: answers[topic.id] === true ? undefined : true })}
                    />
                  ) : (
                    <>
                      <Choice
                        selected={answers[topic.id] === true}
                        label="ยินยอม"
                        testId={`consent-gate-yes-${topic.code}`}
                        onClick={() => setAnswers({ ...answers, [topic.id]: true })}
                      />
                      <Choice
                        selected={answers[topic.id] === false}
                        label="ไม่ยินยอม"
                        testId={`consent-gate-no-${topic.code}`}
                        onClick={() => setAnswers({ ...answers, [topic.id]: false })}
                      />
                    </>
                  )}
                </Stack>
              </Stack>
            ))}

            {submitError && <ToastMessage message={submitError} position="top-center" />}

            <Stack spacing={1}>
              <MuiButton
                fullWidth
                size="large"
                disabled={!complete || submitting}
                data-testid="consent-gate-submit-button"
                onClick={() => void submit()}
                sx={submitButtonSx}
              >
                {submitting ? <CircularProgress size={22} color="inherit" /> : `ยืนยันและเริ่มใช้งาน`}
              </MuiButton>
              {pending.length > 1 && (
                <Typography variant="caption" sx={{ textAlign: 'center', color: 'var(--auth-card-muted)' }}>
                  ตอบแล้ว {answeredCount} จาก {pending.length} หัวข้อ
                </Typography>
              )}
            </Stack>
          </Stack>

          <Box sx={{ mt: 3, ...hairlineSx }} />
          <Typography variant="body2" sx={{ mt: 2, textAlign: 'center', color: 'var(--auth-card-muted)' }}>
            ยังไม่พร้อมตอนนี้?{' '}
            <ButtonBase
              disabled={loggingOut || submitting}
              onClick={() => void logout()}
              data-testid="consent-gate-logout-button"
              sx={{ font: 'inherit', fontWeight: 600, color: 'var(--auth-card-accent)', verticalAlign: 'baseline', '&:hover': { textDecoration: 'underline' } }}
            >
              {loggingOut ? 'กำลังออกจากระบบ…' : 'ออกจากระบบ'}
            </ButtonBase>
          </Typography>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
