'use client';

import { useEffect, useState } from 'react';
import { get } from '@/services/evaluatorAssignmentService';
import type { EvaluatorAssignmentDto } from '@/models';

/** โหลดการมอบหมาย 1 รายการสำหรับหน้าแก้ไข — `assignment` เป็น null เมื่อไม่พบ */
export function useAssignment(id: string) {
  const [loaded, setLoaded] = useState<{ id: string; assignment: EvaluatorAssignmentDto | null } | null>(null);

  useEffect(() => {
    let active = true;
    get(id).then((assignment) => {
      if (active) setLoaded({ id, assignment });
    }).catch(() => {
      if (active) setLoaded({ id, assignment: null });
    });
    return () => { active = false; };
  }, [id]);

  const current = loaded && loaded.id === id ? loaded : null;
  return { assignment: current?.assignment ?? null, loading: !current };
}
