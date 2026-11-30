export const HISTORY_PATH = '/evaluation/history';

/** ลิงก์หน้ารายละเอียดประวัติ — ใส่ `attempt` เพื่อเปิดครั้งที่ส่งนั้น (ไม่ใส่ = ครั้งล่าสุด) */
export function historyViewHref(id: string, attempt?: number) {
  return `${HISTORY_PATH}/view/${encodeURIComponent(id)}${attempt ? `?attempt=${attempt}` : ''}`;
}
