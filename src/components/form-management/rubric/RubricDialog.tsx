'use client';

import * as React from 'react';
import { z } from 'zod';
import {
  Alert, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import Button from '@/components/common/Button';
import type { RubricDto, RubricFormulaType, RubricMetadataDto, SaveRubricInput, StatusDto } from '@/models';
import { ACTIVE_STATUS_CODE, DRAFT_STATUS_CODE } from '@/models';
import { ACCENT } from '@/theme/accents';
import { FORMULA_HELP, FORMULA_LABEL, num } from './rubricConfig';
import { zodFieldErrors, type FieldErrors } from '../formValidation';

const rubricInputSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อ Rubric').max(500, 'ชื่อ Rubric ต้องไม่เกิน 500 ตัวอักษร'),
  statusCode: z.string().min(1, 'กรุณาเลือกสถานะ'),
  threshold: z.string().refine((value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0), 'คะแนนผ่านต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป'),
});

/**
 * Create/edit one rubric — its name, formula and pass threshold. Mounted only
 * while open (`{rubricOpen && <RubricDialog … />}`) so the local state resets
 * from `initial` on every open.
 */
export default function RubricDialog({ open, initial, statuses, metadata, formHasWeights, saving, onClose, onSave }: {
  open: boolean;
  initial: RubricDto | null;
  statuses: StatusDto[];
  metadata: RubricMetadataDto;
  /** The form already carries per-question weights — a non-weighted formula would ignore them. */
  formHasWeights: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveRubricInput) => Promise<void>;
}) {
  const [name, setName] = React.useState(initial?.name ?? 'เกณฑ์การประเมิน');
  const [description, setDescription] = React.useState(initial?.description ?? '');
  const [formula, setFormula] = React.useState<RubricFormulaType>(initial?.formula_type ?? 'weighted_average');
  const [threshold, setThreshold] = React.useState(initial?.pass_threshold == null ? '' : String(initial.pass_threshold));
  const [statusCode, setStatusCode] = React.useState(initial?.statuses.code ?? statuses.find((item) => item.code === DRAFT_STATUS_CODE)?.code ?? statuses[0]?.code ?? '');
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const submit = () => {
    const result = rubricInputSchema.safeParse({ name, statusCode, threshold });
    if (!result.success) {
      setErrors(zodFieldErrors(result.error));
      return;
    }
    setErrors({});
    void onSave({ status_code: statusCode, name: name.trim(), description: description.trim() || undefined, formula_type: formula, pass_threshold: threshold === '' ? undefined : num(threshold) });
  };
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 600 }}>{initial ? 'แก้ไข Rubric' : 'สร้าง Rubric ใหม่'}</DialogTitle>
      <DialogContent dividers><Stack spacing={2.25} sx={{ pt: 0.5 }}>
        <TextField label="ชื่อ Rubric" required placeholder="เช่น เกณฑ์ประเมินผลการทำงานกลุ่ม" value={name} onChange={(e) => setName(e.target.value)} error={Boolean(errors.name)} helperText={errors.name} slotProps={{ htmlInput: { maxLength: 500 } }} />
        <TextField label="คำอธิบาย" placeholder="อธิบายวัตถุประสงค์หรือวิธีใช้ Rubric" multiline minRows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 7 }}><TextField select fullWidth label="สูตรคำนวณ" value={formula} onChange={(e) => setFormula(e.target.value as RubricFormulaType)}>{metadata.formula_types.map((item) => <MenuItem key={item} value={item}>{FORMULA_LABEL[item]}</MenuItem>)}</TextField></Grid>
          <Grid size={{ xs: 12, sm: 5 }}><TextField fullWidth label="คะแนนผ่าน" placeholder="เช่น 60" type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} error={Boolean(errors.threshold)} helperText={errors.threshold} slotProps={{ htmlInput: { min: 0, step: 0.01 } }} /></Grid>
        </Grid>
        <Alert severity={formHasWeights && !formula.startsWith('weighted') ? 'warning' : 'info'}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>{FORMULA_LABEL[formula]}</Typography>
          <Typography variant="caption">{FORMULA_HELP[formula]}{formHasWeights && !formula.startsWith('weighted') ? ' น้ำหนักที่ตั้งไว้ใน Form จะไม่ถูกนำมาใช้กับสูตรนี้' : ''}</Typography>
        </Alert>
        <TextField select label="สถานะ" required value={statusCode} onChange={(e) => setStatusCode(e.target.value)} error={Boolean(errors.statusCode)} helperText={errors.statusCode}>{statuses.filter((item) => [DRAFT_STATUS_CODE, ACTIVE_STATUS_CODE].includes(item.code)).map((item) => <MenuItem key={item.code} value={item.code}>{item.name}</MenuItem>)}</TextField>
        <Alert severity="info">Rubric นี้จะผูกกับเวอร์ชันที่เลือกอยู่ และแก้ไขไม่ได้หลังเผยแพร่เวอร์ชัน</Alert>
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} loading={saving} onClick={submit}>บันทึก Rubric</Button>
      </DialogActions>
    </Dialog>
  );
}
