'use client';

import * as React from 'react';
import { formatPercent } from './formatPercent';
import { sequenceColumn } from './sequenceColumn';
import AssignmentKpiGrid from './AssignmentKpiGrid';
import AssignmentTabSkeleton from './AssignmentTabSkeleton';
import AssignmentPanelFrame from './AssignmentPanelFrame';
import AssignmentSectionCard from './AssignmentSectionCard';
import {
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import Button from '@/components/common/Button';
import { CATEGORY_COLORS } from '@/config/theme/categoryColors';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { get as getSeries, listScores } from '@/services/evaluationSeriesService';
import type { EvaluationSeriesDetailDto, SeriesTargetScoreDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { SCORE_METHOD_LABEL } from './SeriesPicker';
import DataTable from '@/components/common/DataTable';
import KpiCard from '@/components/common/KpiCard';
import SectionHeader from '@/components/common/SectionHeader';
import type { GridColDef } from '@mui/x-data-grid';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import LoadErrorState from '@/components/common/LoadErrorState';

const fmt = (value: number | null, digits = 2) =>
  value == null ? '-' : value.toLocaleString('th-TH', { maximumFractionDigits: digits });

/** คะแนนรายครั้ง + คะแนนรวมของผู้ถูกประเมินทุกคนในชุดการประเมิน */
export default function SeriesScoresDialog({ seriesId, onClose, embedded = false }: { seriesId: string | null; onClose: () => void; embedded?: boolean }) {
  const [loaded, setLoaded] = React.useState<{
    id: string;
    series: EvaluationSeriesDetailDto | null;
    scores: SeriesTargetScoreDto[];
    error: string | null;
  } | null>(null);

  React.useEffect(() => {
    if (!seriesId) return;
    let active = true;
    Promise.all([getSeries(seriesId), listScores(seriesId)])
      .then(([series, scores]) => { if (active) setLoaded({ id: seriesId, series, scores, error: null }); })
      .catch((error) => {
        if (active) setLoaded({ id: seriesId, series: null, scores: [], error: errorMessage(error, 'โหลดคะแนนไม่สำเร็จ') });
      });
    return () => { active = false; };
  }, [seriesId]);

  const current = loaded && loaded.id === seriesId ? loaded : null;
  const series = current?.series ?? null;
  const roundNos = series?.rounds.map((r) => r.round_no) ?? [];

  return (
    <AssignmentPanelFrame embedded={embedded} open={Boolean(seriesId)} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          {series ? series.name : 'คะแนนชุดการประเมิน'}
        </Typography>
        {series && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.75 }}>
            <Chip label={`${series.course.code} ${series.course.name}`} color={CATEGORY_COLORS.info.CODE} variant="soft" size="sm" />
            <Chip label={`${series.round_count}${series.total_rounds ? `/${series.total_rounds}` : ''} ครั้ง`} color={CATEGORY_COLORS.info.COUNT} variant="soft" size="sm" />
            <Chip label={SCORE_METHOD_LABEL[series.score_method]} color={CATEGORY_COLORS.info.SCORE_METHOD} variant="soft" size="sm" />
          </Stack>
        )}
      </DialogTitle>
      <DialogContent dividers>
        {!current ? (
          <AssignmentTabSkeleton />
        ) : current.error ? (
          <LoadErrorState message={current.error} title="โหลดคะแนนรวมไม่สำเร็จ" />
        ) : <Stack spacing={2.5}>
          <AssignmentKpiGrid>
            <KpiCard label="ผู้ถูกประเมิน" value={current.scores.length} icon={PeopleOutlinedIcon} color={ACCENT.blue} />
            <KpiCard label="รอบการประเมิน" value={series?.round_count ?? 0} icon={EventRepeatOutlinedIcon} color={ACCENT.violet} />
            <KpiCard label="มีคะแนนรวมแล้ว" value={current.scores.filter((row) => row.total_percent != null).length} icon={TaskAltOutlinedIcon} color={ACCENT.green} />
            <KpiCard label="วิธีคิดคะแนน" value={series ? SCORE_METHOD_LABEL[series.score_method] : '-'} icon={CalculateOutlinedIcon} color={ACCENT.cyan} />
          </AssignmentKpiGrid>
          <AssignmentSectionCard>
          <SectionHeader title="คะแนนเปรียบเทียบรายครั้ง" description="คะแนนแต่ละรอบและคะแนนรวมของผู้ถูกประเมิน" />
          <DataTable<SeriesTargetScoreDto> sx={{ '& .MuiDataGrid-cell': { justifyContent: 'flex-start', textAlign: 'left' }, '& .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'flex-start' }, '& .MuiDataGrid-cell[data-field="__sequence"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="__sequence"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' } }} rows={current.scores} getRowId={(row) => `${row.target_type}:${row.target_id}`} noRowsLabel="ยังไม่มีผู้ถูกประเมินในชุดนี้" testId="assignment-series-scores-grid" columns={[sequenceColumn(),
            { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'target_name', headerName: 'ผู้ถูกประเมิน', minWidth: 220, flex: 1 },
            { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'target_code', headerName: 'รหัส', width: 150 },
            ...roundNos.map((no): GridColDef<SeriesTargetScoreDto> => ({ align: 'left', headerAlign: 'left', field: `round_${no}`, headerName: `ครั้งที่ ${no}`, description: `น้ำหนัก ${series?.rounds.find((r) => r.round_no === no)?.weight ?? '-'}`, width: 140, type: 'number', valueGetter: (_, row) => row.rounds.find((r) => r.round_no === no)?.score_percent ?? null, valueFormatter: (value) => value == null ? '-' : formatPercent(value), renderCell: ({ row }) => { const round = row.rounds.find((r) => r.round_no === no); return round?.score_percent == null ? '-' : <Stack sx={{ justifyContent: 'center', height: '100%' }}><Typography variant="body2">{formatPercent(round.score_percent)}</Typography><Typography variant="caption" color="text.secondary">{fmt(round.score)}/{fmt(round.max_score)}</Typography></Stack>; } })),
            { align: 'left', headerAlign: 'left', field: 'graded_rounds', headerName: 'ครั้งที่มีผล', width: 140, renderCell: ({ row }) => `${row.graded_rounds}/${row.total_rounds}` },
            { align: 'left', headerAlign: 'left', field: 'total_percent', headerName: 'คะแนนรวม (%)', width: 170, type: 'number', valueFormatter: (value) => value == null ? '-' : formatPercent(value), renderCell: ({ row }) => <Stack sx={{ justifyContent: 'center', height: '100%' }}><Typography variant="body2" sx={{ fontWeight: 700 }}>{row.total_percent == null ? '-' : formatPercent(row.total_percent)}</Typography>{row.score_method === 'SUM' && row.total_score != null && <Typography variant="caption" color="text.secondary">{fmt(row.total_score)}/{fmt(row.total_max_score)}</Typography>}</Stack> },
          ]} />
          </AssignmentSectionCard>
        </Stack>}
      </DialogContent>
      {!embedded && (<DialogActions>
        <Button onClick={onClose}>ปิด</Button>
      </DialogActions>)}
    </AssignmentPanelFrame>
  );
}
