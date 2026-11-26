'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Card, Divider, Stack, Typography } from '@mui/material';
import FindInPageOutlinedIcon from '@mui/icons-material/FindInPageOutlined';
import HourglassTopOutlinedIcon from '@mui/icons-material/HourglassTopOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';

export default function NotificationSettingsPage() {
  const router = useRouter();
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const previewTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => () => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
  }, []);

  const showLoadingPreview = () => {
    setPreviewLoading(true);
    previewTimer.current = setTimeout(() => {
      setPreviewLoading(false);
      previewTimer.current = null;
    }, 4_000);
  };

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay
        open={previewLoading}
        testId="notification-settings-loading-overlay"
        title="กำลังโหลดการตั้งค่าการแจ้งเตือน"
        description="ระบบกำลังเตรียมช่องทางและรูปแบบการแจ้งเตือนของคุณ"
      />
      <PageHeader
        testId="notification-settings-header"
        title="ตั้งค่าการแจ้งเตือน"
        description="จัดการช่องทางและรูปแบบการแจ้งเตือนของคุณ"
      />
      <Card variant="outlined" sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              ทดลอง Loading
            </Typography>
            <Typography color="text.secondary">
              แสดง loading backdrop แบบเดียวกับที่ใช้ระหว่างโหลดข้อมูลของระบบ
            </Typography>
            <Button
              variant="solid"
              startIcon={HourglassTopOutlinedIcon}
              data-testid="notification-settings-loading-button"
              onClick={showLoadingPreview}
            >
              ทดลองดู Loading (4 วินาที)
            </Button>
          </Stack>

          <Divider />

          <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
              ทดลองหน้า Error
            </Typography>
            <Typography color="text.secondary">
              เปิดดูหน้าสถานะ 404 และ 500 ที่ใช้งานจริงในระบบ
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button
                variant="soft"
                color={ACCENT.blue}
                startIcon={FindInPageOutlinedIcon}
                data-testid="notification-settings-not-found-button"
                onClick={() => router.push('/page-not-found-preview')}
              >
                ดูหน้า 404
              </Button>
              <Button
                variant="soft"
                color={ACCENT.red}
                startIcon={ReportProblemOutlinedIcon}
                data-testid="notification-settings-error-button"
                onClick={() => router.push('/error')}
              >
                ดูหน้า 500
              </Button>
            </Stack>
          </Stack>
        </Stack>
      </Card>
    </Stack>
  );
}
