import { alert } from '@/components/alert/AlertProvider';

/**
 * The leave guard shared by Permission Management add/edit pages. Its wording,
 * warning colour and button order match the Form Builder leave confirmation.
 *
 * @param isDirty whether the form has unsaved edits — only changes the wording.
 * @returns `true` when the caller should navigate away.
 *
 * @example
 * const leave = async () => { if (await confirmLeave(isDirty)) back(); };
 */
export async function confirmLeave(isDirty = true): Promise<boolean> {
  return alert.confirm(
    isDirty ? 'ออกจากหน้านี้โดยไม่บันทึก?' : 'ออกจากหน้านี้?',
    isDirty
      ? 'ข้อมูลที่เพิ่มหรือแก้ไขและยังไม่ได้บันทึกจะหายไป'
      : 'ต้องการกลับไปหน้ารายการใช่หรือไม่',
    {
      icon: 'warning',
      confirmText: isDirty ? 'ออกโดยไม่บันทึก' : 'ออกจากหน้านี้',
      cancelText: 'อยู่หน้านี้ต่อ',
    },
  );
}
