import { statusTones, type ColorMode } from './statuses';

/**
 * สีกราฟทั้งระบบ มีค่าโหมดสว่างและโหมดมืด — ในคอมโพเนนต์ใช้ผ่าน `useChartPalette()`
 *
 * ที่นี่เก็บเฉพาะสีที่เป็นของกราฟเอง สีที่มีความหมายอยู่แล้วใช้ของเดิม
 *   สถานะ (ผ่าน / ไม่ผ่าน / กำลังทำ)  -> `STATUS_TONES` ใน statuses.ts
 *   ประเภทการประเมิน, กลุ่ม           -> `CATEGORY_COLORS` ใน categoryColors.ts
 */
const BASE = {
  light: {
    /** ชุดข้อมูลที่ไม่ใช่สถานะ: [หลัก, รอง] */
    series: ['#6D28D9', '#0891B2'],
    /** แท่งคะแนนเฉลี่ย (ไม่ตัดสินผ่าน/ไม่ผ่าน) */
    scoreBar: '#6D28D9',
    /** ขีดเกณฑ์ผ่าน เข้มกว่าเขียวของแท่งที่ผ่าน จะได้ไม่กลืนกัน */
    passMark: '#15803D',
    textPrimary: '#1E293B',
    textSecondary: '#64748B',
    paper: '#FFFFFF',
    grid: '#D5DCE6',
  },
  dark: {
    series: ['#A78BFA', '#22D3EE'],
    scoreBar: '#7C3AED',
    passMark: '#BBF7D0',
    textPrimary: '#F1F0F7',
    textSecondary: '#A19CB8',
    paper: '#171427',
    grid: '#3D3858',
  },
} as const;

export function chartColors(mode: ColorMode = 'light') {
  const base = BASE[mode];
  const tones = statusTones(mode);
  return {
    mode,
    ...base,
    /**
     * กราฟคะแนน: value แท่งคะแนนเฉลี่ย, passed / failed / unjudged แท่งรายรอบตามผล (unjudged = ไม่มีเกณฑ์ตัดสิน),
     * running เส้นคะแนนสะสม, passMark ขีดเกณฑ์ผ่าน
     */
    score: { value: base.scoreBar, passed: tones.success, failed: tones.danger, unjudged: base.series[1], running: base.series[0], passMark: base.passMark },
    status: { done: tones.success, active: tones.active, scheduled: tones.scheduled, warning: tones.warning, critical: tones.danger, closed: tones.closed },
    /** ยังไม่เริ่ม / ยังไม่มีข้อมูล */
    neutral: tones.pending,
  };
}
