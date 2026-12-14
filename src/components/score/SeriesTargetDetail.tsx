'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Box, Card, Grid, Stack, Typography } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import type { GridColDef } from '@mui/x-data-grid';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import UpdateOutlinedIcon from '@mui/icons-material/UpdateOutlined';
import { SCORE_METHOD_LABEL } from '@/components/assignment/SeriesPicker';
import SeriesRoundsBarChart, { type SeriesRoundBar } from '@/components/charts/SeriesRoundsBarChart';
import Chip from '@/components/common/Chip';
import DataTable, { emptyLastSort, orderColumn } from '@/components/common/DataTable';
import KpiCard from '@/components/common/KpiCard';
import PanelHeading from '@/components/common/PanelHeading';
import UserAvatar from '@/components/common/UserAvatar';
import { fmtScore } from '@/components/score/MyResultCard';
import { LegendDot, RawScore, ScorePill } from '@/components/score/SeriesScoresPanel';
import { cumulativeOf } from '@/components/score/SeriesRoundsCard';
import { RESULT_STATE_META, resultDetailHref, toRows, type ScoreResultRow } from '@/components/score/scoreResultRows';
import { CATEGORY_COLORS, CATEGORY_ICONS, STATUS_META } from '@/config';
import type { SeriesTargetReportDto, SeriesTargetScoreDto } from '@/models';
import { fromReportAssignment } from '@/models/scoreReport.model';
import { ACCENT } from '@/theme/accents';
import { scoreTableSx } from '@/theme/dataGrid';
import { softCard } from '@/theme/surfaces';
import { thaiShortDate } from '@/utils/dateTime';

interface RoundRow {
  round_no: number;
  title: string;
  weight: number | null;
  score: number | null;
  max: number | null;
  percent: number | null;
  /** ต่างจากรอบก่อนหน้าที่มีผล (จุด %) */
  delta: number | null;
  running: number | null;
  passed: boolean | null;
  detail?: ScoreResultRow;
}

interface CriterionCell {
  score: number | null;
  max: number | null;
  percent: number | null;
  /** ถึงเกณฑ์ผ่านของรอบนั้นหรือไม่ (รอบไม่มีเกณฑ์ = null) */
  passed: boolean | null;
}
interface CriterionRow {
  id: string;
  label: string;
  /** คะแนนของหัวข้อนี้ในแต่ละรอบ ตามลำดับ rounds (ไม่มี = รอบนั้นไม่มีหัวข้อนี้) */
  cells: (CriterionCell | undefined)[];
  /** เฉลี่ยเฉพาะรอบที่มีคะแนน */
  average: CriterionCell;
  /** รอบล่าสุดเทียบกับรอบแรกที่มีคะแนน (จุด %) */
  change: number | null;
  changeCaption?: string;
}

const round2 = (value: number) => Math.round(value * 100) / 100;
const percentText = (value: number | null) => (value == null ? '-' : `${value.toFixed(1)}%`);
const rawText = (score: number | null, max: number | null) => (score == null ? null : `${fmtScore(round2(score))}${max != null ? `/${fmtScore(round2(max))}` : ''}`);

const PASS = STATUS_META.result.PASSED.color;
const FAIL = STATUS_META.result.FAILED.color;
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** ส่วนต่างเป็นจุดเปอร์เซ็นต์ เขียว = เพิ่มขึ้น แดง = ลดลง */
function Delta({ value, caption }: { value: number | null; caption?: string }) {
  if (value == null) return <Typography variant="body2" color="text.disabled">-</Typography>;
  const change = Math.round(value * 10) / 10;
  return (
    <Stack spacing={0.5} sx={{ alignItems: 'center' }}>
      <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: change > 0 ? PASS : change < 0 ? FAIL : 'text.primary' }}>{change > 0 ? '+' : ''}{change.toFixed(1)}%</Typography>
      {caption && <Typography variant="caption" color="text.secondary" noWrap>{caption}</Typography>}
    </Stack>
  );
}

const tableSx = (theme: Theme) => ({ ...scoreTableSx(theme), minHeight: 440 });
const cardSx = (theme: Theme) => ({ ...softCard(theme), borderRadius: 2, p: { xs: 2, sm: 2.5 } });

