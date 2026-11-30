const padTwoDigits = (value: number) => String(value).padStart(2, '0');

/** แสดงวันและเวลาแบบ ISO โดยคงค่าที่ API ส่งมาเมื่อเป็น ISO อยู่แล้ว */
export function formatIsoDateTime(
  value: string | null | undefined,
  fallback = 'ยังไม่มีข้อมูล',
): string {
  if (!value) return fallback;

  const isoParts = value.match(
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/,
  );
  if (isoParts) return `${isoParts[1]} ${isoParts[2]}`;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;

  return [
    `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}`,
    `${padTwoDigits(date.getHours())}:${padTwoDigits(date.getMinutes())}:${padTwoDigits(date.getSeconds())}`,
  ].join(' ');
}

const thaiShortDateFmt = new Intl.DateTimeFormat('th-TH-u-ca-buddhist', { day: 'numeric', month: 'short', year: 'numeric' });
const thaiTimeFmt = new Intl.DateTimeFormat('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });

/** เวลาจาก API เป็นเวลาไทยที่ลงท้าย `Z` — ตัด `Z` ออกเพื่ออ่านเป็นเวลาท้องถิ่น */
const toLocalDate = (value: string | Date) => (typeof value === 'string' ? new Date(value.replace(/Z$/, '')) : value);

/** "13 พ.ย. 2569" — รูปแบบวันที่มาตรฐานของการ์ดรายละเอียด */
export function thaiShortDate(value: string | Date | null | undefined, fallback = '-'): string {
  if (!value) return fallback;
  const date = toLocalDate(value);
  return Number.isNaN(date.getTime()) ? fallback : thaiShortDateFmt.format(date);
}

/** "13 พ.ย. 2569 09:13" */
export function thaiShortDateTime(value: string | Date | null | undefined, fallback = '-'): string {
  if (!value) return fallback;
  const date = toLocalDate(value);
  return Number.isNaN(date.getTime()) ? fallback : `${thaiShortDateFmt.format(date)} ${thaiTimeFmt.format(date)}`;
}
