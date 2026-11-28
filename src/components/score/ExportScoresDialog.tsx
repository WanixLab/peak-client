'use client';

import * as React from 'react';
import { Alert, Box, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import Button from '@/components/common/Button';
import { RESULT_STATE_META, type ScoreResultRow } from '@/components/score/scoreResultRows';
import { answerText, evaluationTypeMeta, evaluatorName } from '@/models/scoreReport.model';
import type { ExportColumnGroup, ExportOptions, ExportSheet } from '@/services/viewScoreService';
import { ACCENT } from '@/theme/accents';
import EmptyState from '@/components/common/EmptyState';

const SHEETS: { value: ExportSheet; label: string; hint: string }[] = [
  { value: 'summary', label: 'สรุปผล', hint: 'หนึ่งแถวต่อผู้ถูกประเมิน' },
  { value: 'evaluators', label: 'รายผู้ประเมิน', hint: 'หนึ่งแถวต่อผู้ประเมินแต่ละคน' },
];

const COLUMNS: { value: ExportColumnGroup; label: string; hint: string }[] = [
  { value: 'target', label: 'ข้อมูลผู้ถูกประเมิน', hint: 'ประเภท, รหัส' },
  { value: 'course', label: 'รายวิชา', hint: 'รหัสวิชา, ชื่อวิชา, ภาคเรียน' },
  { value: 'assignment', label: 'งานประเมิน', hint: 'ชื่องาน, รูปแบบ' },
  { value: 'score', label: 'คะแนน', hint: 'ได้, เต็ม, ร้อยละ' },
  { value: 'result', label: 'ผลลัพธ์ / สถานะ', hint: 'ผ่าน, ไม่ผ่าน, รอผล' },
  { value: 'progress', label: 'ความคืบหน้าและเวลา', hint: 'ผู้ประเมินที่ส่งแล้ว, เวลาคำนวณ / ส่ง' },
];

export interface ExportScoresDialogProps {
  open: boolean;
  onClose: () => void;
  /** Choices for the course / evaluation-type selects (everything the user may export). */
  courses: { id: string; course_code: string; name: string }[];
  types: string[];
  /** First rows + total matching the dialog's choices (for the preview and the count). */
  loadPreview: (scope: ExportFilters) => Promise<{ rows: ScoreResultRow[]; total: number }>;
  exporting: boolean;
  /** Why export is unavailable (e.g. sample data). */
  disabledReason?: string;
  /** The dialog's choices (the server finds the rows) + what goes into the file (POST /view-score/export). */
  onExport: (scope: ExportFilters, options: Required<ExportOptions>) => void;
}

export interface ExportFilters {
  course_id?: string;
  evaluation_type?: string;
  result_state?: string;
}

/**
 * Choose what goes into the Excel file, all inside the dialog: which rows
 * (course / evaluation type / result), which sheets and which columns.
 * Independent of the page filters, so what you pick here is exactly what you get.
 */
export default function ExportScoresDialog({ open, onClose, courses, types, loadPreview, exporting, disabledReason, onExport }: ExportScoresDialogProps) {
  const [courseId, setCourseId] = React.useState('all');
  const [type, setType] = React.useState('all');
  const [state, setState] = React.useState('all');
  const [sheets, setSheets] = React.useState<ExportSheet[]>(['summary', 'evaluators']);
  const [columns, setColumns] = React.useState<ExportColumnGroup[]>(COLUMNS.map((c) => c.value));
  const [includeAnswers, setIncludeAnswers] = React.useState(true);

  // แถวตามที่เลือก — server หาให้ (ตัวอย่าง 3 แถว + จำนวนทั้งหมด) ไม่โหลดทุกแถวมาที่หน้าเว็บ
  const scope: ExportFilters = {
    course_id: courseId === 'all' ? undefined : courseId,
    evaluation_type: type === 'all' ? undefined : type.toLowerCase(),
    result_state: state === 'all' ? undefined : state,
  };
  const scopeKey = JSON.stringify(scope);
  const [preview, setPreview] = React.useState<{ key: string; rows: ScoreResultRow[]; total: number } | null>(null);
  const loadRef = React.useRef(loadPreview);
  React.useEffect(() => { loadRef.current = loadPreview; });
  React.useEffect(() => {
    if (!open) return;
    let active = true;
    void loadRef.current(JSON.parse(scopeKey) as ExportFilters)
      .then((result) => { if (active) setPreview({ key: scopeKey, ...result }); })
      .catch(() => { if (active) setPreview({ key: scopeKey, rows: [], total: 0 }); });
    return () => { active = false; };
  }, [open, scopeKey]);
  const previewReady = preview?.key === scopeKey;
  const chosen = previewReady ? preview.rows : [];
  const chosenTotal = previewReady ? preview.total : 0;
  const toggle = <T,>(list: T[], value: T) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  const ready = sheets.length > 0 && chosenTotal > 0 && !disabledReason;

  return (
    <Dialog open={open} onClose={exporting ? undefined : onClose} data-testid="export-scores-dialog" maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
      <DialogTitle sx={{ fontWeight: 700, pb: 0.5 }}>ส่งออกผลการประเมินเป็น Excel</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>เลือกข้อมูลที่ต้องการในหน้าต่างนี้ได้เลย ไม่เกี่ยวกับตัวกรองบนหน้า</Typography>

        <Section title="1. ข้อมูลที่จะส่งออก">
          <Stack spacing={1.25} sx={{ mt: 0.5 }}>
            <TextField select size="small" label="วิชา" value={courseId} onChange={(e) => setCourseId(e.target.value)} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'export-scores-course-select' } as React.HTMLAttributes<HTMLDivElement> } }}>
              <MenuItem value="all">ทุกวิชา</MenuItem>
              {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.course_code} — {c.name}</MenuItem>)}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
              <TextField select fullWidth size="small" label="รูปแบบการประเมิน" value={type} onChange={(e) => setType(e.target.value)} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'export-scores-type-select' } as React.HTMLAttributes<HTMLDivElement> } }}>
                <MenuItem value="all">ทุกรูปแบบ</MenuItem>
                {types.map((t) => <MenuItem key={t} value={t}>{evaluationTypeMeta(t).label}</MenuItem>)}
              </TextField>
              <TextField select fullWidth size="small" label="ผลลัพธ์" value={state} onChange={(e) => setState(e.target.value)} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'export-scores-result-select' } as React.HTMLAttributes<HTMLDivElement> } }}>
                <MenuItem value="all">ทุกผลลัพธ์</MenuItem>
                {Object.entries(RESULT_STATE_META).map(([value, meta]) => <MenuItem key={value} value={value}>{meta.label}</MenuItem>)}
              </TextField>
            </Stack>
            <Typography variant="body2" sx={{ fontWeight: 600, color: !previewReady || chosenTotal ? ACCENT.violet : ACCENT.red }}>{!previewReady ? 'กำลังนับรายการ…' : chosenTotal ? `พบ ${chosenTotal} รายการ` : 'ไม่มีรายการตามที่เลือก'}</Typography>
          </Stack>
        </Section>

        <Section title="2. Sheet ในไฟล์">
          {SHEETS.map((sheet) => (
            <FormControlLabel key={sheet.value} control={<Checkbox size="small" checked={sheets.includes(sheet.value)} onChange={() => setSheets((current) => toggle(current, sheet.value))} slotProps={{ input: { 'data-testid': `export-scores-sheet-${sheet.value}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }} />} label={<Label text={sheet.label} hint={sheet.hint} />} sx={{ display: 'flex' }} />
          ))}
          {!sheets.length && <Typography variant="caption" sx={{ color: ACCENT.red }}>เลือกอย่างน้อย 1 sheet</Typography>}
        </Section>

        <Section title="3. ข้อมูลในแต่ละแถว">
          <Typography variant="caption" color="text.secondary">ชื่อผู้ถูกประเมิน (และผู้ประเมิน) ใส่ให้เสมอ</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, columnGap: 1 }}>
            {COLUMNS.map((column) => (
              <FormControlLabel key={column.value} control={<Checkbox size="small" checked={columns.includes(column.value)} onChange={() => setColumns((current) => toggle(current, column.value))} slotProps={{ input: { 'data-testid': `export-scores-column-${column.value}-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }} />} label={<Label text={column.label} hint={column.hint} />} />
            ))}
          </Box>
          <FormControlLabel
            disabled={!sheets.includes('evaluators')}
            control={<Switch size="small" checked={includeAnswers && sheets.includes('evaluators')} onChange={(event) => setIncludeAnswers(event.target.checked)} slotProps={{ input: { 'data-testid': 'export-scores-include-answers-switch' } as React.InputHTMLAttributes<HTMLInputElement> }} />}
            label={<Label text="ใส่คำตอบรายข้อ" hint="อยู่ใน sheet รายผู้ประเมิน" />}
            sx={{ mt: 0.5, ml: 0 }}
          />
        </Section>

        <Section title="ตัวอย่างไฟล์ที่จะได้">
          <Typography variant="caption" color="text.secondary" sx={{ mb: 1 }}>หัวคอลัมน์และ 3 แถวแรกของแต่ละ sheet ตามที่เลือกไว้ (คอลัมน์เดียวกับไฟล์จริง)</Typography>
          {sheets.map((sheet) => <SheetPreview key={sheet} sheet={sheet} rows={chosen} columns={columns} includeAnswers={includeAnswers} />)}
          {!sheets.length && <Typography variant="body2" color="text.secondary" data-testid="export-scores-no-sheet">ยังไม่ได้เลือก sheet</Typography>}
        </Section>

        {disabledReason && <Alert severity="info" data-testid="export-scores-disabled-reason">{disabledReason}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }} data-testid="export-scores-summary">{chosenTotal} รายการ, {sheets.length} sheet</Typography>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} disabled={exporting} data-testid="export-scores-cancel-button">ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} startIcon={FileDownloadOutlinedIcon} loading={exporting} disabled={!ready} data-testid="export-scores-confirm-button" onClick={() => onExport(scope, { sheets, columns, include_answers: includeAnswers && sheets.includes('evaluators') })}>ส่งออก</Button>
      </DialogActions>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ mb: 2, p: 1.75, borderRadius: 2, bgcolor: alpha(ACCENT.violet, 0.04), border: '1px solid', borderColor: alpha(ACCENT.violet, 0.12) }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>{title}</Typography>
      <Stack>{children}</Stack>
    </Box>
  );
}

