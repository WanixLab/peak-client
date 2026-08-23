import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';

export default function Loading() {
  return (
    <PageLoadingOverlay
      title="กำลังเปิดหน้าแก้ไขผู้ใช้งาน"
      description="กรุณารอสักครู่ ระบบกำลังเตรียมข้อมูลบัญชีสำหรับการแก้ไข"
    />
  );
}
