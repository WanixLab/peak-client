'use client';

import * as React from 'react';
import type { ReportAssignmentDto } from '@/models';
import { getReport, type ScoreReportScope } from '@/services/scoreReportService';
import { errorMessage } from '@/utils/errorMessage';

/** Load the score report for a page; `reload()` fetches it again (e.g. a refresh button). */
export function useScoreReport(scope: ScoreReportScope) {
  const [assignments, setAssignments] = React.useState<ReportAssignmentDto[]>([]);
  const [generatedAt, setGeneratedAt] = React.useState<Date | null>(null);
  const [ready, setReady] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    getReport(scope)
      .then((data) => {
        if (!active) return;
        setAssignments(data.assignments);
        setGeneratedAt(new Date(data.generated_at));
        setError('');
      })
      .catch((err: unknown) => {
        if (active) setError(errorMessage(err, 'โหลดผลการประเมินไม่สำเร็จ'));
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [scope, version]);

  const reload = React.useCallback(() => {
    setLoading(true);
    setVersion((current) => current + 1);
  }, []);

  return { assignments, generatedAt, ready, loading, error, reload };
}