function Label({ text, hint }: { text: string; hint: string }) {
  return (
    <Box sx={{ py: 0.25 }}>
      <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.3 }}>{text}</Typography>
      <Typography variant="caption" color="text.secondary">{hint}</Typography>
    </Box>
  );
}

type Cell = string | number;
interface PreviewColumn { header: string; group: ExportColumnGroup | 'answers' | null; value: (row: PreviewRow) => Cell }
type PreviewRow = { row: ScoreResultRow; match?: ScoreResultRow['matches'][number]; index?: number };

const termOf = (row: ScoreResultRow) => {
  const term = (row.assignment as { term?: { academic_year: number; semester: string } | null }).term;
  return term ? `${term.academic_year} / ${term.semester}` : '';
};
const typeOf = (row: ScoreResultRow) => (row.target.target_type === 'GROUP' ? 'กลุ่ม' : 'รายบุคคล');

/** Same columns, same order as the server's file (view-score-export-file.ts). */
const SUMMARY_PREVIEW: PreviewColumn[] = [
  { header: 'ผู้ถูกประเมิน', group: null, value: ({ row }) => row.target.name },
  { header: 'ประเภท', group: 'target', value: ({ row }) => typeOf(row) },
  { header: 'รหัส', group: 'target', value: ({ row }) => row.target.code },
  { header: 'รหัสวิชา', group: 'course', value: ({ row }) => row.assignment.course.course_code },
  { header: 'วิชา', group: 'course', value: ({ row }) => row.assignment.course.name },
  { header: 'ภาคเรียน', group: 'course', value: ({ row }) => termOf(row) },
  { header: 'งานประเมิน', group: 'assignment', value: ({ row }) => row.assignment.title },
  { header: 'รูปแบบ', group: 'assignment', value: ({ row }) => evaluationTypeMeta(row.assignment.evaluation_type).label },
  { header: 'คะแนนที่ได้', group: 'score', value: ({ row }) => row.result?.final_score ?? '' },
  { header: 'คะแนนเต็ม', group: 'score', value: ({ row }) => row.result?.max_score ?? '' },
  { header: 'คะแนน (%)', group: 'score', value: ({ row }) => row.result?.score_percent ?? '' },
  { header: 'ผลลัพธ์', group: 'result', value: ({ row }) => RESULT_STATE_META[row.resultState].label },
  { header: 'ผู้ประเมินส่งแล้ว', group: 'progress', value: ({ row }) => row.submittedCount },
  { header: 'ผู้ประเมินทั้งหมด', group: 'progress', value: ({ row }) => row.evaluatorCount },
  { header: 'คำนวณล่าสุด', group: 'progress', value: ({ row }) => (row.result?.calculated_at ? new Date(row.result.calculated_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '') },
];

const EVALUATOR_PREVIEW: PreviewColumn[] = [
  { header: 'ผู้ถูกประเมิน', group: null, value: ({ row }) => row.target.name },
  { header: 'ประเภท', group: 'target', value: ({ row }) => typeOf(row) },
  { header: 'รหัสวิชา', group: 'course', value: ({ row }) => row.assignment.course.course_code },
  { header: 'วิชา', group: 'course', value: ({ row }) => row.assignment.course.name },
  { header: 'ภาคเรียน', group: 'course', value: ({ row }) => termOf(row) },
  { header: 'งานประเมิน', group: 'assignment', value: ({ row }) => row.assignment.title },
  { header: 'รูปแบบ', group: 'assignment', value: ({ row }) => evaluationTypeMeta(row.assignment.evaluation_type).label },
  { header: 'ผู้ประเมิน', group: null, value: ({ row, match, index = 0 }) => (match ? evaluatorName(row.assignment, match, index) : '') },
  { header: 'สถานะ', group: 'result', value: ({ match }) => (match?.task.latest_response ? 'ส่งแล้ว' : 'ยังไม่ส่ง') },
  { header: 'คะแนนที่ได้', group: 'score', value: ({ match }) => match?.task.latest_response?.total_score ?? '' },
  { header: 'คะแนนเต็ม', group: 'score', value: ({ match }) => match?.task.latest_response?.max_score ?? '' },
  { header: 'คะแนน (%)', group: 'score', value: ({ match }) => match?.task.latest_response?.score_percent ?? '' },
  { header: 'ส่งเมื่อ', group: 'progress', value: ({ match }) => (match?.task.latest_response?.submitted_at ? new Date(match.task.latest_response.submitted_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '') },
  {
    header: 'คำตอบรายข้อ', group: 'answers',
    value: ({ row, match }) => {
      const response = match?.task.latest_response;
      if (!response) return '';
      return row.assignment.fields.map((field) => `${field.label}: ${answerText(field, response.answers.find((a) => a.field_id === field.id)?.value ?? null)}`).join(' / ');
    },
  },
];

/** A miniature of one sheet: header row in the file's purple and the first 3 rows. */
function SheetPreview({ sheet, rows, columns, includeAnswers }: { sheet: ExportSheet; rows: ScoreResultRow[]; columns: ExportColumnGroup[]; includeAnswers: boolean }) {
  const defs = (sheet === 'summary' ? SUMMARY_PREVIEW : EVALUATOR_PREVIEW).filter((c) => c.group === null || (c.group === 'answers' ? includeAnswers : columns.includes(c.group)));
  const data: PreviewRow[] = sheet === 'summary'
    ? rows.slice(0, 3).map((row) => ({ row }))
    : rows.flatMap((row) => row.matches.map((match, index) => ({ row, match, index }))).slice(0, 3);
  return (
    <Box sx={{ mt: 1 }}>
      <Typography variant="caption" sx={{ fontWeight: 600 }}>Sheet “{sheet === 'summary' ? 'สรุปผล' : 'รายผู้ประเมิน'}”</Typography>
      <Box sx={{ mt: 0.5, overflowX: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
        <Box component="table" sx={{ borderCollapse: 'collapse', fontSize: 11.5, whiteSpace: 'nowrap', '& td, & th': { px: 1, py: 0.5, borderRight: '1px solid', borderBottom: '1px solid', borderColor: 'divider', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' } }}>
          <thead><tr>{defs.map((c) => <Box component="th" key={c.header} sx={{ bgcolor: ACCENT.violet, color: 'common.white', fontWeight: 600, textAlign: 'left' }}>{c.header}</Box>)}</tr></thead>
          <tbody>
            {data.map((r, i) => <tr key={i}>{defs.map((c) => { const v = c.value(r); return <Box component="td" key={c.header} sx={{ bgcolor: i % 2 ? 'action.hover' : 'transparent' }}>{typeof v === 'number' ? v.toFixed(1).replace(/\.0$/, '') : v || ' '}</Box>; })}</tr>)}
            {!data.length && <tr><Box component="td" colSpan={defs.length}><EmptyState size="sm" title="ไม่มีข้อมูล" /></Box></tr>}
          </tbody>
        </Box>
      </Box>
    </Box>
  );
}
