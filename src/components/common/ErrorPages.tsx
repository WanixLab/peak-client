'use client';

import { useRouter } from 'next/navigation';
import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import Button from '@/components/common/Button';
import ErrorScreen from '@/components/common/ErrorScreen';
import { ACCENT } from '@/theme/accents';

/** 404 view, shared by `app/not-found.tsx` and the `/404` route. */
export function NotFoundView() {
  const router = useRouter();
  return (
    <ErrorScreen
      code="404"
      title="ไม่พบหน้าที่คุณต้องการ"
      description="หน้าที่คุณกำลังค้นหาอาจถูกย้าย ถูกลบ หรือที่อยู่ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง"
      actions={
        <>
          <Button variant="solid" size="lg" startIcon={HomeRoundedIcon} onClick={() => router.push('/home')} data-testid="error-screen-home-button">
            กลับหน้าหลัก
          </Button>
          <Button variant="soft" size="lg" color={ACCENT.slate} startIcon={ArrowBackRoundedIcon} onClick={() => router.back()} data-testid="error-screen-back-button">
            ย้อนกลับ
          </Button>
        </>
      }
    />
  );
}

/** 500 view, shared by `app/error.tsx` and the `/500` route. */
export function ServerErrorView({ onRetry, detail }: { onRetry?: () => void; detail?: string }) {
  const router = useRouter();
  return (
    <ErrorScreen
      code="500"
      title="ระบบเกิดข้อผิดพลาด"
      description="เกิดข้อผิดพลาดที่ไม่คาดคิดระหว่างประมวลผล กรุณาลองใหม่อีกครั้ง หรือกลับไปยังหน้าหลัก"
      detail={detail}
      actions={
        <>
          <Button variant="solid" size="lg" startIcon={RefreshRoundedIcon} onClick={() => (onRetry ? onRetry() : window.location.reload())} data-testid="error-screen-retry-button">
            ลองอีกครั้ง
          </Button>
          <Button variant="soft" size="lg" color={ACCENT.slate} startIcon={HomeRoundedIcon} onClick={() => router.push('/home')} data-testid="error-screen-home-button">
            กลับหน้าหลัก
          </Button>
        </>
      }
    />
  );
}
