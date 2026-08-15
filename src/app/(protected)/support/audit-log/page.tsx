import { Card, Stack, Typography } from '@mui/material';
import PageHeader from '@/components/common/PageHeader';

export default function AuditLogPage() {
  return (
    <Stack spacing={3}>
      <PageHeader
        title="ประวัติการใช้งาน"
        description="ตรวจสอบกิจกรรมที่เกิดขึ้นภายในระบบ"
      />
      <Card variant="outlined" sx={{ p: 3 }}>
        <Typography color="text.secondary">
          หน้าประวัติการใช้งานพร้อมสำหรับเชื่อมต่อข้อมูลจากระบบ
        </Typography>
      </Card>
    </Stack>
  );
}
