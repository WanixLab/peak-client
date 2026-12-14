'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import * as React from 'react';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import * as lifecycle from '@/services/assignmentLifecycleService';
import type { AssignmentProgressDto } from '@/models/lifecycle.model';
import { alert } from '@/components/alert/AlertProvider';
import { formatIsoDateTime } from '@/utils/dateTime';
import InlineAlert from '@/components/common/InlineAlert';
import { useParams, useRouter } from 'next/navigation';
import { Box, Stack, Tabs, Tab } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AssignmentIndIcon from '@mui/icons-material/AssignmentIndOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import { HeaderAction, HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import SlideshowRoundedIcon from '@mui/icons-material/SlideshowRounded';
import AssignmentDetail from '@/components/assignment/AssignmentDetail';
import AssignmentPresentation from '@/components/assignment/AssignmentPresentation';
import SeriesScoresDialog from '@/components/assignment/SeriesScoresDialog';
import AssignmentResultsDialog from '@/components/assignment/AssignmentResultsDialog';
import AssignmentLifecycleDialog from '@/components/assignment/AssignmentLifecycleDialog';
import { useAssignment } from '@/components/assignment/useAssignment';
import { usePagePermission } from '@/components/layout/PagePermission';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { ACCENT } from '@/theme/accents';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';

