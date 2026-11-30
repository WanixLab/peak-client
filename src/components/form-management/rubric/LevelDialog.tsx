'use client';

import * as React from 'react';
import { z } from 'zod';
import { Dialog, DialogActions, DialogContent, DialogTitle, Grid, Stack, TextField } from '@mui/material';
import Button from '@/components/common/Button';
import type { RubricLevelDto, SaveRubricLevelInput } from '@/models';
import { ACCENT } from '@/theme/accents';
import { zodFieldErrors, type FieldErrors } from '../formValidation';
import LeaderboardOutlinedIcon from '@mui/icons-material/LeaderboardOutlined';
import SectionHeader from '@/components/common/SectionHeader';

const levelInputSchema = z.object({
  levelNo: z.string().refine((value) => Number.isInteger(Number(value)) && Number(value) >= 1, 'ระดับต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป'),
  score: z.string().refine((value) => value.trim() !== '' && Number.isFinite(Number(value)), 'กรุณากรอกคะแนนเป็นตัวเลข'),
  label: z.string().trim().min(1, 'กรุณากรอกชื่อระดับ'),
});

/**
 * Create/edit one level of a `rubric`-mode criterion — the choices an
 * evaluator picks between, each carrying the score it awards.
 */
export default function LevelDialog({ open, initial, nextNo, saving, onClose, onSave }: {
  open: boolean;
  initial: RubricLevelDto | null;
  /** One past the criterion's highest `level_no`, used as the default for a new level. */
  nextNo: number;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveRubricLevelInput) => Promise<void>;
}) {
  const [levelNo, setLevelNo] = React.useState(String(initial?.level_no ?? nextNo));
  const [score, setScore] = React.useState(String(initial?.score ?? nextNo));
  const [label, setLabel] = React.useState(initial?.label ?? '');
  const [description, setDescription] = React.useState(initial?.description ?? '');
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const submit = () => {
    const result = levelInputSchema.safeParse({ levelNo, score, label });
    if (!result.success) {
      setErrors(zodFieldErrors(result.error));
      return;
    }
    setErrors({});
    void onSave({ level_no: Number(levelNo), score: Number(score), label: label.trim(), description: description.trim() || undefined, sort_order: initial?.sort_order ?? Number(levelNo) });
  };
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" data-testid="level-editor-dialog">
      <DialogTitle><SectionHeader icon={LeaderboardOutlinedIcon} title={initial ? 'แก้ไขระดับคะแนน' : 'เพิ่มระดับคะแนน'} description="ลำดับ คะแนน และคำอธิบายพฤติกรรมของระดับนี้" /></DialogTitle>
      <DialogContent dividers><Stack spacing={2.25} sx={{ pt: 0.5 }}>
        <Grid container spacing={2}>
          <Grid size={{ xs: 6 }}><TextField fullWidth label="ระดับที่" placeholder="เช่น 1" required type="number" value={levelNo} onChange={(e) => setLevelNo(e.target.value)} error={Boolean(errors.levelNo)} helperText={errors.levelNo} slotProps={{ htmlInput: { min: 1, step: 1, 'data-testid': 'level-editor-level-no-input' } }} /></Grid>
          <Grid size={{ xs: 6 }}><TextField fullWidth label="คะแนน" placeholder="เช่น 5" required type="number" value={score} onChange={(e) => setScore(e.target.value)} error={Boolean(errors.score)} helperText={errors.score} slotProps={{ htmlInput: { step: 0.01, 'data-testid': 'level-editor-score-input' } }} /></Grid>
        </Grid>
        <TextField label="ชื่อระดับ" required placeholder="เช่น ดีมาก" value={label} onChange={(e) => setLabel(e.target.value)} error={Boolean(errors.label)} helperText={errors.label} slotProps={{ htmlInput: { 'data-testid': 'level-editor-label-input' } }} />
        <TextField label="คำอธิบายพฤติกรรม" placeholder="อธิบายพฤติกรรมหรือผลงานที่คาดหวังในระดับนี้" multiline minRows={3} value={description} onChange={(e) => setDescription(e.target.value)} slotProps={{ htmlInput: { 'data-testid': 'level-editor-description-input' } }} />
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} data-testid="level-editor-cancel-button" onClick={onClose} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} loading={saving} data-testid="level-editor-save-button" onClick={submit}>บันทึกระดับคะแนน</Button>
      </DialogActions>
    </Dialog>
  );
}
