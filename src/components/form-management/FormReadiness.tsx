'use client';

import * as React from 'react';
import Link from 'next/link';
import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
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
  onOpenRubric: (rubricId?: string) => void;
}) {
  const ordered = [...issues].sort((a, b) => Number(isBlockingIssue(b)) - Number(isBlockingIssue(a)));
  if (!ordered.length) {
    return <Typography variant="body2" color="text.secondary">ไม่พบปัญหา พร้อมเผยแพร่</Typography>;
  }
  return (
    <Stack spacing={0.5} sx={{ mx: -1.5 }}>
      {ordered.map((issue, index) => {
        const blocking = isBlockingIssue(issue);
        const toRubric = issueTarget(issue) === 'rubric';
        const target = toRubric ? 'ไปที่ Rubric' : 'ไปที่ Builder';
        const color = toRubric ? ACCENT.violet : ACCENT.blue;
        // Paths look like `rubrics.<id>.criteria…` or `fields.<id>.options`.
        const [scope, itemId] = issue.path.split('.');
        const fieldId = scope === 'fields' ? itemId : undefined;
        const linkProps = toRubric
          ? { onClick: () => onOpenRubric(scope === 'rubrics' ? itemId : undefined) }
          : { component: Link, href: fieldId ? `${builderHref}${builderHref.includes('?') ? '&' : '?'}fieldId=${encodeURIComponent(fieldId)}` : builderHref };
        return (
          <ButtonBase
            key={`${issue.code}-${issue.path}-${index}`}
            {...linkProps}
            aria-label={`${issueLabel(issue)} ${target}`}
            data-testid={toRubric ? 'form-readiness-open-rubric-button' : 'form-readiness-open-builder-button'}
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'center' },
              gap: 1,
              width: '100%',
              px: 1.5,
              py: 1,
              textAlign: 'left',
              borderRadius: 1.5,
              transition: 'background-color .12s ease',
              '&:hover, &.Mui-focusVisible': {
                bgcolor: 'action.hover',
                '& .readiness-arrow': { color, transform: 'translateX(2px)' },
              },
            }}
          >
            <Box data-testid="form-readiness-issue" sx={{ display: 'contents' }}>
              <Chip size="sm" variant="soft" color={blocking ? ACCENT.red : ACCENT.amber} label={blocking ? 'ต้องแก้' : 'คำเตือน'} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>{issueLabel(issue)}</Typography>
                <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{issue.message}</Typography>
              </Box>
            </Box>
            <ChevronRightRoundedIcon className="readiness-arrow" sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.disabled', transition: 'transform .12s ease, color .12s ease' }} />
          </ButtonBase>
        );
      })}
    </Stack>
  );
}
