import type DynamicFormIcon from '@mui/icons-material/DynamicForm';
import { ASSIGNMENTS } from '@/data/formManagement';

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
export function dueInfo(dueDate: string) {
  const due = serverDate(dueDate);
  const days = Math.ceil((due.getTime() - Date.now()) / 86_400_000);
  if (days < 0) return { label: `เกินกำหนด ${-days} วัน`, color: 'error.main' as const };
  if (days === 0) return { label: 'ครบกำหนดวันนี้', color: 'error.main' as const };
  if (days <= 3) return { label: `อีก ${days} วัน`, color: 'warning.main' as const };
  return { label: `ครบกำหนด ${dateFmt.format(due)}`, color: 'text.secondary' as const };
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
