'use client';

import * as React from 'react';
import { z } from 'zod';
import {
  Alert, Box, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, Grid, InputAdornment, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import LockIcon from '@mui/icons-material/LockOutlined';
import Button from '@/components/common/Button';
import type { RubricDto, RubricFormulaType, RubricMetadataDto, RubricScoringMode, SaveRubricInput, StatusDto } from '@/models';
import { ACTIVE_STATUS_CODE, DRAFT_STATUS_CODE } from '@/models';
import { ACCENT } from '@/theme/accents';
import { FORMULA_HELP, FORMULA_LABEL, SCORING_MODE_META, num } from './rubricConfig';
import { zodFieldErrors, type FieldErrors } from '../formValidation';
import RuleOutlinedIcon from '@mui/icons-material/RuleOutlined';
import SectionHeader from '@/components/common/SectionHeader';

const rubricInputSchema = z.object({
  name: z.string().trim().min(1, 'กรุณากรอกชื่อชุดเกณฑ์').max(500, 'ชื่อชุดเกณฑ์ต้องไม่เกิน 500 ตัวอักษร'),
  threshold: z.string().refine((value) => value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100), 'เกณฑ์ผ่านต้องเป็นร้อยละ 0–100'),
});

/**
 * Create/edit one rubric — its name, formula and pass threshold. Mounted only
 * while open (`{rubricOpen && <RubricDialog … />}`) so the local state resets
 * from `initial` on every open.
 */
export default function RubricDialog({ open, initial, statuses, metadata, saving, onClose, onSave }: {
  open: boolean;
  initial: RubricDto | null;
  statuses: StatusDto[];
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
  // Which footer button is saving, so only that one shows the spinner.
  const [savingAs, setSavingAs] = React.useState<string | null>(null);
  const canSaveDraft = statuses.some((item) => item.code === DRAFT_STATUS_CODE);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  /** The footer button picks the status: draft, or active (usable by assignments). */
  const submit = (statusCode: string) => {
    const result = rubricInputSchema.safeParse({ name, threshold });
    if (!result.success || !scoringMode) {
      setErrors({
        ...(result.success ? {} : zodFieldErrors(result.error)),
        ...(scoringMode ? {} : { scoringMode: 'กรุณาเลือกวิธีให้คะแนน' }),
      });
      return;
    }
    setErrors({});
    setSavingAs(statusCode);
    void onSave({ status_code: statusCode, name: name.trim(), description: description.trim() || undefined, formula_type: formula, scoring_mode: scoringMode, pass_threshold: threshold === '' ? undefined : num(threshold) });
  };
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" data-testid="rubric-editor-dialog">
      <DialogTitle><SectionHeader icon={RuleOutlinedIcon} title={initial ? 'แก้ไขชุดเกณฑ์' : 'สร้างชุดเกณฑ์ใหม่'} description="ชื่อ คำอธิบาย สูตรคำนวณ และเกณฑ์ผ่านของชุดเกณฑ์" /></DialogTitle>
      <DialogContent dividers><Stack spacing={2.25} sx={{ pt: 0.5 }}>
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
                  <ButtonBase
                    disabled={disabled || modeLocked}
                    data-testid={`rubric-editor-mode-${mode.toLowerCase()}-option`}
                    onClick={() => { setScoringMode(mode); setErrors((current) => ({ ...current, scoringMode: '' })); }}
                    sx={{
                      width: '100%', height: '100%', textAlign: 'left', alignItems: 'flex-start', justifyContent: 'flex-start',
                      p: 1.75, borderRadius: 1.25, border: 2,
                      borderColor: selected ? 'primary.main' : errors.scoringMode ? 'error.main' : 'divider',
                      bgcolor: selected ? 'action.selected' : 'transparent',
                      opacity: disabled ? 0.45 : 1,
                    }}
                  >
                    <Stack spacing={0.5}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <meta.Icon fontSize="small" color={selected ? 'primary' : 'action'} />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{meta.label}</Typography>
                        {modeLocked && selected && <LockIcon sx={{ fontSize: 14, color: 'text.secondary' }} />}
                      </Stack>
                      <Typography variant="caption" color="text.secondary">{meta.description}</Typography>
                    </Stack>
                  </ButtonBase>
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
          <Grid size={{ xs: 12, sm: 5 }}><TextField fullWidth label="เกณฑ์ผ่าน (%)" placeholder="เช่น 60" type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} error={Boolean(errors.threshold)} helperText={errors.threshold ?? 'ผ่านเมื่อได้คะแนนร้อยละตั้งแต่ค่านี้'} slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01, 'data-testid': 'rubric-editor-threshold-input' }, input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }} /></Grid>
        </Grid>
        <Alert severity="info">
          <Typography variant="body2" sx={{ fontWeight: 500 }}>{FORMULA_LABEL[formula]}</Typography>
          <Typography variant="caption">{FORMULA_HELP[formula]}</Typography>
        </Alert>
        <Alert severity="info">ชุดเกณฑ์นี้จะผูกกับเวอร์ชันที่เลือกอยู่ และแก้ไขไม่ได้หลังเผยแพร่เวอร์ชัน</Alert>
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} data-testid="rubric-editor-cancel-button" onClick={onClose} disabled={saving}>ยกเลิก</Button>
        {canSaveDraft && (
          <Button variant="solid" color={ACCENT.slate} loading={saving && savingAs === DRAFT_STATUS_CODE} disabled={saving} data-testid="rubric-editor-save-draft-button" onClick={() => submit(DRAFT_STATUS_CODE)}>
            บันทึกฉบับร่าง
          </Button>
        )}
        <Button variant="solid" color={ACCENT.green} loading={saving && savingAs === ACTIVE_STATUS_CODE} disabled={saving} data-testid="rubric-editor-save-button" onClick={() => submit(ACTIVE_STATUS_CODE)}>
          บันทึกและพร้อมใช้
        </Button>
      </DialogActions>
    </Dialog>
  );
}
