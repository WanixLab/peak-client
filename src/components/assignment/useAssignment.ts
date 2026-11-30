'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/services/apiClient';
import { errorMessage } from '@/utils/errorMessage';
import { get } from '@/services/evaluatorAssignmentService';
import type { EvaluatorAssignmentDto } from '@/models';

/** โหลดการมอบหมาย 1 รายการสำหรับหน้าแก้ไข — `assignment` เป็น null เมื่อไม่พบ */
export function useAssignment(id: string) {
  const [loaded, setLoaded] = useState<{ id: string; assignment: EvaluatorAssignmentDto | null; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    get(id).then((assignment) => {
      if (active) setLoaded({ id, assignment });
    }).catch((err: unknown) => {
      // 404 = not found (empty state); anything else is a failed load (retry state)
      const notFound = err instanceof ApiError && err.status === 404;
      if (active) setLoaded({ id, assignment: null, error: notFound ? undefined : errorMessage(err, 'โหลดการมอบหมายไม่สำเร็จ') });
    });
    return () => { active = false; };
  }, [id, attempt]);

  const current = loaded && loaded.id === id ? loaded : null;
  return {
    assignment: current?.assignment ?? null,
    loading: !current,
    error: current?.error ?? '',
    reload: useCallback(() => { setLoaded(null); setAttempt((n) => n + 1); }, []),
  };
}
