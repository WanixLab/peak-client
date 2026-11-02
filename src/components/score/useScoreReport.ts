'use client';

import * as React from 'react';
import type { ReportAssignmentDto } from '@/models';
import { getReport, type ScoreReportScope } from '@/services/scoreReportService';
import { errorMessage } from '@/utils/errorMessage';

/**
 * Last report per scope, kept in memory until the browser reloads the app.
 * Coming back to a page shows it straight away while a fresh copy loads behind it.
 */
const lastReport = new Map<ScoreReportScope, { assignments: ReportAssignmentDto[]; generatedAt: Date }>();

/** Load the score report for a page; `reload()` fetches it again (e.g. a refresh button). */
export function useScoreReport(scope: ScoreReportScope) {
  const cached = lastReport.get(scope);
  const [assignments, setAssignments] = React.useState<ReportAssignmentDto[]>(cached?.assignments ?? []);
  const [generatedAt, setGeneratedAt] = React.useState<Date | null>(cached?.generatedAt ?? null);
  const [ready, setReady] = React.useState(Boolean(cached));
  const [loading, setLoading] = React.useState(!cached);
  const [error, setError] = React.useState('');
  const [version, setVersion] = React.useState(0);

  React.useEffect(() => {
    let active = true;
    getReport(scope)
      .then((data) => {
        const report = { assignments: data.assignments, generatedAt: new Date(data.generated_at) };
        lastReport.set(scope, report);
        if (!active) return;
        setAssignments(report.assignments);
        setGeneratedAt(report.generatedAt);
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
