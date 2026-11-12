import { ACCENT } from '@/theme/accents';
import evaluationTypesConfig from '../domain/evaluationTypes.config.json';

/**
 * สีของ Chip ทั้งระบบ — ตั้งค่าที่นี่ที่เดียว
 *
 * Chip ที่มีความหมายเดียวกัน (เช่น "ฉบับร่าง", "ใช้งานอยู่", ประเภทผู้ใช้, ประเภทการประเมิน)
 * ต้องดึงสีจากไฟล์นี้เสมอ ห้ามใส่ ACCENT.xxx ตรงๆ ที่หน้าเพจ
 * อยากเปลี่ยนสี → แก้ค่าในไฟล์นี้ ทุกหน้าจะเปลี่ยนตามกัน
 */
export const CHIP_COLORS = {
  /** สถานะวงจรชีวิตของข้อมูล (ใช้ร่วมกันทุกโมดูล) */
  status: {
    ACTIVE: ACCENT.green, // ใช้งานอยู่ / พร้อมใช้งาน
    PUBLISHED: ACCENT.green, // เผยแพร่แล้ว
    INACTIVE: ACCENT.gray, // ปิดใช้งาน
    DRAFT: ACCENT.slate, // ฉบับร่าง
    SCHEDULED: ACCENT.blue, // ตั้งเวลาไว้
    IN_PROGRESS: ACCENT.blue, // กำลังดำเนินการ / กำลังประเมิน
    CLOSED: ACCENT.slate, // ปิดแล้ว
    ARCHIVED: ACCENT.red, // เก็บถาวรแล้ว
    PENDING: ACCENT.amber, // รอ / ยังไม่เริ่ม
    SUBMITTED: ACCENT.green, // ส่งแล้ว
    NONE: ACCENT.slate, // ไม่มีข้อมูล / ไม่มีเวอร์ชัน
  },

  /** ผลการประเมิน */
  result: {
    PASSED: ACCENT.green,
    FAILED: ACCENT.red,
    COMPLETED: ACCENT.violet,
    PARTIAL: ACCENT.slate,
    PENDING: ACCENT.amber,
  },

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

  /** ประเภทการประเมิน — ค่าจริงอยู่ใน evaluationTypes.config.json */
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

  /** สถานะคำร้องในศูนย์ช่วยเหลือ */
  ticket: {
    REVIEWING: ACCENT.blue,
    WAITING_INFO: ACCENT.amber,
    RESOLVED: ACCENT.green,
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

export type ChipStatusCode = keyof typeof CHIP_COLORS.status;

/** สีของ chip สถานะจาก code (ไม่สนตัวพิมพ์) — code ที่ไม่รู้จักได้สีกลาง */
export function statusChipColor(code?: string | null): string {
  const key = (code ?? '').trim().toUpperCase() as ChipStatusCode;
  return CHIP_COLORS.status[key] ?? ACCENT.gray;
}

/** เปิด/ปิด แบบ boolean */
export function activeChipColor(active: boolean): string {
  return active ? CHIP_COLORS.status.ACTIVE : CHIP_COLORS.status.INACTIVE;
}
