'use client';

import { useCallback, useEffect, useState } from 'react';
import { listOptions } from '@/services/evaluatorAssignmentService';
import type { AssignmentFormOptionDto } from '@/models';

export function useAssignmentForms() {
  const [forms, setForms] = useState<AssignmentFormOptionDto[]>([]);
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
    listOptions().then((items) => {
      if (active) setForms(items);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  return { forms, loading, error, retry };
}
