/** ปี พ.ศ. = ค.ศ. + 543 — แสดงผลเป็น พ.ศ. แต่ข้อมูลที่ส่ง/เก็บเป็น ค.ศ. เสมอ */
export const BE_OFFSET = 543;

export const toBE = (ceYear: number | string) => Number(ceYear) + BE_OFFSET;
export const toCE = (beYear: number | string) => Number(beYear) - BE_OFFSET;

/** แปลงวันที่ ISO (YYYY-MM-DD) เป็นข้อความไทย เช่น "16 พ.ค. 2569" */
export const formatThaiDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)));
};
