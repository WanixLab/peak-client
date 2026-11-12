'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, Stack, Typography } from '@mui/material';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import type { FormVersionReadinessDto, FormVersionReadinessIssueDto } from '@/models';
import { checkFormVersionReadiness } from '@/services/formManagementService';
import { ACCENT } from '@/theme/accents';
import { isBlockingIssue, issueLabel, issueTarget } from './readinessIssues';

/**
 * Readiness of one draft version (`GET /form-builder/versions/:id/readiness`).
 * `refreshKey` — bump it after anything that can change readiness (a rubric
 * save, a failed publish) to check again. `versionId = null` skips the check.
 */
export function useVersionReadiness(versionId: string | null, refreshKey: number) {
  const [readiness, setReadiness] = React.useState<FormVersionReadinessDto | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (!versionId) return;
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    checkFormVersionReadiness(versionId)
      .then((result) => {
        if (!active) return;
        setReadiness(result);
        setError('');
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : String(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [versionId, refreshKey]);

  const current = readiness?.form_version_id === versionId ? readiness : null;
  const issues = current?.issues ?? [];
  return {
    loading: Boolean(versionId) && (loading || (!current && !error)),
    error,
    ready: Boolean(current?.is_ready),
    blocking: issues.filter(isBlockingIssue),
    warnings: issues.filter((issue) => !isBlockingIssue(issue)),
  };
}

/** Every readiness issue with a link to where it is fixed — errors first. */
export function ReadinessIssueList({ issues, builderHref, onOpenRubric }: {
  issues: FormVersionReadinessIssueDto[];
  builderHref: string;
  onOpenRubric: () => void;
}) {
  const ordered = [...issues].sort((a, b) => Number(isBlockingIssue(b)) - Number(isBlockingIssue(a)));
  if (!ordered.length) {
    return <Typography variant="body2" color="text.secondary">ไม่พบปัญหา พร้อมเผยแพร่</Typography>;
  }
  return (
    <Stack spacing={1.25}>
      {ordered.map((issue, index) => {
        const blocking = isBlockingIssue(issue);
        return (
          <Stack key={`${issue.code}-${issue.path}-${index}`} data-testid="form-readiness-issue" direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
            <Chip size="sm" variant="soft" color={blocking ? ACCENT.red : ACCENT.amber} label={blocking ? 'ต้องแก้' : 'คำเตือน'} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{issueLabel(issue)}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{issue.message}</Typography>
            </Box>
            {issueTarget(issue) === 'rubric'
              ? <Button variant="ghost" size="sm" color={ACCENT.violet} data-testid="form-readiness-open-rubric-button" onClick={onOpenRubric}>ไปที่ Rubric</Button>
              : <Box component={Link} href={builderHref} sx={{ textDecoration: 'none' }}><Button variant="ghost" size="sm" color={ACCENT.blue} data-testid="form-readiness-open-builder-button">ไปที่ Builder</Button></Box>}
          </Stack>
        );
      })}
    </Stack>
  );
}