/** คะแนนของผู้ถูกประเมินหนึ่งราย (คนหรือกลุ่ม) ในทุกรอบของชุด: กราฟ ตารางรายรอบ และตารางเทียบรายหัวข้อ */
export default function SeriesTargetDetail({ score, report, header }: { score: SeriesTargetScoreDto; report: SeriesTargetReportDto; header: React.ReactNode }) {
  const router = useRouter();

  const rounds = React.useMemo<RoundRow[]>(() => {
    const details = new Map(toRows(report.assignments.map(fromReportAssignment)).map((row) => [row.assignment.id, row]));
    const running = cumulativeOf(score, score.score_method);
    return score.rounds.map((round, index) => {
      const previous = score.rounds.slice(0, index).findLast((item) => item.score_percent != null)?.score_percent;
      const delta = round.score_percent != null && previous != null ? round.score_percent - previous : null;
      return {
        round_no: round.round_no, title: round.assignment_title, weight: round.weight,
        score: round.score, max: round.max_score, percent: round.score_percent,
        delta, running: running[index], passed: round.is_passed, detail: details.get(round.assignment_id),
      };
    });
  }, [score, report]);

  const criteria = React.useMemo<CriterionRow[]>(() => {
    const thresholds = new Map(report.assignments.map((item) => [item.id, fromReportAssignment(item).pass_threshold ?? null]));
    const byAssignment = new Map(report.round_criteria.map((round) => [round.assignment_id, round.criteria]));
    const rows = new Map<string, CriterionRow>();
    score.rounds.forEach((round, index) => {
      const seen = new Map<string, number>();
      for (const item of byAssignment.get(round.assignment_id) ?? []) {
        // จับคู่หัวข้อข้ามรอบด้วยชื่อ หัวข้อชื่อซ้ำในรอบเดียวกันแยกด้วยลำดับที่พบ
        const nth = (seen.get(item.label) ?? 0) + 1;
        seen.set(item.label, nth);
        const id = `${item.label}#${nth}`;
        const row = rows.get(id) ?? { id, label: item.label, cells: score.rounds.map(() => undefined), average: { score: null, max: null, percent: null, passed: null }, change: null };
        const percent = item.score != null && item.max_score ? (item.score / item.max_score) * 100 : null;
        const threshold = thresholds.get(round.assignment_id) ?? null;
        row.cells[index] = { score: item.score, max: item.max_score, percent, passed: percent == null || threshold == null ? null : percent >= threshold };
        rows.set(id, row);
      }
    });
    return Array.from(rows.values()).map((row) => {
      const graded = row.cells.flatMap((cell, index) => (cell?.score != null && cell.max && cell.percent != null ? [{ score: cell.score, max: cell.max, percent: cell.percent, round: score.rounds[index].round_no }] : []));
      if (!graded.length) return row;
      const first = graded[0];
      const last = graded[graded.length - 1];
      return {
        ...row,
        average: { score: average(graded.map((cell) => cell.score)), max: average(graded.map((cell) => cell.max)), percent: average(graded.map((cell) => cell.percent)), passed: null },
        change: graded.length > 1 ? last.percent - first.percent : null,
        changeCaption: `รอบ ${first.round} → ${last.round}`,
      };
    });
  }, [score, report]);

  const chartRounds = React.useMemo<SeriesRoundBar[]>(() => rounds.map((round) => ({
    label: `รอบ ${round.round_no}`, title: round.title, href: round.detail ? resultDetailHref(round.detail) : undefined,
    score: round.percent, running: round.running, passed: round.passed, threshold: round.detail?.assignment.pass_threshold ?? null,
  })), [rounds]);

  const first = report.assignments[0];
  const isGroup = score.target_type === 'group';
  const targetMode = isGroup ? 'group' : 'individual';
  const targetColor = CATEGORY_COLORS.evaluationMode[targetMode];
  const graded = rounds.filter((round) => round.percent != null);
  const latest = graded[graded.length - 1];
  const best = graded.length ? graded.reduce((a, b) => (b.percent! > a.percent! ? b : a)) : undefined;
  const overall = latest && graded.length > 1 ? latest.percent! - graded[0].percent! : null;
  const totalRaw = rawText(score.total_score, score.total_max_score);

  // น้ำหนักเป็นสัดส่วนของทุกรอบรวมกัน รอบที่ไม่ได้กำหนดนับเป็น 1 เหมือนตอนคิดคะแนน
  const totalWeight = rounds.reduce((sum, round) => sum + (round.weight ?? 1), 0) || 1;

  const roundColumns: GridColDef<RoundRow>[] = [
    orderColumn<RoundRow>(),
    {
      field: 'round_no', headerName: 'รอบ', flex: 1, minWidth: 240, getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.round_no,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>รอบ {row.round_no}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>{row.title}</Typography>
        </Box>
      ),
    },
    { field: 'due_at', headerName: 'กำหนดส่ง', width: 140, getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.detail?.assignment.due_at, valueFormatter: (_v, row) => (row.detail ? thaiShortDate(row.detail.assignment.due_at) : '-') },
    ...(rounds.some((round) => round.weight != null) ? [{ field: 'weight', headerName: 'น้ำหนัก', width: 100, align: 'center', headerAlign: 'center', valueGetter: (_v, row) => row.weight ?? 1, valueFormatter: (_v, row) => `${fmtScore(round2(((row.weight ?? 1) / totalWeight) * 100))}%` } as GridColDef<RoundRow>] : []),
    { field: 'progress', headerName: 'ผู้ประเมินส่งแล้ว', width: 140, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => (row.detail?.evaluatorCount ? row.detail.submittedCount / row.detail.evaluatorCount : null), valueFormatter: (_v, row) => (row.detail ? `${row.detail.submittedCount}/${row.detail.evaluatorCount}` : '-') },
    { field: 'percent', headerName: 'คะแนน', width: 120, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.percent, renderCell: ({ row }) => <ScorePill score={row.score} max={row.max} percent={row.percent} passed={row.passed} /> },
    { field: 'delta', headerName: 'เทียบรอบก่อน', width: 130, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.delta, renderCell: ({ row }) => <Delta value={row.delta} /> },
    {
      field: 'state', headerName: 'ผลลัพธ์', width: 160, getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.detail && RESULT_STATE_META[row.detail.resultState].label,
      renderCell: ({ row }) => {
        if (!row.detail) return '-';
        const state = row.detail.resultState;
        return <Chip size="sm" variant="soft" color={RESULT_STATE_META[state].color} icon={STATUS_META.result[state].icon} label={RESULT_STATE_META[state].label} />;
      },
    },
  ];

  const criterionColumns: GridColDef<CriterionRow>[] = [
    orderColumn<CriterionRow>(),
    { field: 'label', headerName: 'หัวข้อ', flex: 1, minWidth: 260, getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.label, renderCell: ({ row }) => <Typography variant="body2" sx={{ py: 1.5, fontWeight: 500, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>{row.label}</Typography> },
    ...rounds.map((round, index): GridColDef<CriterionRow> => ({
      field: `round_${round.round_no}`, headerName: `รอบ ${round.round_no}`, width: 116, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.cells[index]?.percent,
      renderCell: ({ row }) => { const cell = row.cells[index]; return <ScorePill score={cell?.score ?? null} max={cell?.max ?? null} percent={cell?.percent ?? null} passed={cell?.passed ?? null} />; },
    })),
    {
      field: 'average', headerName: 'คะแนนเฉลี่ย', width: 125, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.average.percent,
      renderCell: ({ row }) => (
        <Stack spacing={0.5} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontVariantNumeric: 'tabular-nums', color: row.average.percent == null ? 'text.disabled' : 'text.primary' }}>{percentText(row.average.percent)}</Typography>
          <RawScore score={row.average.score} max={row.average.max} />
        </Stack>
      ),
    },
    { field: 'change', headerName: 'พัฒนาการ', width: 130, align: 'center', headerAlign: 'center', getSortComparator: emptyLastSort, valueGetter: (_v, row) => row.change, renderCell: ({ row }) => <Delta value={row.change} caption={row.changeCaption} /> },
  ];

  return (
    <Stack spacing={3}>
      {header}

      <Card sx={cardSx}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
            <UserAvatar name={score.target_name} color={targetColor} size={52}>{isGroup ? <GroupsOutlinedIcon /> : undefined}</UserAvatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }} data-testid="series-target-name">{score.target_name ?? '-'}</Typography>
                <Chip size="sm" variant="soft" color={targetColor} icon={CATEGORY_ICONS.evaluationMode[targetMode]} label={isGroup ? 'กลุ่ม' : `รายบุคคล ${score.target_code ?? ''}`.trim()} />
              </Stack>
              <Typography sx={{ mt: 0.25, fontWeight: 500 }} data-testid="series-target-series">{first?.series?.name}</Typography>
              <Typography variant="body2" color="text.secondary">{first?.course.course_code} {first?.course.name}</Typography>
            </Box>
          </Stack>
          <Box sx={{ textAlign: { sm: 'right' }, flexShrink: 0 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>วิธีคิดคะแนนรวม</Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{SCORE_METHOD_LABEL[score.score_method] ?? score.score_method}</Typography>
          </Box>
        </Stack>
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-target-kpi-total" label="คะแนนรวม" value={percentText(score.total_percent)} icon={EmojiEventsOutlinedIcon} color={ACCENT.violet} caption={totalRaw ? `คะแนนดิบรวม ${totalRaw}` : 'ยังไม่มีคะแนน'} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-target-kpi-latest" label="รอบล่าสุดที่มีผล" value={percentText(latest?.percent ?? null)} icon={UpdateOutlinedIcon} color={ACCENT.blue} caption={!latest ? 'ยังไม่มีคะแนน' : overall == null ? `รอบ ${latest.round_no}` : `รอบ ${latest.round_no}, ${overall >= 0 ? 'เพิ่มขึ้น' : 'ลดลง'} ${Math.abs(overall).toFixed(1)}% จากรอบ ${graded[0].round_no}`} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-target-kpi-best" label="รอบที่ได้สูงสุด" value={percentText(best?.percent ?? null)} icon={TrendingUpOutlinedIcon} color={ACCENT.green} caption={best ? `รอบ ${best.round_no}` : 'ยังไม่มีคะแนน'} /></Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}><KpiCard testId="series-target-kpi-graded" label="ประเมินแล้ว" value={`${score.graded_rounds}/${score.total_rounds}`} icon={FactCheckOutlinedIcon} color={ACCENT.amber} caption="รอบ" /></Grid>
      </Grid>

      <Card sx={cardSx}>
        <PanelHeading eyebrow="แนวโน้ม" title="คะแนนแต่ละรอบ" caption="แท่งคือคะแนนของรอบ เขียวคือผ่าน แดงคือไม่ผ่าน เส้นคือคะแนนรวมถึงรอบนั้น ขีดประคือเกณฑ์ผ่าน กดที่แท่งเพื่อดูผลของรอบนั้น" />
        <SeriesRoundsBarChart rounds={chartRounds} height={300} />
      </Card>

      <Card sx={cardSx}>
        <PanelHeading eyebrow="รายรอบ" title="ผลของแต่ละรอบ" caption="กดที่แถวเพื่อดูผู้ประเมินและคำตอบรายข้อของรอบนั้น" />
        <DataTable<RoundRow>
          testId="series-target-rounds"
          rows={rounds}
          columns={roundColumns}
          getRowId={(row) => row.round_no}
          onRowClick={({ row }) => { if (row.detail) router.push(resultDetailHref(row.detail)); }}
          hideFooter
          noRowsLabel="ยังไม่มีรอบในชุดนี้"
          sx={(theme: Theme) => ({ ...tableSx(theme), minHeight: 0 })}
        />
      </Card>

      <Card sx={cardSx}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mb: 2, justifyContent: 'space-between', alignItems: { md: 'flex-end' } }}>
          <PanelHeading eyebrow="รายหัวข้อ" title="เปรียบเทียบคะแนนรายหัวข้อ" caption="หัวข้อชื่อเดียวกันในแต่ละรอบอยู่แถวเดียวกัน สีเทียบกับเกณฑ์ผ่านของรอบนั้น" />
          <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', flexShrink: 0 }}>
            <LegendDot color={PASS} label="ถึงเกณฑ์" />
            <LegendDot color={FAIL} label="ต่ำกว่าเกณฑ์" />
            <Typography variant="caption" color="text.secondary">- ยังไม่ประเมิน</Typography>
          </Stack>
        </Stack>
        <DataTable<CriterionRow>
          testId="series-target-criteria"
          rows={criteria}
          columns={criterionColumns}
          getRowHeight={() => 'auto'}
          noRowsLabel="ยังไม่มีคะแนนรายหัวข้อ"
          noRowsIcon={RuleOutlinedIcon}
          noRowsDescription="จะแสดงเมื่อมีรอบที่คำนวณคะแนนแล้ว"
          sx={(theme: Theme) => ({ ...tableSx(theme), '& .MuiDataGrid-row': { minHeight: '76px !important' } })}
        />
      </Card>
    </Stack>
  );
}