export default function ViewAssignmentPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { assignment, loading, error, reload } = useAssignment(params.id);
  const { canManage } = usePagePermission('/evaluation/assignment');
  const [progress, setProgress] = React.useState<AssignmentProgressDto | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [revision, setRevision] = React.useState(0);
  React.useEffect(() => {
    let active = true;
    lifecycle.getProgress(params.id).then((value) => { if (active) setProgress(value); }).catch(() => {});
    return () => { active = false; };
  }, [params.id, revision]);
  const changeStage = async (kind: 'close' | 'reopen' | 'release' | 'unrelease') => {
    const labels = { close: 'ปิดรับการประเมินและล็อกคะแนน', reopen: 'เปิดรับการประเมินอีกครั้ง', release: 'ประกาศผลคะแนน', unrelease: 'ยกเลิกการประกาศผล' };
    const buttonLabels = { close: 'ปิดรับ', reopen: 'เปิดรับ', release: 'ประกาศผล', unrelease: 'ยกเลิกผล' };
    const messages = {
      close: progress?.summary.pending ? `ยังค้างส่ง ${progress.summary.pending} รายการ หลังปิดจะส่งหรือแก้คะแนนไม่ได้` : 'ส่งครบแล้ว หลังปิดรับการประเมินจะส่งหรือแก้คะแนนไม่ได้',
      reopen: 'ผู้ประเมินจะกลับมาส่งและแก้ไขได้ตามกำหนดเวลา',
      release: 'ผู้ถูกประเมินจะเห็นคะแนนและได้รับแจ้งเตือนทางระบบและอีเมล',
      unrelease: 'ผู้ถูกประเมินจะไม่เห็นคะแนนจนกว่าจะประกาศผลอีกครั้ง',
    };
    if (!canManage || busy || !await alert.confirm(`${labels[kind]}?`, messages[kind], {
      icon: kind === 'close' || kind === 'unrelease' ? 'warning' : 'success',
      danger: kind === 'unrelease', confirmText: buttonLabels[kind], cancelText: 'ยกเลิก',
    })) return;
    setBusy(true);
    try { await lifecycle[kind](params.id); setProgress(await lifecycle.getProgress(params.id)); setRevision((value) => value + 1); await alert.success(`${labels[kind]}แล้ว`); }
    catch (error) { await alert.error('ดำเนินการไม่สำเร็จ', error instanceof Error ? error.message : 'เกิดข้อผิดพลาด'); }
    finally { setBusy(false); }
  };
  const [tab, setTab] = React.useState('details');
  // โหมดขึ้นจอ: เลือกผู้ถูกประเมินก่อน แล้วหน้านั้นโหลดข้อมูลของตัวเอง
  const [presenting, setPresenting] = React.useState(false);
  const closePresentation = React.useCallback(() => setPresenting(false), []);
  const present = () => {
    setPresenting(true);
    // เบราว์เซอร์ไม่อนุญาต/ไม่รองรับเต็มจอ ก็ยังแสดงเต็มหน้าต่างได้
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  useBreadcrumbLabel(params.id, assignment?.title);

  const back = () => router.push('/evaluation/assignment');

  if (loading && !assignment) return <PageSkeleton variant="detail" kpis={4} />;

  if (!assignment) {
    return (
      <Stack spacing={3}>
        <PageHeader eyebrow="การประเมิน" icon={AssignmentIndIcon} title="รายละเอียดการมอบหมายงานประเมิน" description="ข้อมูลงาน ความคืบหน้า ผู้ประเมิน และผู้ถูกประเมิน" />
        {error ? (
          <LoadErrorState panel message={error} title="โหลดการมอบหมายไม่สำเร็จ" onRetry={reload} testId="assignment-detail-load-error" />
        ) : (
        <EmptyState
            panel
            icon={SearchOffRoundedIcon}
            title={<span data-testid="assignment-detail-not-found-message">ไม่พบการมอบหมายที่ต้องการดู</span>}
            description="อาจถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง"
            actions={
            <Button variant="soft" color={ACCENT.violet} startIcon={ArrowBackIcon} data-testid="assignment-detail-back-button" onClick={back}>
              กลับไปหน้ารายการ
            </Button>
            }
          />
        )}
      </Stack>
    );
  }


  return (
    <Stack spacing={3}>
      <PageHeader
        testId="assignment-detail"
        title="รายละเอียดการมอบหมายงานประเมิน"
        eyebrow="การประเมิน"
        icon={AssignmentIndIcon}
        gradientTo={ACCENT.blue}
        description="ข้อมูลงาน ความคืบหน้า ผู้ประเมิน และผู้ถูกประเมิน"
        actions={
          <HeaderActionGroup>
            <HeaderAction
              intent="preview"
              icon={SlideshowRoundedIcon}
              disabled={!assignment.submitted_count}
              title={assignment.submitted_count ? undefined : 'ยังไม่มีผู้ประเมินส่งการประเมิน'}
              testId="assignment-detail-present-button"
              onClick={present}
            >
              แสดงผล
            </HeaderAction>
            {canManage && progress && <>
              {!progress.closed_at && <HeaderAction intent="close" icon={LockOutlinedIcon} disabled={busy} testId="assignment-detail-close-button" onClick={() => void changeStage('close')}>ปิดรับการประเมิน</HeaderAction>}
              {progress.closed_at && !progress.results_released_at && <>
                <HeaderAction intent="restore" icon={LockOutlinedIcon} disabled={busy} testId="assignment-detail-reopen-button" onClick={() => void changeStage('reopen')}>เปิดรับอีกครั้ง</HeaderAction>
                <HeaderAction intent="publish" icon={CampaignOutlinedIcon} disabled={busy} testId="assignment-detail-release-button" onClick={() => void changeStage('release')}>ประกาศผล</HeaderAction>
              </>}
              {progress.results_released_at && <HeaderAction intent="unpublish" icon={VisibilityOffOutlinedIcon} disabled={busy} testId="assignment-detail-unrelease-button" onClick={() => void changeStage('unrelease')}>ยกเลิกประกาศผล</HeaderAction>}
            </>}
            {canManage && (
              <HeaderAction intent="edit" icon={EditOutlinedIcon} testId="assignment-detail-edit-button" onClick={() => router.push(`/evaluation/assignment/edit/${encodeURIComponent(assignment.id)}`)}>
                แก้ไข
              </HeaderAction>
            )}
            <HeaderBackAction label="กลับหน้ารายการ" onClick={back} testId="assignment-detail-back-button" />
          </HeaderActionGroup>
        }
      />
      <Tabs value={tab} onChange={(_, value: string) => setTab(value)} variant="scrollable" scrollButtons="auto" aria-label="รายละเอียดงานประเมิน" sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab value="details" label="รายละเอียด" data-testid="assignment-detail-details-tab" id="assignment-tab-details" aria-controls="assignment-panel-details" />
        <Tab value="results" label="ผลคะแนน" data-testid="assignment-detail-results-tab" id="assignment-tab-results" aria-controls="assignment-panel-results" />
        {assignment.series && <Tab value="series" label="คะแนนรวมทุกครั้ง" data-testid="assignment-detail-series-tab" id="assignment-tab-series" aria-controls="assignment-panel-series" />}
        <Tab value="manage" label="ติดตามการประเมิน" data-testid="assignment-detail-manage-tab" id="assignment-tab-manage" aria-controls="assignment-panel-manage" />
      </Tabs>
      <Box role="tabpanel" id={`assignment-panel-${tab}`} aria-labelledby={`assignment-tab-${tab}`} sx={{ minWidth: 0 }}>
        {tab === 'details' && <AssignmentDetail a={assignment} />}
        {tab === 'results' && <Stack spacing={3}>
          {progress && <InlineAlert severity={progress.results_released_at ? 'success' : 'info'}>{progress.results_released_at ? `ประกาศผลเมื่อ ${formatIsoDateTime(progress.results_released_at)} โดย ${progress.results_released_by ?? '-'} ผู้ถูกประเมินเห็นคะแนนได้แล้ว` : 'ยังไม่ได้ประกาศผล ผู้ถูกประเมินยังไม่เห็นคะแนน'}</InlineAlert>}
          <AssignmentResultsDialog key={revision} embedded a={assignment} onClose={() => setTab('details')} />
        </Stack>}
        {tab === 'manage' && <AssignmentLifecycleDialog key={revision} embedded a={assignment} canManage={canManage} onClose={() => setTab('details')} />}
        {tab === 'series' && assignment.series && <SeriesScoresDialog embedded seriesId={assignment.series.id} onClose={() => setTab('details')} />}
      </Box>
      {presenting && <AssignmentPresentation assignmentId={assignment.id} title={assignment.title} onClose={closePresentation} />}
    </Stack>
  );
}
