'use client';

import * as React from 'react';
import { z } from 'zod';
import { useAppSelector } from '@/redux/hooks';
import { createEvaluationPreview, scheduleOf, type EvaluationPreviewTask } from '@/data/myEvaluations';

const responseSchema = z.object({
  attempt_no: z.number().int().positive(),
  submitted_at: z.string().datetime().nullable(),
  saved_at: z.string().datetime().nullable(),
  answers: z.record(z.string(), z.unknown()),
});
const sessionSchema = z.object({
  created_at: z.string().datetime(),
  responses: z.record(z.string(), responseSchema),
});
type PreviewSession = z.infer<typeof sessionSchema>;

function loadSession(key: string): PreviewSession {
  const raw = sessionStorage.getItem(key);
  if (raw) {
    try {
      const result = sessionSchema.safeParse(JSON.parse(raw));
      if (result.success) return result.data;
    } catch { /* An invalid or obsolete preview is safely reinitialized. */ }
  }
  const initial: PreviewSession = { created_at: new Date().toISOString(), responses: {} };
  sessionStorage.setItem(key, JSON.stringify(initial));
  return initial;
}

function tasksFor(session: PreviewSession) {
  return createEvaluationPreview(new Date(session.created_at)).map((task) => ({
    ...task, response: session.responses[task.id] ?? task.response,
  }));
}

/** Tab-scoped, account-scoped preview persistence; never calls the real submission API. */
export function useEvaluationPreview() {
  const userId = useAppSelector((state) => state.auth.user?.id);
  const key = `peak:evaluation-preview:v3:${userId ?? 'unavailable'}`;
  const [state, setState] = React.useState<{ key: string; tasks: EvaluationPreviewTask[] } | null>(null);
  const [error, setError] = React.useState('');
  const [now, setNow] = React.useState(0);

  React.useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      setNow(Date.now());
      try {
        setState({ key, tasks: tasksFor(loadSession(key)) });
        setError('');
      } catch {
        setState({ key, tasks: createEvaluationPreview(new Date()) });
        setError('เบราว์เซอร์ไม่อนุญาตให้เก็บข้อมูลในแท็บ จึงยังบันทึกร่างไม่ได้');
      }
    });
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [key, userId]);

  const save = (id: string, answers: Record<string, unknown>, submit: boolean) => {
    if (!userId) throw new Error('กรุณาเข้าสู่ระบบก่อนบันทึก');
    const session = loadSession(key);
    const tasks = tasksFor(session);
    const task = tasks.find((item) => item.id === id);
    if (!task || task.response.submitted_at || scheduleOf(task, Date.now()) !== 'open') {
      throw new Error('งานนี้ไม่เปิดให้แก้ไขแล้ว กรุณากลับไปตรวจสอบรายการ');
    }
    const timestamp = new Date().toISOString();
    const response = { ...task.response, answers, saved_at: timestamp, submitted_at: submit ? timestamp : null };
    session.responses[id] = response;
    sessionStorage.setItem(key, JSON.stringify(session));
    setState({ key, tasks: tasksFor(session) });
    return response;
  };

  return { tasks: state?.key === key ? state.tasks : [], ready: state?.key === key, now, error, save };
}
