import { ACCENT } from '@/theme/accents';

export type SupportIconName =
  | 'guide'
  | 'account'
  | 'evaluation'
  | 'report'
  | 'email'
  | 'phone';

export interface SupportCategory {
  id: string;
  title: string;
  description: string;
  articleCount: number;
  icon: SupportIconName;
  color: string;
}

export interface SupportArticle {
  id: string;
  category: string;
  title: string;
  description: string;
  content: string;
  readTime: string;
  views: string;
}

export interface SupportFaq {
  id: string;
  question: string;
  answer: string;
  tags: string[];
}

export interface SupportChannel {
  id: string;
  title: string;
  description: string;
  availability: string;
  actionLabel: string;
  href: string;
  icon: SupportIconName;
  color: string;
}

export type TicketStatus = 'กำลังตรวจสอบ' | 'รอข้อมูลเพิ่มเติม' | 'แก้ไขแล้ว';

export interface SupportTicket {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  status: TicketStatus;
}

export interface PublicHelpTopic {
  id: string;
  title: string;
  description: string;
  steps: string[];
  keywords: string[];
  color: string;
  icon: 'password' | 'locked' | 'permission' | 'username';
}

/**
 * ข้อมูลตัวอย่างสำหรับหน้า Support ทั้งหมด แยกจาก UI เพื่อให้เปลี่ยนเป็นข้อมูล
 * จาก API/ฐานข้อมูลได้โดยไม่ต้องรื้อโครงสร้างหน้าในภายหลัง
 */
export const supportCategories: SupportCategory[] = [
  {
    id: 'getting-started',
    title: 'เริ่มต้นใช้งาน PEAK',
    description: 'คู่มือภาพรวม การเข้าสู่ระบบ และการตั้งค่าโปรไฟล์',
    articleCount: 8,
    icon: 'guide',
    color: ACCENT.violet,
  },
  {
    id: 'account',
    title: 'บัญชีและสิทธิ์การใช้งาน',
    description: 'จัดการบัญชี รหัสผ่าน บทบาท และสิทธิ์เข้าถึง',
    articleCount: 6,
    icon: 'account',
    color: ACCENT.blue,
  },
  {
    id: 'evaluation',
    title: 'การประเมินและคะแนน',
    description: 'วิธีทำแบบประเมิน ดูผลคะแนน และส่งออกรายงาน',
    articleCount: 12,
    icon: 'evaluation',
    color: ACCENT.green,
  },
];

/** คู่มือที่เปิดให้ดูได้ก่อนเข้าสู่ระบบ โดยไม่มีข้อมูลภายในของผู้ใช้ */
export const publicHelpTopics: PublicHelpTopic[] = [
  {
    id: 'forgot-password',
    title: 'ลืมรหัสผ่าน',
    description: 'ตรวจสอบข้อมูลเบื้องต้นและขอให้ทีมงานช่วยรีเซ็ตรหัสผ่าน',
    steps: [
      'ตรวจสอบภาษาแป้นพิมพ์และปุ่ม Caps Lock',
      'ลองเข้าสู่ระบบด้วยอีเมลหรือชื่อผู้ใช้ที่ลงทะเบียนไว้',
      'หากยังเข้าไม่ได้ ให้ส่งแบบฟอร์มด้านล่างโดยระบุอีเมลที่ผูกกับบัญชี',
    ],
    keywords: ['ลืมรหัสผ่าน', 'password', 'รีเซ็ต', 'เข้าสู่ระบบไม่ได้'],
    color: ACCENT.violet,
    icon: 'password',
  },
  {
    id: 'account-locked',
    title: 'บัญชีถูกล็อกหรือระงับ',
    description: 'ขอให้ตรวจสอบสถานะบัญชีเมื่อเข้าสู่ระบบไม่สำเร็จหลายครั้ง',
    steps: [
      'รอครบเวลาที่ระบุในข้อความแจ้งเตือน แล้วลองอีกครั้ง',
      'หลีกเลี่ยงการลองรหัสผ่านซ้ำหลายครั้งระหว่างรอ',
      'หากไม่มีเวลาปลดล็อกแสดงอยู่ ให้ติดต่อ Support เพื่อตรวจสอบสถานะบัญชี',
    ],
    keywords: ['บัญชีถูกล็อก', 'ระงับ', 'locked', 'เข้าสู่ระบบไม่ได้'],
    color: ACCENT.red,
    icon: 'locked',
  },
  {
    id: 'missing-permission',
    title: 'เข้าได้แต่ไม่เห็นเมนู',
    description: 'แจ้งขอตรวจสอบบทบาทและสิทธิ์การใช้งานจากผู้ดูแลระบบ',
    steps: [
      'ออกจากระบบและเข้าสู่ระบบใหม่หนึ่งครั้งเพื่อโหลดสิทธิ์ล่าสุด',
      'ระบุชื่อหน่วยงาน บทบาท และชื่อเมนูที่ต้องการใช้งาน',
      'ส่งคำขอให้ Support ตรวจสอบกับผู้ดูแลหน่วยงานของคุณ',
    ],
    keywords: ['ไม่มีสิทธิ์', 'ไม่เห็นเมนู', 'permission', 'บทบาท'],
    color: ACCENT.amber,
    icon: 'permission',
  },
  {
    id: 'forgot-username',
    title: 'จำชื่อผู้ใช้ไม่ได้',
    description: 'ให้ทีมงานค้นหาบัญชีจากข้อมูลที่ใช้ลงทะเบียน',
    steps: [
      'ลองใช้อีเมลของหน่วยงานแทนชื่อผู้ใช้',
      'เตรียมชื่อ–นามสกุล หน่วยงาน และอีเมลสำหรับยืนยันตัวตน',
      'ไม่ต้องส่งรหัสผ่านหรือข้อมูลลับใด ๆ ผ่านแบบฟอร์ม',
    ],
    keywords: ['ชื่อผู้ใช้', 'username', 'จำไม่ได้', 'อีเมล'],
    color: ACCENT.blue,
    icon: 'username',
  },
];

