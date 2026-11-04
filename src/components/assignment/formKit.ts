import type DynamicFormIcon from '@mui/icons-material/DynamicForm';
import { ACCENT } from '@/theme/accents';
import { FORMULA_LABEL } from '@/components/form-management/rubric/rubricConfig';
import { ASSIGNMENTS, FORMULA_META } from '@/data/formManagement';

/** Structural type shared by every MUI icon component used across the assignment UI. */
export type IconType = typeof DynamicFormIcon;

export const TODAY = new Date('2026-07-18');
export const dateFmt = new Intl.DateTimeFormat('th-TH-u-ca-gregory', { day: 'numeric', month: 'short', year: 'numeric' });

let seq = 100;
export const uid = (p: string) => `${p}${(seq += 1)}`;

export const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();

/**
 * วันเวลาจาก API — server เก็บเวลาไทยไว้ตรง ๆ แล้วส่งมาเป็น ISO ที่ลงท้าย `Z`
 * จึงตัด `Z` ออกเพื่ออ่านเป็นเวลาท้องถิ่น (แบบเดียวกับ `formatIsoDateTime`)
 */
export const serverDate = (value: string) => new Date(value.replace(/Z$/, ''));

/** จำนวนวันจนถึงกำหนด (ติดลบ = เกินกำหนด) พร้อมป้ายและสีแสดงผล */
const thaiDateParts = new Intl.DateTimeFormat('th-TH-u-ca-buddhist', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/**
 * "วันจันทร์ที่ 10 พ.ย. 2569" — แสดงเป็น พ.ศ. ที่หน้าบ้านเท่านั้น
 * (ฐานข้อมูลเก็บ ค.ศ. ตามเดิม)
 */
export function thaiLongDate(value: string | Date): string {
  const date = typeof value === 'string' ? serverDate(value) : value;
  const parts = Object.fromEntries(
    thaiDateParts.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.weekday}ที่ ${parts.day} ${parts.month} ${parts.year}`;
}

const timeFmt = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });

/** "เวลา 23:59 น." */
export const thaiTime = (value: string) => `เวลา ${timeFmt.format(serverDate(value))} น.`;

/** สีของสถานะกำหนดส่ง (ใช้กับ Chip ที่ต้องการค่าสีจริง) */
/** สีตามร้อยละ ใช้สเกลเดียวกับหน้า home (เขียว / น้ำเงิน / เหลือง / แดง) */
export function percentTone(percent: number): string {
  if (percent >= 80) return ACCENT.green;
  if (percent >= 60) return ACCENT.blue;
  if (percent >= 50) return ACCENT.amber;
  return ACCENT.red;
}

export function dueTone(dueDate: string): string {
  const days = Math.ceil((serverDate(dueDate).getTime() - Date.now()) / 86_400_000);
  if (days <= 0) return '#dc2626';
  if (days <= 3) return '#d97706';
  return '#475569';
}

export function dueInfo(dueDate: string) {
  const due = serverDate(dueDate);
  const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: `เกินกำหนด ${-days} วัน`, color: 'error.main' as const };
  if (days === 0) return { label: 'ครบกำหนดวันนี้', color: 'error.main' as const };
  if (days <= 3) return { label: `อีก ${days} วัน`, color: 'warning.main' as const };
  return { label: `อีก ${days} วัน`, color: 'text.secondary' as const };
}

// รายชื่อสำหรับ suggestion ในตัวช่วยสร้าง ดึงมาจากข้อมูลที่มีอยู่
export const PEOPLE_POOL = Array.from(
  new Set(ASSIGNMENTS.flatMap((a) => [...a.evaluators, ...a.targets])),
).sort();

export const fieldLabelSx = {
  mb: 0.75,
  color: 'text.primary',
  fontWeight: 500,
  '&.Mui-focused': { color: 'text.primary' },
  '& .MuiFormLabel-asterisk': { color: 'error.main' },
} as const;

export const fieldHelperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

/** ชื่อสูตรคิดคะแนนเป็นภาษาไทย รองรับทั้งรหัสจาก API (weighted_sum ฯลฯ) และรหัสเดิม */
export function formulaLabelOf(code: string): string {
  return (
    (FORMULA_LABEL as Record<string, string>)[code] ??
    (FORMULA_META as Record<string, { label: string }>)[code]?.label ??
    code
  );
}
