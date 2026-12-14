'use client';

import * as React from 'react';
import { z } from 'zod';
import {
  Alert, Box, Dialog, DialogActions, DialogContent, DialogTitle, Grid, Radio, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import LockIcon from '@mui/icons-material/LockOutlined';
import CloseIcon from '@mui/icons-material/CloseRounded';
import SaveIcon from '@mui/icons-material/SaveOutlined';
import Button from '@/components/common/Button';
import type { RubricDto, RubricFormulaType, RubricMetadataDto, RubricScoringMode, SaveRubricInput, StatusDto } from '@/models';
import { ACTIVE_STATUS_CODE } from '@/models';
import { ACCENT } from '@/theme/accents';
import { FORMULA_HELP, FORMULA_LABEL, SCORING_MODE_META, num } from './rubricConfig';
import { zodFieldErrors, type FieldErrors } from '../formValidation';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import { alpha } from '@mui/material/styles';
import { confirmDiscard } from '@/components/academic-data/formKit';
import { uiPx } from '@/lib/fontScale';

const rubricInputSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อชุดเกณฑ์').max(500, 'ชื่อชุดเกณฑ์ต้องไม่เกิน 500 ตัวอักษร'),
  threshold: z.string().refine((value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100), 'เกณฑ์ผ่านต้องเป็นร้อยละ 0–100'),
});

/**
 * Create/edit one rubric — its name, formula and pass threshold. Mounted only
 * while open (`{rubricOpen && <RubricDialog … />}`) so the local state resets
 * from `initial` on every open.
 */
