'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { ACCENT } from '@/theme/accents';
import { get as getSeries, listScores } from '@/services/evaluationSeriesService';
import type { EvaluationSeriesDetailDto, SeriesTargetScoreDto } from '@/models';
import { errorMessage } from '@/utils/errorMessage';
import { SCORE_METHOD_LABEL } from './SeriesPicker';
import EmptyState from '@/components/common/EmptyState';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';

const fmt = (value: number | null, digits = 2) =>
  value == null ? '-' : value.toLocaleString('th-TH', { maximumFractionDigits: digits });

/** คะแนนรายครั้ง + คะแนนรวมของผู้ถูกประเมินทุกคนในชุดการประเมิน */
export default function SeriesScoresDialog({ seriesId, onClose }: { seriesId: string | null; onClose: () => void }) {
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
    <Dialog open={Boolean(seriesId)} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          {series ? series.name : 'คะแนนชุดการประเมิน'}
        </Typography>
        {series && (
          <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, flexWrap: 'wrap', gap: 0.75 }}>
            <Chip label={`${series.course.code} ${series.course.name}`} color={ACCENT.blue} variant="plain" size="sm" />
            <Chip label={`${series.round_count}${series.total_rounds ? `/${series.total_rounds}` : ''} ครั้ง`} color={ACCENT.violet} variant="plain" size="sm" />
            <Chip label={SCORE_METHOD_LABEL[series.score_method]} color={ACCENT.cyan} variant="plain" size="sm" />
          </Stack>
        )}
      </DialogTitle>
      <DialogContent dividers>
        {!current ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
        ) : current.error ? (
          <Alert severity="error">{current.error}</Alert>
        ) : current.scores.length === 0 ? (
          <EmptyState size="sm" icon={PeopleOutlinedIcon} title="ยังไม่มีผู้ถูกประเมินในชุดนี้" />
        ) : (
          <TableContainer>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>ผู้ถูกประเมิน</TableCell>
                  {roundNos.map((no) => (
                    <TableCell key={no} align="right">
                      รอบ {no}
                      {series?.rounds.find((r) => r.round_no === no)?.weight != null && (
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          น้ำหนัก {series.rounds.find((r) => r.round_no === no)?.weight}
                        </Typography>
                      )}
                    </TableCell>
                  ))}
                  <TableCell align="right">รอบที่มีผล</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>คะแนนรวม</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {current.scores.map((t) => (
                  <TableRow key={`${t.target_type}:${t.target_id}`} hover>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{t.target_name ?? '-'}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {t.target_type === 'group' ? 'กลุ่ม' : t.target_code}
                      </Typography>
                    </TableCell>
                    {roundNos.map((no) => {
                      const r = t.rounds.find((round) => round.round_no === no);
                      return (
                        <TableCell key={no} align="right">
                          {r?.score_percent == null ? (
                            <Typography variant="body2" color="text.disabled">-</Typography>
                          ) : (
                            <>
                              <Typography variant="body2">{fmt(r.score_percent)}%</Typography>
                              <Typography variant="caption" color="text.secondary">{fmt(r.score)}/{fmt(r.max_score)}</Typography>
                            </>
                          )}
                        </TableCell>
                      );
                    })}
                    <TableCell align="right">{t.graded_rounds}/{t.total_rounds}</TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {t.total_percent == null ? '-' : `${fmt(t.total_percent)}%`}
                      </Typography>
                      {t.score_method === 'SUM' && t.total_score != null && (
                        <Typography variant="caption" color="text.secondary">{fmt(t.total_score)}/{fmt(t.total_max_score)}</Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
          คะแนนรวมคิดจากรอบที่มีผลแล้วเท่านั้น, รอบที่ขึ้น “-” ยังไม่มีผลคะแนน
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>ปิด</Button>
      </DialogActions>
    </Dialog>
  );
}
