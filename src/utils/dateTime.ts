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
