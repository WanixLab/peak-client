'use client';

import Link from 'next/link';
import { Button } from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import ErrorScreen from '@/components/common/ErrorScreen';

/**
 * 404 page. Lives at the app root, so it renders outside the protected app
 * shell (no sidebar/header).
 */
export default function NotFound() {
  return (
    <ErrorScreen
      code="404"
      title="ไม่พบหน้าที่คุณต้องการ"
      description="หน้าที่คุณกำลังค้นหาอาจถูกย้าย ถูกลบ หรือที่อยู่ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง"
      actions={
        <Button component={Link} href="/home" variant="contained" startIcon={<HomeIcon />} data-testid="error-screen-home-button">
          กลับหน้าหลัก
        </Button>
      }
    />
  );
}
