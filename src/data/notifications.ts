export type NotificationCategory =
  | 'assignment'
  | 'evaluation'
  | 'result'
  | 'comment'
  | 'system'
  | 'security';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  createdAt: string;
  dateGroup: 'today' | 'earlier';
  href: string;
  read: boolean;
  important?: boolean;
}

export const notificationCategoryLabels: Record<NotificationCategory, string> = {
  assignment: 'งานที่ได้รับมอบหมาย',
  evaluation: 'การประเมิน',
  result: 'ผลการประเมิน',
  comment: 'ความคิดเห็น',
  system: 'ระบบ',
  security: 'ความปลอดภัย',
};

/**
 * ข้อมูลตัวอย่างสำหรับ Header และหน้าการแจ้งเตือน ในอนาคตสามารถแทนที่ด้วย
 * response จาก API โดยคง shape เดิมไว้ได้
 */
export const mockNotifications: NotificationItem[] = [
  {
    id: 'notification-evaluation-deadline',
    title: 'แบบประเมินใกล้ครบกำหนด',
    message: 'แบบประเมินผลการปฏิบัติงานประจำภาคเรียนเหลือเวลาอีก 2 วัน',
    category: 'evaluation',
    createdAt: '10 นาทีที่แล้ว',
    dateGroup: 'today',
    href: '/evaluation/my-evaluations',
    read: false,
    important: true,
  },
  {
    id: 'notification-new-comment',
    title: 'มีความคิดเห็นใหม่',
    message: 'ผู้ประเมินได้เพิ่มความคิดเห็นในหัวข้อการพัฒนางาน',
    category: 'comment',
    createdAt: '45 นาทีที่แล้ว',
    dateGroup: 'today',
    href: '/evaluation/my-evaluations',
    read: false,
  },
  {
    id: 'notification-result-ready',
    title: 'ประกาศผลการประเมินแล้ว',
    message: 'ผลคะแนนรอบปีการศึกษา 2568 พร้อมให้ตรวจสอบแล้ว',
    category: 'result',
    createdAt: 'วันนี้ · 09:15 น.',
    dateGroup: 'today',
    href: '/score/my-scores',
    read: false,
  },
  {
    id: 'notification-assignment',
    title: 'ได้รับมอบหมายงานประเมินใหม่',
    message: 'คุณได้รับแบบประเมินใหม่ 3 รายการ กรุณาตรวจสอบรายละเอียด',
    category: 'assignment',
    createdAt: 'เมื่อวาน · 16:30 น.',
    dateGroup: 'earlier',
    href: '/evaluation/assignment',
    read: true,
  },
  {
    id: 'notification-maintenance',
    title: 'แจ้งปิดปรับปรุงระบบ',
    message: 'ระบบจะปิดปรับปรุงวันที่ 18 ส.ค. เวลา 22:00–23:30 น.',
    category: 'system',
    createdAt: '15 ส.ค. 2569 · 09:00 น.',
    dateGroup: 'earlier',
    href: '/system-updates#system-maintenance-aug-18',
    read: false,
    important: true,
  },
  {
    id: 'notification-password',
    title: 'เปลี่ยนรหัสผ่านสำเร็จ',
    message: 'บัญชีของคุณมีการเปลี่ยนรหัสผ่าน หากไม่ใช่คุณ โปรดติดต่อ Support',
    category: 'security',
    createdAt: '12 ส.ค. 2569 · 13:42 น.',
    dateGroup: 'earlier',
    href: '/support#contact-support',
    read: true,
    important: true,
  },
  {
    id: 'notification-system-update',
    title: 'มีฟีเจอร์ใหม่พร้อมใช้งาน',
    message: 'ศูนย์ช่วยเหลือรูปแบบใหม่พร้อมใช้งานแล้ว ดูรายละเอียดการอัปเดตได้ที่นี่',
    category: 'system',
    createdAt: '10 ส.ค. 2569 · 11:20 น.',
    dateGroup: 'earlier',
    href: '/system-updates',
    read: true,
  },
];

export const headerNotifications = mockNotifications.slice(0, 5);
