import { Card, Stack, Typography } from '@mui/material';
import PageHeader from '@/components/common/PageHeader';

export default function NotificationSettingsPage() {
  return (
    <Stack spacing={3}>
      <PageHeader
        title="ตั้งค่าการแจ้งเตือน"
        description="จัดการช่องทางและรูปแบบการแจ้งเตือนของคุณ"
      />
      <Card variant="outlined" sx={{ p: 3 }}>
        <Typography color="text.secondary">
          หน้าตั้งค่าการแจ้งเตือนพร้อมสำหรับเชื่อมต่อข้อมูลจากระบบ
        </Typography>
      </Card>
    </Stack>
  );
}
