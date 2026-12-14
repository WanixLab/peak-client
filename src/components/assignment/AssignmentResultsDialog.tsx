'use client';

import * as React from 'react';
import { formatPercent } from './formatPercent';
import { sequenceColumn } from './sequenceColumn';
import AssignmentKpiGrid from './AssignmentKpiGrid';
import AssignmentTabSkeleton from './AssignmentTabSkeleton';
import AssignmentPanelFrame from './AssignmentPanelFrame';
import AssignmentSectionCard from './AssignmentSectionCard';
import {
  Box,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CloseIcon from '@mui/icons-material/Close';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import Button from '@/components/common/Button';
import { STATUS_META } from '@/config/theme/statuses';
import Chip from '@/components/common/Chip';
import type { AssignmentResultRowDto, EvaluatorAssignmentDto } from '@/models';
import { getResults } from '@/services/evaluatorAssignmentService';
import { ACCENT } from '@/theme/accents';
import { errorMessage } from '@/utils/errorMessage';
import DataTable from '@/components/common/DataTable';
import KpiCard from '@/components/common/KpiCard';
import SectionHeader from '@/components/common/SectionHeader';
import type { GridColDef } from '@mui/x-data-grid';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import LoadErrorState from '@/components/common/LoadErrorState';
import { uiPx } from '@/lib/fontScale';

const MAIN = ACCENT.blue;
const fmt = (value: number | null | undefined) =>
  value == null ? '-' : Number(value.toFixed(2)).toLocaleString('th-TH');

/** สถานะผลของผู้ถูกประเมินหนึ่งราย */
export function assignmentResultMeta(row: AssignmentResultRowDto) {
  const key = !row.result ? (row.submitted_count ? 'calculating' : 'pending') : row.result.is_passed == null ? 'scored' : row.result.is_passed ? 'passed' : 'failed';
  return STATUS_META.assignmentResult[key];
}

function ResultChip({ row }: { row: AssignmentResultRowDto }) {
  const meta = assignmentResultMeta(row);
  return <Chip label={meta.label} color={meta.color} icon={meta.icon} variant="soft" size="sm" />;
}

/** Scores of one assignment, one row per target — works with or without an evaluation series. */
export default function AssignmentResultsDialog({ a, onClose, embedded = false }: { a: EvaluatorAssignmentDto | null; onClose: () => void; embedded?: boolean }) {
  const [rows, setRows] = React.useState<AssignmentResultRowDto[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<AssignmentResultRowDto | null>(null);
  const detailsRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (selected) detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selected]);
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
    <AssignmentPanelFrame embedded={embedded} open onClose={onClose} fullWidth maxWidth="md" scroll="paper" slotProps={{ paper: { sx: { borderRadius: 1.5, overflow: 'hidden' } } }}>
      <Box sx={{ height: 4, bgcolor: MAIN }} />
      <DialogTitle sx={{ pr: 6 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ display: 'grid', placeItems: 'center', width: uiPx(40), height: uiPx(40), borderRadius: 1.25, bgcolor: alpha(MAIN, 0.1), color: MAIN }}>
            <InsightsOutlinedIcon />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>ผลคะแนน</Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {a.title}{a.series ? `, ${a.series.name} ครั้งที่ ${a.round_no}` : ''}
            </Typography>
          </Box>
        </Stack>
        {!embedded && (<IconButton aria-label="ปิด" onClick={onClose} size="small" sx={{ position: 'absolute', top: 18, right: 12, color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>)}
      </DialogTitle>

      <DialogContent dividers>
        {error ? (
          <LoadErrorState message={error} title="โหลดผลคะแนนไม่สำเร็จ" />
        ) : !rows ? (
          <AssignmentTabSkeleton />
        ) : (
          <Stack spacing={3}>
            <AssignmentKpiGrid>
              <KpiCard label="ผู้ถูกประเมินทั้งหมด" value={rows.length} icon={PeopleOutlinedIcon} color={MAIN} />
              <KpiCard label="มีผลคะแนนแล้ว" value={scored.length} icon={InsightsOutlinedIcon} color={ACCENT.violet} />
              <KpiCard label="รอผลคะแนน" value={rows.length - scored.length} icon={PeopleOutlinedIcon} color={ACCENT.amber} />
              <KpiCard label="ผ่านเกณฑ์" value={hasThreshold ? passed : '-'} caption={hasThreshold ? `เกณฑ์ผ่าน ${formatPercent(a.rubric!.pass_threshold)}` : 'ไม่ได้กำหนดเกณฑ์ผ่าน'} icon={InsightsOutlinedIcon} color={ACCENT.green} />
            </AssignmentKpiGrid>
            <AssignmentSectionCard>
            <SectionHeader title="คะแนนรายผู้ถูกประเมิน" description={a.rubric?.name ? `ผลคะแนนตามเกณฑ์ ${a.rubric.name}` : 'ผลคะแนนจากผู้ประเมินที่ส่งแล้ว'} />
            <DataTable<AssignmentResultRowDto> sx={{ '& .MuiDataGrid-cell': { justifyContent: 'flex-start', textAlign: 'left' }, '& .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'flex-start' }, '& .MuiDataGrid-cell[data-field="__sequence"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="__sequence"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' }, '& .MuiDataGrid-cell[data-field="status"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="status"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' } }} rows={rows} getRowId={(row) => `${row.target.type}:${row.target.id}`} noRowsLabel="ยังไม่มีผู้ถูกประเมิน" testId="assignment-results-grid" onRowClick={({ row }) => setSelected(row)} columns={[sequenceColumn(),
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'name', headerName: 'ผู้ถูกประเมิน', flex: 1, minWidth: 220, valueGetter: (_, row) => row.target.name },
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'code', headerName: 'รหัส', width: 150, valueGetter: (_, row) => row.target.code?.trim() || '-' },
              { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'submitted', headerName: 'ส่งแล้ว / ทั้งหมด', width: 160, valueGetter: (_, row) => `${row.submitted_count}/${row.task_count}` },
              { align: 'left', headerAlign: 'left', field: 'score', headerName: 'คะแนน', width: 150, valueGetter: (_, row) => row.result?.final_score ?? null, renderCell: ({ row }) => row.result ? `${fmt(row.result.final_score)} / ${fmt(row.result.max_score)}` : '-' },
              { align: 'left', headerAlign: 'left', field: 'percent', headerName: 'ร้อยละ', width: 120, type: 'number', valueGetter: (_, row) => row.result?.score_percent ?? null, valueFormatter: (value) => value == null ? '-' : formatPercent(value) },
              { align: 'center', headerAlign: 'center', field: 'status', headerName: 'ผลประเมิน', width: 130, valueGetter: (_, row) => row.result?.is_passed == null ? 'รอผล' : row.result.is_passed ? 'ผ่าน' : 'ไม่ผ่าน', renderCell: ({ row }) => <ResultChip row={row} /> },
            ] satisfies GridColDef<AssignmentResultRowDto>[]} />
            </AssignmentSectionCard>
            {selected && <Box ref={detailsRef} sx={{ scrollMarginTop: 100 }}><AssignmentSectionCard>
              <SectionHeader title={`คะแนนรายหัวข้อ — ${selected.target.name}`} description={`ค่าเฉลี่ยจากผู้ประเมิน ${selected.result?.evaluator_count ?? 0} คนที่ส่งแล้ว`} />
              <DataTable sx={{ '& .MuiDataGrid-cell': { justifyContent: 'flex-start', textAlign: 'left' }, '& .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'flex-start' }, '& .MuiDataGrid-cell[data-field="__sequence"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="__sequence"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' }, '& .MuiDataGrid-cell[data-field="status"]': { justifyContent: 'center', textAlign: 'center' }, '& .MuiDataGrid-columnHeader[data-field="status"] .MuiDataGrid-columnHeaderTitleContainer': { justifyContent: 'center' } }} rows={selected.result?.details ?? []} getRowId={(row) => row.rubric_criteria_id} noRowsLabel="ยังไม่มีคะแนนรายหัวข้อ" columns={[sequenceColumn(),
                { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'label', headerName: 'หัวข้อ', flex: 1, minWidth: 220 },
                { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'score', headerName: 'คะแนน', type: 'number', width: 130 },
                { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'max_score', headerName: 'คะแนนเต็ม', type: 'number', width: 130 },
                { align: 'left', headerAlign: 'left', valueFormatter: (value: unknown) => value == null || (typeof value === 'string' && !value.trim()) ? '-' : value, field: 'weight', headerName: 'น้ำหนัก', type: 'number', width: 130 },
              ]} />
            </AssignmentSectionCard></Box>}
          </Stack>
        )}
      </DialogContent>
      {!embedded && (<DialogActions sx={{ px: 3, py: 1.75 }}>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} onClick={onClose}>ปิด</Button>
      </DialogActions>)}
    </AssignmentPanelFrame>
  );
}
