'use client';

import * as React from 'react';
import { getMine, listMine, listMinePage, saveResponse, type MyEvaluationsPageDto, type MyEvaluationsPageQuery } from '@/services/myEvaluationService';
import { canResubmit, scheduleOf, type EvaluationTask } from '@/data/myEvaluations';
import type { MyEvaluationFormVersionDto, MyEvaluationsDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { ApiError } from '@/services/apiClient';
import { toEvaluationTask, toLevelScores, toResponseValues } from './myEvaluationAdapter';

export const toTasks = (data: MyEvaluationsDto) => {
  const versions = new Map(data.form_versions.map((version) => [version.id, version]));
  const tasks = data.tasks.map((task) => toEvaluationTask(task, versions)).filter((task): task is EvaluationTask => task !== null);
  return { tasks, versions };
};

/** เวลาปัจจุบันที่อัปเดตทุก 30 วินาที (0 ก่อน mount) */
function useNow() {
  const [now, setNow] = React.useState(0);
  React.useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 30_000);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
  return now;
}

/** บันทึกร่าง (submit=false) หรือส่งการประเมิน — คืนงานที่อัปเดตจาก server */
async function saveTask(
  task: EvaluationTask | undefined,
  versions: Map<string, MyEvaluationFormVersionDto>,
  answers: Record<string, unknown>,
  submit: boolean,
  levelScores: Record<string, string>,
) {
  const editable = task && task.is_mine && scheduleOf(task, Date.now()) === 'open'
    && (!task.response.submitted_at || canResubmit(task, Date.now()));
  if (!task || !editable) {
    throw new Error('งานนี้ไม่เปิดให้แก้ไขแล้ว กรุณากลับไปตรวจสอบรายการ');
  }
  const saved = await saveResponse(task.id, {
    values: toResponseValues(task.assignment.form_version.draft, answers),
    // ส่งเฉพาะงานที่ให้คะแนนแบบเลือกระดับ — งานอื่นไม่ต้องส่ง server ใช้ค่าเดิม
    ...(task.level_criteria.length ? { level_scores: toLevelScores(task, levelScores) } : {}),
    submit,
  });
  const updated = toEvaluationTask(saved, versions);
  if (!updated) throw new Error('บันทึกแล้ว แต่โหลดแบบประเมินใหม่ไม่สำเร็จ กรุณารีเฟรชหน้า');
  return updated;
}

/** ทุกงานของผู้ใช้ — ใช้กับหน้าแรกที่สรุปภาพรวมเท่านั้น (หน้ารายการใช้ useMyEvaluationsPage) */
export function useMyEvaluations() {
  const [tasks, setTasks] = React.useState<EvaluationTask[]>([]);
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState('');
  const [attempt, setAttempt] = React.useState(0);
  const now = useNow();

  React.useEffect(() => {
    let active = true;
    listMine().then((data) => {
      if (!active) return;
      setTasks(toTasks(data).tasks);
      setError('');
    }).catch((err: unknown) => {
      if (active) setError(errorMessage(err, 'โหลดงานประเมินไม่สำเร็จ'));
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const reload = React.useCallback(() => { setError(''); setAttempt((n) => n + 1); }, []);
  return { tasks, ready: ready && now > 0, now, error, reload };
}

/** หน้ารายการ "งานประเมินของฉัน" — ดึงเฉพาะหน้าที่แสดง ตัวกรอง/เรียงทำที่ server */
export function useMyEvaluationsPage(query: MyEvaluationsPageQuery) {
  const now = useNow();
  const requestKey = JSON.stringify(query);
  const [loaded, setLoaded] = React.useState<{ key: string; data?: MyEvaluationsPageDto; tasks: EvaluationTask[]; error: string } | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    listMinePage(JSON.parse(requestKey) as MyEvaluationsPageQuery).then((data) => {
      if (active) setLoaded({ key: requestKey, data, tasks: toTasks(data).tasks, error: '' });
    }).catch((err: unknown) => {
      if (active) {
        setLoaded((current) => ({
          key: requestKey,
          data: current?.data,
          tasks: current?.tasks ?? [],
          error: errorMessage(err, 'โหลดงานประเมินไม่สำเร็จ'),
        }));
      }
    });
    return () => { active = false; };
  }, [requestKey, attempt]);

  return {
    reload: React.useCallback(() => setAttempt((n) => n + 1), []),
    tasks: loaded?.tasks ?? [],
    total: loaded?.data?.total_count ?? 0,
    summary: loaded?.data?.summary ?? { all: 0, pending: 0, draft: 0, submitted: 0 },
    filterOptions: loaded?.data?.filter_options ?? { evaluation_types: [], courses: [] },
    canSeeAll: loaded?.data?.can_see_all ?? false,
    /** โหลดหน้าแรกเสร็จแล้ว (ใช้แสดง PageSkeleton ก่อนหน้านั้น) */
    ready: loaded !== null && now > 0,
    loading: loaded?.key !== requestKey,
    now,
    error: loaded?.error ?? '',
  };
}

/** หน้าทำแบบประเมิน — งานเดียว */
export function useMyEvaluation(id: string) {
  const [state, setState] = React.useState<{ id: string; task?: EvaluationTask; versions: Map<string, MyEvaluationFormVersionDto>; error: string } | null>(null);
  const now = useNow();

  React.useEffect(() => {
    let active = true;
    getMine(id).then((data) => {
      if (!active) return;
      const { tasks, versions } = toTasks(data);
      setState({ id, task: tasks[0], versions, error: '' });
    }).catch((err: unknown) => {
      if (!active) return;
      // 404 = งานถูกยกเลิก / ไม่ใช่งานของเรา → ให้หน้าแสดง "ไม่พบงานประเมินนี้" แทนกล่องโหลดไม่สำเร็จ
      const notFound = err instanceof ApiError && err.status === 404;
      setState({ id, versions: new Map(), error: notFound ? '' : errorMessage(err, 'โหลดงานประเมินไม่สำเร็จ') });
    });
    return () => { active = false; };
  }, [id]);

  const current = state?.id === id ? state : null;
  const save = async (taskId: string, answers: Record<string, unknown>, submit: boolean, levelScores: Record<string, string> = {}) => {
    const updated = await saveTask(current?.task?.id === taskId ? current.task : undefined, current?.versions ?? new Map(), answers, submit, levelScores);
    setState((previous) => (previous ? { ...previous, task: updated } : previous));
    return updated.response;
  };

  return { task: current?.task, ready: current !== null && now > 0, now, error: current?.error ?? '', save };
}
