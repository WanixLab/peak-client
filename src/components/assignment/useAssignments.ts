'use client';

import { useCallback, useEffect, useState } from 'react';
import { list } from '@/services/evaluatorAssignmentService';
import type { EvaluatorAssignmentDto } from '@/models';

export function useAssignments() {
  const [assignments, setAssignments] = useState<EvaluatorAssignmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const retry = useCallback(() => {
    setLoading(true);
    setError(false);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    list().then((items) => {
      if (active) setAssignments(items);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  return { assignments, setAssignments, loading, error, retry };
}
