'use client';

import { useEffect, useState } from 'react';
import { listCandidates } from '@/services/evaluatorAssignmentService';
import type { AssignmentCandidatesDto } from '@/models';

const EMPTY: AssignmentCandidatesDto = { evaluators: [], targets: [] };

export function useAssignmentCandidates(courseId: string | null) {
  const [loaded, setLoaded] = useState<{ courseId: string; candidates: AssignmentCandidatesDto; error: boolean } | null>(null);

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    listCandidates(courseId).then((candidates) => {
      if (active) setLoaded({ courseId, candidates, error: false });
    }).catch(() => {
      if (active) setLoaded({ courseId, candidates: EMPTY, error: true });
    });
    return () => { active = false; };
  }, [courseId]);

  const current = loaded && loaded.courseId === courseId ? loaded : null;
  return {
    candidates: current?.candidates ?? EMPTY,
    loading: Boolean(courseId) && !current,
    error: current?.error ?? false,
  };
}
