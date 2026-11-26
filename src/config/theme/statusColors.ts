import { ACCENT } from '@/theme/accents';
import evaluationTypesConfig from '../domain/evaluationTypes.config.json';

/**
 * สีกลางของระบบ: chip, กราฟ, KPI, legend, แถบสถานะ ทุกที่ที่สีบอก "สถานะ" ต้องดึงจากไฟล์นี้
 * ห้ามเขียน hex หรือ ACCENT.xxx ตรง ๆ ที่หน้าเพจ อยากเปลี่ยนสีให้แก้ที่นี่ แล้วทุกหน้าจะเปลี่ยนตาม
 *
 * มีสองชั้น
 * 1. `STATUS_TONES`  โทนตามความหมาย แต่ละโทนมีความหมายเดียว และมีค่าสำหรับโหมดสว่างกับโหมดมืด
 * 2. `STATUS_COLORS` จับ code ของแต่ละโดเมนเข้ากับโทน เช่น `SUBMITTED` = success
 *
 * กฎความหมาย (ผู้ใช้จำชุดเดียวแล้วอ่านได้ทุกหน้า)
 *   success    เขียว       เสร็จ, ส่งแล้ว, ผ่าน, ใช้งานอยู่, เผยแพร่แล้ว
 *   active     ฟ้า         กำลังดำเนินการ, กำลังประเมิน, เปิดอยู่
 *   scheduled  ม่วงอ่อน    ตั้งเวลาไว้, ยังไม่เปิด
 *   warning    เหลือง      ใกล้ครบกำหนด, ต้องจับตา, รอข้อมูลเพิ่ม
 *   danger     แดง         เลยกำหนด, ไม่ผ่าน
 *   pending    เทาอ่อน     ยังไม่เริ่ม, รอ, ยังไม่มีข้อมูล
 *   closed     เทาเข้ม     ปิดแล้ว, ปิดใช้งาน, ฉบับร่าง, เก็บถาวร
 */
export const STATUS_TONES = {
  success: { light: '#10B981', dark: '#34D399' },
  active: { light: '#3B82F6', dark: '#60A5FA' },
  scheduled: { light: '#8B5CF6', dark: '#A78BFA' },
  warning: { light: '#F59E0B', dark: '#FBBF24' },
  danger: { light: '#EF4444', dark: '#F87171' },
  pending: { light: '#94A3B8', dark: '#64748B' },
  closed: { light: '#475569', dark: '#94A3B8' },
} as const;

export type StatusTone = keyof typeof STATUS_TONES;
export type ColorMode = 'light' | 'dark';

/** โทนทั้งหมดของโหมดนั้น ๆ เช่น `statusTones('dark').success` สำหรับกราฟที่ต้องสลับตามธีม */
export function statusTones(mode: ColorMode = 'light'): Record<StatusTone, string> {
  return Object.fromEntries(
    Object.entries(STATUS_TONES).map(([tone, value]) => [tone, value[mode]]),
  ) as Record<StatusTone, string>;
}

const T = statusTones('light');

/** สีสถานะตาม code ของแต่ละโดเมน (ค่าโหมดสว่าง; Chip ปรับความเข้มให้เองในโหมดมืด) */
export const STATUS_COLORS = {
  /** สถานะวงจรชีวิตของข้อมูล (ใช้ร่วมกันทุกโมดูล) */
  status: {
    ACTIVE: T.success, // ใช้งานอยู่ / พร้อมใช้งาน
    PUBLISHED: T.success, // เผยแพร่แล้ว
    SUBMITTED: T.success, // ส่งแล้ว
    COMPLETED: T.success, // เสร็จสิ้น
    IN_PROGRESS: T.active, // กำลังดำเนินการ / กำลังประเมิน
    SCHEDULED: T.scheduled, // ตั้งเวลาไว้ / ยังไม่เปิด
    PENDING: T.pending, // รอ / ยังไม่เริ่ม
    NONE: T.pending, // ไม่มีข้อมูล / ไม่มีเวอร์ชัน
    INACTIVE: T.closed, // ปิดใช้งาน
    DRAFT: T.closed, // ฉบับร่าง
    CLOSED: T.closed, // ปิดแล้ว
    ARCHIVED: T.closed, // เก็บถาวรแล้ว
  },

  /** กำหนดส่ง */
  deadline: {
    OVERDUE: T.danger, // เลยกำหนด
    DUE_SOON: T.warning, // ครบกำหนดใน 7 วัน
    ON_TRACK: T.active, // ยังมีเวลา
  },

  /** ผลการประเมิน */
  result: {
    PASSED: T.success,
    FAILED: T.danger,
    COMPLETED: T.success,
    PARTIAL: T.active,
    PENDING: T.pending,
  },

  /** ความยินยอม (PDPA) */
  consent: {
    PUBLISHED: T.success, // เผยแพร่ ผู้ใช้ถูกถามหัวข้อนี้
    HIDDEN: T.closed, // ซ่อน ยังไม่ถามผู้ใช้
    ACCEPTED: T.success, // ผู้ใช้ยินยอม
    DECLINED: T.danger, // ผู้ใช้ไม่ยินยอม
    OUTDATED: T.warning, // ตอบเวอร์ชันเก่า รอยืนยันเวอร์ชันใหม่
  },

  /** สถานะคำร้องในศูนย์ช่วยเหลือ */
  ticket: {
    REVIEWING: T.active,
    WAITING_INFO: T.warning,
    RESOLVED: T.success,
  },
} as const;

