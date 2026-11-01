'use client';

import * as React from 'react';
import { listMine, saveResponse } from '@/services/myEvaluationService';
import { canResubmit, scheduleOf, type EvaluationTask } from '@/data/myEvaluations';
import type { MyEvaluationFormVersionDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { toEvaluationTask, toLevelScores, toResponseValues } from './myEvaluationAdapter';

/** งานประเมินของผู้ใช้ที่ login อยู่ (ผู้ดูแลระบบเห็นทุกงาน) — โหลดจาก API และบันทึกร่าง / ส่งกลับไปที่ API */
export function useMyEvaluations() {
  const [tasks, setTasks] = React.useState<EvaluationTask[]>([]);
  const [versions, setVersions] = React.useState<Map<string, MyEvaluationFormVersionDto>>(() => new Map());
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState('');
  const [now, setNow] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    listMine().then((data) => {
      if (!active) return;
      const byId = new Map(data.form_versions.map((version) => [version.id, version]));
      setVersions(byId);
      setTasks(data.tasks.map((task) => toEvaluationTask(task, byId)).filter((task): task is EvaluationTask => task !== null));
      setError('');
    }).catch((err: unknown) => {
      if (active) setError(errorMessage(err, 'โหลดงานประเมินไม่สำเร็จ'));
    }).finally(() => {
      if (!active) return;
      setNow(Date.now());
      setReady(true);
    });
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  /** บันทึกร่าง (submit=false) หรือส่งการประเมิน — คืนคำตอบล่าสุดจาก server */
  const save = async (id: string, answers: Record<string, unknown>, submit: boolean, levelScores: Record<string, string> = {}) => {
    const task = tasks.find((item) => item.id === id);
    const editable = task && task.is_mine && scheduleOf(task, Date.now()) === 'open'
      && (!task.response.submitted_at || canResubmit(task, Date.now()));
    if (!task || !editable) {
      throw new Error('งานนี้ไม่เปิดให้แก้ไขแล้ว กรุณากลับไปตรวจสอบรายการ');
    }
    const saved = await saveResponse(id, {
      values: toResponseValues(task.assignment.form_version.draft, answers),
      // ส่งเฉพาะงานที่ให้คะแนนแบบเลือกระดับ — งานอื่นไม่ต้องส่ง server ใช้ค่าเดิม
      ...(task.level_criteria.length ? { level_scores: toLevelScores(task, levelScores) } : {}),
      submit,
    });
    const updated = toEvaluationTask(saved, versions);
    if (!updated) throw new Error('บันทึกแล้ว แต่โหลดแบบประเมินใหม่ไม่สำเร็จ กรุณารีเฟรชหน้า');
    setTasks((current) => current.map((item) => item.id === id ? updated : item));
    return updated.response;
  };

  return { tasks, ready, now, error, save };
}
