'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert, Box, Card, CardContent, LinearProgress, Stack, Step, StepLabel, Stepper, Typography,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import type { FormVersionReadinessDto, FormVersionReadinessIssueDto, RubricDto } from '@/models';
import { checkFormVersionReadiness } from '@/services/formManagementService';
import { listRubrics } from '@/services/scoringRubricService';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { SCORING_MODE_META } from './rubric/rubricConfig';
import { isBlockingIssue, issueLabel, issueTarget } from './readinessIssues';

const STEPS = ['สร้างคำถาม', 'ตั้งค่า Rubric และคะแนน', 'ตรวจความพร้อม', 'เผยแพร่'];

/**
 * The checklist that walks a draft version from questions to a published,
 * scorable form without leaving the form detail page: each readiness issue
 * links to where it is fixed (Builder, or the Rubric tab), and publishing is
 * offered once nothing blocks it.
 *
 * `refreshKey` — bump it after anything that can change readiness (a rubric
 * save in the Rubric tab) to re-check.
 */
export default function FormSetupPanel({ formId, versionId, versionNo, returnQuery = '', rubrics: knownRubrics, rubricsPending = false, refreshKey, publishing, onPublish, onOpenRubric }: {
  formId: string;
  versionId: string;
  versionNo: number;
  /** `&returnTo=…` carried into the Builder link. */
  returnQuery?: string;
  /** The draft's rubrics when the host already has them — skips a request. */
  rubrics?: Array<Pick<RubricDto, 'id' | 'name' | 'scoring_mode'>>;
  /** The host is still loading the version that will carry the rubrics — wait instead of fetching. */
  rubricsPending?: boolean;
  refreshKey: number;
  publishing: boolean;
  onPublish: () => void;
  onOpenRubric: () => void;
}) {
  const [readiness, setReadiness] = React.useState<FormVersionReadinessDto | null>(null);
  const [fetchedRubrics, setFetchedRubrics] = React.useState<Array<Pick<RubricDto, 'id' | 'name' | 'scoring_mode'>>>([]);
  const rubrics = knownRubrics ?? fetchedRubrics;
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');
  const [reload, setReload] = React.useState(0);
  const [showWarnings, setShowWarnings] = React.useState(false);

  React.useEffect(() => {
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
  }, [versionId, refreshKey, reload]);

  // Only when the host cannot supply the rubrics (it shows another version).
  const fetchRubrics = !knownRubrics && !rubricsPending;
  React.useEffect(() => {
    if (!fetchRubrics) return;
    let active = true;
    listRubrics(versionId)
      .then((result) => { if (active) setFetchedRubrics(result); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [versionId, fetchRubrics, refreshKey]);

  const issues = readiness?.issues ?? [];
  const builderErrors = issues.filter((issue) => isBlockingIssue(issue) && issueTarget(issue) === 'builder');
  const rubricErrors = issues.filter((issue) => isBlockingIssue(issue) && issueTarget(issue) === 'rubric');
  const ready = Boolean(readiness?.is_ready);
  const done = [
    !builderErrors.length,
    rubrics.length > 0 && !rubricErrors.length,
    ready,
    false,
  ];
  const activeStep = done.findIndex((value) => !value);
  const blockingIssues = issues.filter(isBlockingIssue);
  const warningIssues = issues.filter((issue) => !isBlockingIssue(issue));
  const renderIssue = (issue: FormVersionReadinessIssueDto, index: number) => {
    const blocking = isBlockingIssue(issue);
    return (
      <Stack key={`${issue.code}-${issue.path}-${index}`} direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ alignItems: { sm: 'center' } }}>
        <Chip size="sm" variant="soft" color={blocking ? ACCENT.red : ACCENT.amber} label={blocking ? 'ต้องแก้' : 'คำเตือน'} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>{issueLabel(issue)}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{issue.message}</Typography>
        </Box>
        {issueTarget(issue) === 'rubric'
          ? <Button variant="ghost" size="sm" color={ACCENT.violet} onClick={onOpenRubric}>ไปที่ Rubric</Button>
          : <Box component={Link} href={builderHref} sx={{ textDecoration: 'none' }}><Button variant="ghost" size="sm" color={ACCENT.blue}>ไปที่ Builder</Button></Box>}
      </Stack>
    );
  };
  const builderHref = `/form-management/builder/edit/${formId}?versionId=${versionId}${returnQuery}`;

  return (
    <Card sx={softCard}>
      {loading && <LinearProgress />}
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>เตรียมฉบับร่าง v{versionNo} ให้พร้อมใช้งาน</Typography>
            <Typography variant="body2" color="text.secondary">ทำครบทุกขั้นในหน้านี้ แล้วกดเผยแพร่เพื่อนำไปสร้างงานประเมิน</Typography>
          </Box>
          <Button variant="ghost" size="sm" startIcon={RefreshRoundedIcon} onClick={() => setReload((value) => value + 1)} disabled={loading}>ตรวจอีกครั้ง</Button>
        </Stack>

        <Stepper activeStep={activeStep === -1 ? STEPS.length : activeStep} alternativeLabel sx={{ mb: 2.5 }}>
          {STEPS.map((label, index) => (
            <Step key={label} completed={done[index]}>
              <StepLabel error={!loading && ((index === 0 && builderErrors.length > 0) || (index === 1 && rubricErrors.length > 0))}>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && <Alert severity="error" sx={{ mb: 2 }}>ตรวจความพร้อมไม่สำเร็จ: {error}</Alert>}

        <Stack spacing={1.5}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
            <Box sx={{ flex: 1, p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>1. คำถามในแบบฟอร์ม</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.25 }}>
                {builderErrors.length ? `ต้องแก้ ${builderErrors.length} ข้อ` : 'โครงสร้างแบบฟอร์มพร้อมแล้ว'}
              </Typography>
              <Box component={Link} href={builderHref} sx={{ textDecoration: 'none' }}>
                <Button variant="soft" size="sm" color={ACCENT.blue} startIcon={EditOutlinedIcon}>แก้ไขคำถาม</Button>
              </Box>
            </Box>
            <Box sx={{ flex: 1, p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>2. Rubric และวิธีให้คะแนน</Typography>
              <Stack direction="row" sx={{ gap: 0.75, flexWrap: 'wrap', my: 0.75 }}>
                {rubrics.length
                  ? rubrics.map((rubric) => (
                    <Chip key={rubric.id} size="sm" variant="soft" color={rubric.scoring_mode === 'FIELD' ? ACCENT.cyan : ACCENT.violet} label={`${rubric.name} · ${SCORING_MODE_META[rubric.scoring_mode].short}`} />
                  ))
                  : <Typography variant="body2" color="text.secondary">ยังไม่มี Rubric</Typography>}
              </Stack>
              <Button variant="soft" size="sm" color={ACCENT.violet} startIcon={RuleOutlinedIcon} onClick={onOpenRubric}>
                {rubrics.length ? 'ตั้งค่า Rubric' : 'สร้าง Rubric'}
              </Button>
            </Box>
          </Stack>

          {issues.length > 0 && (
            <Box sx={{ p: 1.75, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                3. รายการที่ต้องตรวจ
                {blockingIssues.length > 0 && <Box component="span" sx={{ color: 'error.main', ml: 1 }}>ต้องแก้ {blockingIssues.length}</Box>}
                {warningIssues.length > 0 && <Box component="span" sx={{ color: 'warning.main', ml: 1 }}>คำเตือน {warningIssues.length}</Box>}
              </Typography>
              <Stack spacing={1}>
                {blockingIssues.map((issue, index) => renderIssue(issue, index))}
                {warningIssues.length > 0 && (
                  showWarnings || !blockingIssues.length && warningIssues.length <= 2
                    ? warningIssues.map((issue, index) => renderIssue(issue, index))
                    : <Box><Button variant="ghost" size="sm" color={ACCENT.amber} onClick={() => setShowWarnings(true)}>ดูคำเตือน {warningIssues.length} ข้อ (เผยแพร่ได้)</Button></Box>
                )}
              </Stack>
            </Box>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
            <Typography variant="body2" color={ready ? 'success.main' : 'text.secondary'}>
              {loading ? 'กำลังตรวจความพร้อม…' : ready
                ? issues.length ? 'พร้อมเผยแพร่ (มีคำเตือนที่ควรตรวจ)' : 'พร้อมเผยแพร่แล้ว'
                : 'แก้รายการที่ “ต้องแก้” ให้ครบก่อนเผยแพร่'}
            </Typography>
            <Button variant="solid" color={ACCENT.green} startIcon={RocketLaunchOutlinedIcon} loading={publishing} disabled={loading || !ready} onClick={onPublish}>
              4. เผยแพร่ v{versionNo}
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
