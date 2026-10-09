'use client';

import { useCallback, useEffect, useState } from 'react';
import { listCourses, type CourseOption } from '@/services/courseService';

export function useAssignmentCourses() {
  const [courses, setCourses] = useState<CourseOption[]>([]);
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
    listCourses().then((items) => {
      if (active) setCourses(items);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [revision]);

  return { courses, loading, error, retry };
}
