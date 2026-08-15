export type SystemUpdateCategory = 'feature' | 'improvement' | 'maintenance' | 'security';
export type SystemUpdateStatus = 'published' | 'scheduled' | 'draft';

export interface SystemUpdateItem {
  id: string;
  title: string;
  summary: string;
  details: string[];
  version?: string;
  category: SystemUpdateCategory;
  status: SystemUpdateStatus;
  audience: string;
  publishedAt?: string;
  scheduledAt?: string;
  author: string;
  pinned?: boolean;
  read: boolean;
}

export const systemUpdateCategoryLabels: Record<SystemUpdateCategory, string> = {
  feature: 'ฟีเจอร์ใหม่',
  improvement: 'ปรับปรุงระบบ',
  maintenance: 'บำรุงรักษา',
  security: 'ความปลอดภัย',
};

export const systemUpdateStatusLabels: Record<SystemUpdateStatus, string> = {
  published: 'เผยแพร่แล้ว',
  scheduled: 'ตั้งเวลา',
  draft: 'ฉบับร่าง',
};

/**
 * ข้อมูลตัวอย่างสำหรับประกาศอัปเดตระบบ ทั้ง Header และหน้าจัดการอ่านจากแหล่ง
 * เดียวกัน เพื่อให้เปลี่ยนเป็น API/ฐานข้อมูลได้โดยไม่ต้องแก้โครงสร้าง UI
 */
export const mockSystemUpdates: SystemUpdateItem[] = [
  {
    id: 'update-180',
    title: 'เปิดใช้งานศูนย์ช่วยเหลือรูปแบบใหม่',
    summary: 'ค้นหาคู่มือ แจ้งปัญหา และติดต่อทีม Support ได้สะดวกขึ้นจาก Header',
    details: [
      'เพิ่มศูนย์ช่วยเหลือสำหรับผู้ใช้ที่เข้าสู่ระบบแล้ว',
      'เพิ่มหน้า Public Help สำหรับกรณีเข้าสู่ระบบไม่ได้',
      'รองรับการแจ้งปัญหาและติดตามหมายเลขคำขอ',
    ],
    version: 'v1.8.0',
    category: 'feature',
    status: 'published',
    audience: 'ผู้ใช้งานทุกคน',
    publishedAt: '15 ส.ค. 2569 · 16:30 น.',
    author: 'PEAK Product Team',
    pinned: true,
    read: false,
  },
  {
    id: 'maintenance-aug-18',
    title: 'แจ้งปิดปรับปรุงระบบชั่วคราว',
    summary: 'ระบบอาจไม่สามารถใช้งานได้ในวันที่ 18 ส.ค. เวลา 22:00–23:30 น.',
    details: [
      'ปรับปรุงประสิทธิภาพฐานข้อมูลและระบบสำรองข้อมูล',
      'งานที่บันทึกเป็นฉบับร่างก่อนช่วงเวลาดังกล่าวจะไม่สูญหาย',
      'แนะนำให้ออกจากระบบก่อนเวลา 21:55 น.',
    ],
    category: 'maintenance',
    status: 'published',
    audience: 'ผู้ใช้งานทุกคน',
    publishedAt: '15 ส.ค. 2569 · 09:00 น.',
    scheduledAt: '18 ส.ค. 2569 · 22:00–23:30 น.',
    author: 'PEAK Infrastructure Team',
    pinned: true,
    read: false,
  },
  {
    id: 'security-session',
    title: 'เพิ่มความปลอดภัยของ Session',
    summary: 'ปรับปรุงการตรวจสอบ session และแจ้งเตือนเมื่อบัญชีถูกใช้งานผิดปกติ',
    details: [
      'ตรวจสอบ session ที่หมดอายุได้รวดเร็วขึ้น',
      'ยกเลิก session เดิมเมื่อเปลี่ยนรหัสผ่านสำเร็จ',
      'เพิ่มรายละเอียดเวลาการเข้าสู่ระบบล่าสุดในหน้าโปรไฟล์',
    ],
    version: 'v1.7.3',
    category: 'security',
    status: 'published',
    audience: 'ผู้ใช้งานทุกคน',
    publishedAt: '12 ส.ค. 2569 · 11:15 น.',
    author: 'PEAK Security Team',
    read: true,
  },
  {
    id: 'update-172',
    title: 'ปรับปรุงหน้าการประเมินและรายงาน',
    summary: 'ลดเวลาโหลดข้อมูลและทำให้ตัวกรองใช้งานง่ายขึ้นบนหน้าจอขนาดเล็ก',
    details: [
      'เพิ่มการจดจำตัวกรองล่าสุด',
      'ปรับตารางให้แสดงผลบนแท็บเล็ตได้ดีขึ้น',
      'ลดเวลาเตรียมไฟล์รายงานขนาดใหญ่',
    ],
    version: 'v1.7.2',
    category: 'improvement',
    status: 'published',
    audience: 'อาจารย์ ผู้ประเมิน และผู้ดูแลระบบ',
    publishedAt: '5 ส.ค. 2569 · 14:20 น.',
    author: 'PEAK Product Team',
    read: true,
  },
  {
    id: 'scheduled-score-export',
    title: 'เตรียมเปิดตัวการส่งออกรายงานรูปแบบใหม่',
    summary: 'เพิ่มตัวเลือกคอลัมน์ รูปแบบวันที่ และแม่แบบไฟล์ที่บันทึกไว้ใช้ซ้ำได้',
    details: [
      'เลือกคอลัมน์ก่อนส่งออกได้',
      'บันทึกชุดตัวกรองเป็นแม่แบบส่วนตัว',
      'รองรับชื่อไฟล์อัตโนมัติตามปีการศึกษาและภาคเรียน',
    ],
    version: 'v1.9.0',
    category: 'feature',
    status: 'scheduled',
    audience: 'อาจารย์และผู้ดูแลระบบ',
    scheduledAt: '22 ส.ค. 2569 · 09:00 น.',
    author: 'PEAK Product Team',
    read: true,
  },
  {
    id: 'draft-mobile-navigation',
    title: 'ปรับปรุงเมนูบนโทรศัพท์มือถือ',
    summary: 'ทดลองรูปแบบเมนูทางลัดและการแจ้งเตือนสำหรับหน้าจอขนาดเล็ก',
    details: [
      'เพิ่มทางลัดไปยังงานที่ใช้บ่อย',
      'ปรับพื้นที่กดและลำดับเมนูสำหรับการใช้งานด้วยมือเดียว',
    ],
    category: 'improvement',
    status: 'draft',
    audience: 'ผู้ใช้งานทุกคน',
    author: 'PEAK UX Team',
    read: true,
  },
];

export const headerSystemUpdates = mockSystemUpdates
  .filter((update) => update.status === 'published')
  .slice(0, 3);