/**
 * สีของ "หมวดหมู่" ที่ไม่ใช่สถานะ (ประเภทผู้ใช้, รูปแบบการประเมิน, ข้อมูลทั่วไป)
 * ห้ามใช้โทนสถานะกับหมวดหมู่เหล่านี้ เพื่อไม่ให้ผู้ใช้อ่านเป็นสถานะ
 */
export const CATEGORY_COLORS = {
  /** ประเภทผู้ใช้ (user_type.code) */
  userType: {
    STUDENT: ACCENT.blue,
    TEACHER: ACCENT.violet,
    STAFF: ACCENT.cyan,
    ADMIN: ACCENT.pink,
    ADVISOR: ACCENT.amber,
    SYSTEM_MANAGER: ACCENT.teal,
    SYSTEM: ACCENT.slate,
  },

  /** ประเภทการประเมิน, ค่าจริงอยู่ใน evaluationTypes.config.json */
  evaluationType: {
    SELF: evaluationTypesConfig.SELF.color,
    PEER: evaluationTypesConfig.PEER.color,
    ADVISOR: evaluationTypesConfig.ADVISOR.color,
    COMMITTEE: evaluationTypesConfig.COMMITTEE.color,
  },

  /** รูปแบบการประเมินของวิชา */
  evaluationMode: {
    individual: ACCENT.blue,
    group: ACCENT.violet,
    both: ACCENT.cyan,
  },

  /** การแชร์แบบฟอร์ม */
  visibility: {
    PRIVATE: ACCENT.slate,
    SHARED: ACCENT.teal,
  },

  /** ความจำเป็นของหัวข้อความยินยอม */
  consentRequirement: {
    REQUIRED: ACCENT.violet, // จำเป็นต่อการใช้งาน
    OPTIONAL: ACCENT.cyan, // เลือกได้
  },

  /** Chip ข้อมูลทั่วไปที่ไม่ใช่สถานะ */
  info: {
    CODE: ACCENT.blue, // รหัสวิชา
    TAG: ACCENT.blue, // แท็ก
    MORE: ACCENT.slate, // +N ที่เหลือ
    TEMPLATE: ACCENT.indigo, // แม่แบบ
    VERSION: ACCENT.violet, // เลขเวอร์ชัน
    COUNT: ACCENT.violet, // จำนวน (กลุ่ม, หัวข้อ ฯลฯ)
    COURSE_COUNT: ACCENT.cyan, // จำนวนวิชา
    EMPTY: ACCENT.gray, // ยังไม่มี...
    HIGHLIGHT: ACCENT.violet, // ตัวเลือก/ข้อมูลหลักของหน้า
    NEW: ACCENT.amber, // รายการใหม่ (เช่น ทีมที่จะสร้างใหม่ตอน import)
  },
} as const;

export type StatusCode = keyof typeof STATUS_COLORS.status;

/** สีสถานะจาก code (ไม่สนตัวพิมพ์), code ที่ไม่รู้จักได้สีของ pending */
export function statusColor(code?: string | null): string {
  const key = (code ?? '').trim().toUpperCase() as StatusCode;
  return STATUS_COLORS.status[key] ?? T.pending;
}

/** เปิด/ปิด แบบ boolean */
export function activeColor(active: boolean): string {
  return active ? STATUS_COLORS.status.ACTIVE : STATUS_COLORS.status.INACTIVE;
}
