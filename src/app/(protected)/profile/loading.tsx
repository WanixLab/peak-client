import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';

export default function Loading() {
  return (
    <PageLoadingOverlay
      title="กำลังโหลดโปรไฟล์"
      description="กรุณารอสักครู่ ระบบกำลังเตรียมข้อมูลบัญชีและข้อมูลส่วนตัวของคุณ"
    />
  );
}