export const popularSupportArticles: SupportArticle[] = [
  {
    id: 'complete-evaluation',
    category: 'การประเมิน',
    title: 'วิธีทำแบบประเมินและบันทึกฉบับร่าง',
    description: 'ขั้นตอนการเปิดงานประเมิน กรอกคะแนน และกลับมาทำต่อภายหลัง',
    content:
      'ไปที่เมนู “การประเมินของฉัน” เลือกรายการที่ต้องการ จากนั้นกรอกคะแนนและความคิดเห็น คุณสามารถกดบันทึกฉบับร่างได้ตลอดเวลา เมื่อข้อมูลครบแล้วจึงกดส่งผลการประเมิน ระบบจะแสดงหน้าต่างยืนยันอีกครั้งก่อนส่งจริง',
    readTime: 'อ่าน 3 นาที',
    views: '1.2k ครั้ง',
  },
  {
    id: 'forgot-password',
    category: 'บัญชีผู้ใช้',
    title: 'ลืมรหัสผ่านหรือเข้าสู่ระบบไม่ได้',
    description: 'ตรวจสอบบัญชีและขอเปลี่ยนรหัสผ่านอย่างปลอดภัย',
    content:
      'ตรวจสอบชื่อผู้ใช้และภาษาของแป้นพิมพ์ก่อน หากยังเข้าไม่ได้ ให้เลือก “ลืมรหัสผ่าน” ที่หน้าเข้าสู่ระบบ ลิงก์สำหรับตั้งรหัสผ่านใหม่จะส่งไปยังอีเมลที่ผูกกับบัญชี และมีอายุใช้งาน 30 นาที',
    readTime: 'อ่าน 2 นาที',
    views: '986 ครั้ง',
  },
  {
    id: 'export-score',
    category: 'รายงาน',
    title: 'ส่งออกผลคะแนนเป็นไฟล์ Excel',
    description: 'เลือกช่วงข้อมูลและดาวน์โหลดรายงานสำหรับนำไปใช้งานต่อ',
    content:
      'เปิดเมนู “คะแนน > ส่งออกคะแนน” เลือกปีการศึกษา ภาคเรียน และกลุ่มผู้เรียนที่ต้องการ จากนั้นตรวจสอบตัวอย่างข้อมูลก่อนกดส่งออก ระบบจะสร้างไฟล์ Excel โดยใช้สิทธิ์การมองเห็นข้อมูลของบัญชีปัจจุบัน',
    readTime: 'อ่าน 2 นาที',
    views: '742 ครั้ง',
  },
  {
    id: 'notification-settings',
    category: 'การตั้งค่า',
    title: 'ตั้งค่าการแจ้งเตือนของฉัน',
    description: 'เลือกเหตุการณ์และช่องทางการแจ้งเตือนที่ต้องการรับ',
    content:
      'ไปที่ “ตั้งค่าการแจ้งเตือน” แล้วเปิดหรือปิดเหตุการณ์ที่ต้องการ ระบบจะบันทึกการเปลี่ยนแปลงให้กับบัญชีของคุณ การแจ้งเตือนสำคัญด้านความปลอดภัยอาจไม่สามารถปิดได้',
    readTime: 'อ่าน 2 นาที',
    views: '631 ครั้ง',
  },
];