export default function RubricDialog({ open, initial, metadata, saving, onClose, onSave }: {
  open: boolean;
  initial: RubricDto | null;
  statuses?: StatusDto[];
  metadata: RubricMetadataDto;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveRubricInput) => Promise<void>;
}) {
  const [name, setName] = React.useState(initial?.name ?? 'เกณฑ์การประเมิน');
  const [description, setDescription] = React.useState(initial?.description ?? '');
  const [scoringMode, setScoringMode] = React.useState<RubricScoringMode | null>(initial?.scoring_mode ?? null);
  // The mode decides what every criterion stores, so it is locked once one exists.
  const modeLocked = Boolean(initial?.rubric_criteria.length);
  const [formula, setFormula] = React.useState<RubricFormulaType>(initial?.formula_type ?? 'weighted_average');
  const [threshold, setThreshold] = React.useState(initial?.pass_threshold == null ? '' : String(initial.pass_threshold));
  const [errors, setErrors] = React.useState<FieldErrors>({});
  // 0% would pass everyone, so it means the same as no threshold and is saved as none.
  const noThreshold = threshold.trim() === '' || Number(threshold) === 0;
  const isDirty = name !== (initial?.name ?? 'เกณฑ์การประเมิน')
    || description !== (initial?.description ?? '')
    || scoringMode !== (initial?.scoring_mode ?? null)
    || formula !== (initial?.formula_type ?? 'weighted_average')
    || threshold !== (initial?.pass_threshold == null ? '' : String(initial.pass_threshold));
  const close = async () => {
    if (saving) return;
    if (await confirmDiscard(isDirty)) onClose();
  };
  /** Rubrics are always saved ready to use; the form version's own draft state guards edits. */
  const submit = () => {
    const result = rubricInputSchema.safeParse({ name, threshold });
    if (!result.success || !scoringMode) {
      setErrors({
        ...(result.success ? {} : zodFieldErrors(result.error)),
        ...(scoringMode ? {} : { scoringMode: 'กรุณาเลือกวิธีให้คะแนน' }),
      });
      return;
    }
    setErrors({});
    void onSave({ status_code: ACTIVE_STATUS_CODE, name: name.trim(), description: description.trim() || undefined, formula_type: formula, scoring_mode: scoringMode, pass_threshold: noThreshold ? null : num(threshold) });
  };
  return (
    <Dialog open={open} onClose={() => void close()} fullWidth maxWidth="sm" data-testid="rubric-editor-dialog">
      <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: uiPx(40), height: uiPx(40), display: 'grid', placeItems: 'center', borderRadius: 2.25, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.1) }}>
            <RuleOutlinedIcon />
          </Box>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.3 }}>{initial ? 'แก้ไขชุดเกณฑ์' : 'สร้างชุดเกณฑ์ใหม่'}</Typography>
            <Typography variant="body2" color="text.secondary">ชื่อ คำอธิบาย สูตรคำนวณ และเกณฑ์ผ่านของชุดเกณฑ์</Typography>
          </Box>
          <Button variant="quiet" color={ACCENT.slate} iconOnly startIcon={CloseIcon} onClick={() => void close()} disabled={saving} aria-label="ปิด" data-testid="rubric-editor-close-icon-button" />
        </Stack>
      </DialogTitle>
      <DialogContent sx={{ p: 0 }}>
      <Stack spacing={2.5} sx={{ p: { xs: 2, sm: 3 } }}>
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
            วิธีให้คะแนน <Box component="span" sx={{ color: 'error.main' }}>*</Box>
          </Typography>
          <Grid container spacing={1.5}>
            {(['FIELD', 'LEVEL'] as const).map((mode) => {
              const meta = SCORING_MODE_META[mode];
              const selected = scoringMode === mode;
              const disabled = modeLocked && !selected;
              return (
                <Grid key={mode} size={{ xs: 12, sm: 6 }}>
                  <Stack
                    direction="row"
                    spacing={1}
                    data-testid={`rubric-editor-mode-${mode.toLowerCase()}-option`}
                    onClick={() => { if (!modeLocked) { setScoringMode(mode); setErrors((current) => ({ ...current, scoringMode: '' })); } }}
                    sx={(theme) => ({
                      height: '100%',
                      alignItems: 'flex-start',
                      p: 1.5,
                      borderRadius: 1.5,
                      border: '1px solid',
                      borderColor: selected ? alpha(theme.palette.primary.main, 0.4) : errors.scoringMode ? 'error.main' : 'divider',
                      bgcolor: selected ? alpha(theme.palette.primary.main, 0.05) : 'transparent',
                      cursor: modeLocked ? 'default' : 'pointer',
                      opacity: disabled ? 0.45 : 1,
                      transition: 'background-color .12s ease, border-color .12s ease',
                      '&:hover': modeLocked ? {} : { borderColor: 'primary.main' },
                    })}
                  >
                    <Radio size="small" checked={selected} disabled={modeLocked && !selected} sx={{ p: 0, mt: 0.15, pointerEvents: 'none' }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <meta.Icon sx={{ fontSize: 18, color: selected ? 'primary.main' : 'text.secondary' }} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{meta.label}</Typography>
                        {modeLocked && selected && <LockIcon sx={{ fontSize: 14, color: 'text.secondary' }} />}
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>{meta.description}</Typography>
                    </Box>
                  </Stack>
                </Grid>
              );
            })}
          </Grid>
          {errors.scoringMode && <Typography data-testid="rubric-editor-mode-error" variant="caption" color="error" sx={{ display: 'block', mt: 0.75 }}>{errors.scoringMode}</Typography>}
          {modeLocked && <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>ล็อกวิธีให้คะแนนแล้วเพราะมีเกณฑ์อยู่ ลบเกณฑ์ทั้งหมดก่อนหากต้องการเปลี่ยน</Typography>}
        </Box>
        <TextField label="ชื่อชุดเกณฑ์" required placeholder="เช่น เกณฑ์ประเมินผลการทำงานกลุ่ม" value={name} onChange={(e) => setName(e.target.value)} error={Boolean(errors.name)} helperText={errors.name} slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'rubric-editor-name-input' } }} />
        <TextField label="คำอธิบาย" placeholder="อธิบายวัตถุประสงค์หรือวิธีใช้ชุดเกณฑ์" multiline minRows={2} value={description} onChange={(e) => setDescription(e.target.value)} slotProps={{ htmlInput: { 'data-testid': 'rubric-editor-description-input' } }} />
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 7 }}><TextField select fullWidth label="สูตรคำนวณ" value={formula} onChange={(e) => setFormula(e.target.value as RubricFormulaType)} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'rubric-editor-formula-select' } as React.HTMLAttributes<HTMLDivElement> } }}>{metadata.formula_types.map((item) => <MenuItem key={item} value={item}>{FORMULA_LABEL[item]}</MenuItem>)}</TextField></Grid>
          <Grid size={{ xs: 12, sm: 5 }}><TextField fullWidth label="เกณฑ์ผ่าน (ไม่บังคับ)" placeholder="ไม่กำหนด" type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} error={Boolean(errors.threshold)} helperText={errors.threshold ?? (noThreshold ? 'เว้นว่างหรือ 0 ไม่ตัดสินผ่าน/ไม่ผ่าน ผลจะแสดงเป็นคะแนนอย่างเดียว' : `ผ่านเมื่อได้คะแนนตั้งแต่ ${threshold}% ขึ้นไป`)} slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01, 'data-testid': 'rubric-editor-threshold-input' }, input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }} /></Grid>
        </Grid>
        <Alert severity="info">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>{FORMULA_LABEL[formula]}</Typography>
          <Typography variant="caption" sx={{ display: 'block' }}>{FORMULA_HELP[formula]}</Typography>
          <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>ชุดเกณฑ์นี้จะผูกกับเวอร์ชันที่เลือกอยู่ และแก้ไขไม่ได้หลังเผยแพร่เวอร์ชัน</Typography>
        </Alert>
      </Stack>
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} data-testid="rubric-editor-cancel-button" onClick={() => void close()} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} loading={saving} disabled={saving} startIcon={SaveIcon} data-testid="rubric-editor-save-button" onClick={submit}>
          บันทึก
        </Button>
      </DialogActions>
    </Dialog>
  );
}
