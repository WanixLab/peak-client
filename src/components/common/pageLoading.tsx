'use client';

import * as React from 'react';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';

/**
 * Overlay กลางของระบบสำหรับงานที่ผู้ใช้ต้องรอ เช่น เพิ่ม ลบ แก้ไข นำเข้า
 * กันไม่ให้กดอย่างอื่นระหว่างรอผล
 *
 * เรียกได้จากทุกที่หลัง `<PageLoadingHost />` ถูก mount (อยู่ใน Providers แล้ว)
 *
 * @example
 * await pageLoading.run(() => dispatch(deleteCourse(id)).unwrap(), PAGE_LOADING.remove);
 */
export interface PageLoadingMessage {
  title?: string;
  description?: string;
}

export const PAGE_LOADING = {
  save: { title: 'กำลังบันทึกข้อมูล', description: 'กรุณารอสักครู่ ระบบกำลังบันทึกการเปลี่ยนแปลง' },
  create: { title: 'กำลังเพิ่มข้อมูล', description: 'กรุณารอสักครู่ ระบบกำลังบันทึกรายการใหม่' },
  remove: { title: 'กำลังลบข้อมูล', description: 'กรุณารอสักครู่ ระบบกำลังลบรายการ' },
  status: { title: 'กำลังเปลี่ยนสถานะ', description: 'กรุณารอสักครู่ ระบบกำลังอัปเดตสถานะ' },
  import: { title: 'กำลังนำเข้าข้อมูล', description: 'กรุณารอสักครู่ ระบบกำลังตรวจสอบและบันทึกข้อมูล' },
  submit: { title: 'กำลังส่งข้อมูล', description: 'กรุณารอสักครู่ ระบบกำลังส่งข้อมูลของคุณ' },
} satisfies Record<string, PageLoadingMessage>;

type Task = Required<PageLoadingMessage> & { id: number };

let tasks: Task[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => tasks;
const EMPTY: Task[] = [];
const serverSnapshot = () => EMPTY;

function start(message: PageLoadingMessage = PAGE_LOADING.save): () => void {
  const id = nextId++;
  tasks = [...tasks, { id, title: message.title ?? PAGE_LOADING.save.title, description: message.description ?? PAGE_LOADING.save.description }];
  emit();
  let done = false;
  return () => {
    if (done) return;
    done = true;
    tasks = tasks.filter((task) => task.id !== id);
    emit();
  };
}

export const pageLoading = {
  /** เปิด overlay แล้วคืนฟังก์ชันปิด ใช้เมื่อครอบด้วย run ไม่สะดวก */
  start,
  /** รันงานพร้อม overlay ปิดให้เองเมื่อสำเร็จหรือ error (error ยังโยนต่อตามเดิม) */
  async run<T>(task: () => Promise<T>, message?: PageLoadingMessage): Promise<T> {
    const stop = start(message);
    try {
      return await task();
    } finally {
      stop();
    }
  },
};

/** ตัวแสดง overlay กลาง mount ครั้งเดียวใน Providers */
export function PageLoadingHost() {
  const current = React.useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const top = current[current.length - 1];
  return (
    <PageLoadingOverlay
      open={Boolean(top)}
      title={top?.title}
      description={top?.description}
      testId="page-loading-overlay"
    />
  );
}