export const supportFaqs: SupportFaq[] = [
  {
    id: 'faq-save-draft',
    question: 'ถ้ายังทำแบบประเมินไม่เสร็จ สามารถกลับมาทำต่อได้ไหม?',
    answer:
      'ได้ กด “บันทึกฉบับร่าง” ก่อนออกจากหน้า ระบบจะเก็บข้อมูลล่าสุดไว้จนถึงวันครบกำหนด และจะแสดงสถานะ “ฉบับร่าง” ในหน้าการประเมินของฉัน',
    tags: ['ประเมิน', 'ฉบับร่าง'],
  },
  {
    id: 'faq-edit-score',
    question: 'ส่งคะแนนไปแล้วสามารถแก้ไขได้หรือไม่?',
    answer:
      'ผลที่ส่งแล้วจะถูกล็อกเพื่อรักษาความถูกต้องของข้อมูล หากจำเป็นต้องแก้ไข ให้ติดต่อผู้ดูแลรายวิชาหรือส่งคำขอผ่านแบบฟอร์มแจ้งปัญหา พร้อมระบุชื่องานประเมิน',
    tags: ['คะแนน', 'แก้ไขข้อมูล'],
  },
  {
    id: 'faq-browser',
    question: 'ระบบรองรับเบราว์เซอร์และอุปกรณ์ใดบ้าง?',
    answer:
      'แนะนำ Chrome, Microsoft Edge, Safari หรือ Firefox เวอร์ชันล่าสุด ระบบรองรับทั้งคอมพิวเตอร์ แท็บเล็ต และโทรศัพท์มือถือ',
    tags: ['เทคนิค', 'เบราว์เซอร์'],
  },
  {
    id: 'faq-permission',
    question: 'ทำไมฉันมองไม่เห็นบางเมนู?',
    answer:
      'เมนูใน PEAK จะแสดงตามบทบาทและสิทธิ์ที่ได้รับ หากคิดว่าสิทธิ์ไม่ถูกต้อง กรุณาติดต่อผู้ดูแลหน่วยงาน หรือส่งคำขอพร้อมระบุเมนูที่ต้องการใช้งาน',
    tags: ['สิทธิ์', 'เมนู'],
  },
];

export const supportChannels: SupportChannel[] = [
  {
    id: 'email',
    title: 'อีเมล Support',
    description: 'เหมาะสำหรับคำถามทั่วไปหรือเรื่องที่มีไฟล์ประกอบ',
    availability: 'ตอบกลับภายใน 1 วันทำการ',
    actionLabel: 'ส่งอีเมล',
    href: 'mailto:support@peak.example.com',
    icon: 'email',
    color: ACCENT.violet,
  },
  {
    id: 'phone',
    title: 'โทรศัพท์',
    description: 'ติดต่อทีมงานสำหรับปัญหาที่ต้องการความช่วยเหลือเร่งด่วน',
    availability: 'จ.–ศ. 08:30–16:30 น.',
    actionLabel: 'โทร 02-000-0000',
    href: 'tel:020000000',
    icon: 'phone',
    color: ACCENT.cyan,
  },
];

export const initialSupportTickets: SupportTicket[] = [
  {
    id: 'PEAK-1048',
    title: 'ไม่สามารถดาวน์โหลดรายงานคะแนนได้',
    category: 'ปัญหาการใช้งาน',
    updatedAt: 'วันนี้ 10:24 น.',
    status: 'กำลังตรวจสอบ',
  },
  {
    id: 'PEAK-1031',
    title: 'ขอเพิ่มสิทธิ์ดูคะแนนรายวิชา',
    category: 'บัญชีและสิทธิ์',
    updatedAt: '12 ส.ค. 2569',
    status: 'รอข้อมูลเพิ่มเติม',
  },
  {
    id: 'PEAK-0997',
    title: 'ชื่อผู้เรียนแสดงไม่ครบในหน้ารายงาน',
    category: 'แจ้งบั๊ก',
    updatedAt: '8 ส.ค. 2569',
    status: 'แก้ไขแล้ว',
  },
];

export const systemServices = [
  { id: 'web', label: 'เว็บไซต์ PEAK', status: 'ปกติ' },
  { id: 'login', label: 'ระบบเข้าสู่ระบบ', status: 'ปกติ' },
  { id: 'report', label: 'การสร้างรายงาน', status: 'ปกติ' },
] as const;
