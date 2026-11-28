'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import type { AssignmentResultRowDto, EvaluatorAssignmentDto } from '@/models';
import { getResults } from '@/services/evaluatorAssignmentService';
import { ACCENT } from '@/theme/accents';
import { errorMessage } from '@/utils/errorMessage';
import EmptyState from '@/components/common/EmptyState';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';

const MAIN = ACCENT.blue;
const fmt = (value: number | null | undefined) =>
  value == null ? '-' : Number(value.toFixed(2)).toLocaleString('th-TH');

function ResultChip({ row }: { row: AssignmentResultRowDto }) {
  if (!row.result) {
    return <Chip label={row.submitted_count ? 'กำลังคิดผล' : 'รอผล'} color={ACCENT.slate} variant="plain" size="sm" />;
  }
  if (row.result.is_passed == null) return <Chip label="มีผลแล้ว" color={MAIN} variant="plain" size="sm" />;
  return row.result.is_passed
    ? <Chip label="ผ่าน" color={ACCENT.green} variant="plain" size="sm" />
    : <Chip label="ไม่ผ่าน" color={ACCENT.red} variant="plain" size="sm" />;
}

function ResultRow({ row, index }: { row: AssignmentResultRowDto; index: number }) {
  const [open, setOpen] = React.useState(false);
  const result = row.result;
  const pct = result?.score_percent ?? null;
  const hasDetails = Boolean(result?.details.length);

  return (
    <Box sx={{ borderTop: index ? '1px solid' : 'none', borderColor: 'divider' }}>
      <Stack
        direction="row"
        spacing={1.5}
        onClick={hasDetails ? () => setOpen((value) => !value) : undefined}
        sx={{
          px: 1.75, py: 1.25, alignItems: 'center',
          cursor: hasDetails ? 'pointer' : 'default',
          '&:hover': hasDetails ? { bgcolor: 'action.hover' } : undefined,
        }}
      >
        {row.target.type === 'group'
          ? <GroupsOutlinedIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
          : <FlagOutlinedIcon sx={{ fontSize: 20, color: 'text.secondary' }} />}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>{row.target.name}</Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
            {row.target.code ? `${row.target.code}, ` : ''}ส่งแล้ว {row.submitted_count}/{row.task_count} คน
          </Typography>
        </Box>
        <Box sx={{ width: 150, display: { xs: 'none', sm: 'block' } }}>
          {result ? (
            <>
              <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                <Typography variant="body2" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                  {fmt(result.final_score)} / {fmt(result.max_score)}
                </Typography>
                <Typography variant="caption" color="text.secondary">{fmt(pct)}%</Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={Math.min(100, pct ?? 0)}
                sx={{ mt: 0.5, height: 5, borderRadius: 99, bgcolor: 'action.hover', '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: result.is_passed === false ? ACCENT.red : MAIN } }}
              />
            </>
          ) : (
            <Typography variant="body2" color="text.disabled">-</Typography>
          )}
        </Box>
        <Box sx={{ width: 76, textAlign: 'right' }}><ResultChip row={row} /></Box>
        <ExpandMoreRoundedIcon
          sx={{ fontSize: 20, color: 'text.secondary', visibility: hasDetails ? 'visible' : 'hidden', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' }}
        />
      </Stack>

      {/* Per-criterion breakdown (average of every evaluator who scored it). */}
      <Collapse in={open} unmountOnExit>
        <Box sx={{ px: 1.75, pb: 1.5, pl: 6 }}>
          <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
            <Stack direction="row" sx={{ px: 1.5, py: 0.75, bgcolor: 'action.hover' }}>
              <Typography variant="caption" color="text.secondary" sx={{ flex: 1, fontWeight: 600 }}>หัวข้อ</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ width: 90, textAlign: 'right', fontWeight: 600 }}>คะแนน</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ width: 70, textAlign: 'right', fontWeight: 600 }}>น้ำหนัก</Typography>
            </Stack>
            {result?.details.map((d) => (
              <Stack key={d.rubric_criteria_id} direction="row" sx={{ px: 1.5, py: 0.75, borderTop: '1px solid', borderColor: 'divider' }}>
                <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>{d.label}</Typography>
                <Typography variant="body2" sx={{ width: 90, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmt(d.score)} / {fmt(d.max_score)}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ width: 70, textAlign: 'right' }}>{fmt(d.weight)}</Typography>
              </Stack>
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
            คะแนนแต่ละหัวข้อเป็นค่าเฉลี่ยจากผู้ประเมิน {result?.evaluator_count ?? 0} คนที่ส่งแล้ว
          </Typography>
        </Box>
      </Collapse>
    </Box>
  );
}

/** Scores of one assignment, one row per target — works with or without an evaluation series. */
export default function AssignmentResultsDialog({ a, onClose }: { a: EvaluatorAssignmentDto | null; onClose: () => void }) {
  const [rows, setRows] = React.useState<AssignmentResultRowDto[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const id = a?.id;

  React.useEffect(() => {
    if (!id) return;
    let alive = true;
    getResults(id)
      .then((data) => alive && setRows(data))
      .catch((reason) => alive && setError(errorMessage(reason, 'โหลดผลคะแนนไม่สำเร็จ')));
    return () => {
      alive = false;
      setRows(null);
      setError(null);
    };
  }, [id]);

  if (!a) return null;
  const scored = rows?.filter((row) => row.result) ?? [];
  const passed = scored.filter((row) => row.result?.is_passed).length;
  const hasThreshold = a.rubric?.pass_threshold != null;

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper" slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}>
      <Box sx={{ height: 4, bgcolor: MAIN }} />
      <DialogTitle sx={{ pr: 6 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 1.25, bgcolor: alpha(MAIN, 0.1), color: MAIN }}>
            <InsightsOutlinedIcon />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>ผลคะแนน</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {a.title}{a.series ? `, ${a.series.name} ครั้งที่ ${a.round_no}` : ''}
            </Typography>
          </Box>
        </Stack>
        <IconButton aria-label="ปิด" onClick={onClose} size="small" sx={{ position: 'absolute', top: 18, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        {error ? (
          <Alert severity="error">{error}</Alert>
        ) : !rows ? (
          <Stack spacing={1}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={52} />)}</Stack>
        ) : (
          <Stack spacing={2}>
            {/* Summary */}
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
              {[
                { label: 'มีผลแล้ว', value: `${scored.length}/${rows.length}`, hint: 'ราย' },
                ...(hasThreshold ? [{ label: 'ผ่านเกณฑ์', value: `${passed}`, hint: `ราย (≥ ${a.rubric!.pass_threshold}%)` }] : []),
                { label: 'เกณฑ์', value: a.rubric?.name ?? '-', hint: '' },
              ].map((item) => (
                <Box key={item.label} sx={{ px: 1.5, py: 0.75, borderRadius: 1, bgcolor: 'action.hover' }}>
                  <Typography variant="caption" color="text.secondary">{item.label} </Typography>
                  <Typography component="span" variant="body2" sx={{ fontWeight: 700 }}>{item.value}</Typography>
                  {item.hint && <Typography component="span" variant="caption" color="text.secondary"> {item.hint}</Typography>}
                </Box>
              ))}
            </Stack>

            <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.25, overflow: 'hidden' }}>
              {rows.length === 0 ? (
                <EmptyState size="sm" icon={PeopleOutlinedIcon} title="ยังไม่มีผู้ถูกประเมิน" />
              ) : (
                rows.map((row, index) => <ResultRow key={`${row.target.type}:${row.target.id}`} row={row} index={index} />)
              )}
            </Box>
            <Typography variant="caption" color="text.secondary">
              คลิกแถวเพื่อดูคะแนนรายหัวข้อ, ผลคิดใหม่อัตโนมัติทุกครั้งที่มีผู้ประเมินส่ง
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.75 }}>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} onClick={onClose}>ปิด</Button>
      </DialogActions>
    </Dialog>
  );
}
