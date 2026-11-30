'use client';

import * as React from 'react';
import {
  Alert, Box, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid, Stack, TextField, Typography,
} from '@mui/material';
import Button from '@/components/common/Button';
import type { SaveCriterionFieldScoringInput } from '@/models';
import { ACCENT } from '@/theme/accents';
import type { FieldChoice } from './rubricConfig';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import SectionHeader from '@/components/common/SectionHeader';

const isNumber = (value: string) => value.trim() !== '' && Number.isFinite(Number(value));

/**
 * Edit the scores of the question a `field`-mode criterion is linked to — the
 * score of every option for a choice question, or the min/max range for a
 * number question.
 *
 * The values are still stored on the form version (`form_field_options.score`,
 * `form_field_scoring`), but this is the only place they are edited, so the
 * Form Builder only decides *which* questions are scored.
 */
export default function FieldScoringDialog({ open, field, saving, onClose, onSave }: {
  open: boolean;
  field: FieldChoice;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveCriterionFieldScoringInput) => Promise<void>;
}) {
  const optionMode = field.scoringType === 'option';
  const [scores, setScores] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(field.options.map((option) => [option.id, option.score == null ? '' : String(option.score)])),
  );
  const [minScore, setMinScore] = React.useState(field.minScore == null ? '' : String(field.minScore));
  const [maxScore, setMaxScore] = React.useState(field.maxScore == null ? '' : String(field.maxScore));
  const [canUseDecimal, setCanUseDecimal] = React.useState(field.canUseDecimal);
  const [error, setError] = React.useState<string | null>(null);

  const submit = () => {
    if (optionMode) {
      if (field.options.some((option) => !isNumber(scores[option.id] ?? ''))) {
        setError('กรุณากรอกคะแนนเป็นตัวเลขให้ครบทุกตัวเลือก');
        return;
      }
      const values = field.options.map((option) => Number(scores[option.id]));
      setError(null);
      // The range of a choice question is just its lowest and highest option.
      void onSave({
        options: field.options.map((option, index) => ({ id: option.id, score: values[index] })),
        min_score: Math.min(...values),
        max_score: Math.max(...values),
        can_use_decimal: values.some((value) => !Number.isInteger(value)),
      });
      return;
    }
    if ((minScore !== '' && !isNumber(minScore)) || (maxScore !== '' && !isNumber(maxScore))) {
      setError('คะแนนต่ำสุดและสูงสุดต้องเป็นตัวเลข');
      return;
    }
    if (minScore !== '' && maxScore !== '' && Number(minScore) > Number(maxScore)) {
      setError('คะแนนต่ำสุดต้องไม่มากกว่าคะแนนสูงสุด');
      return;
    }
    setError(null);
    void onSave({
      min_score: minScore === '' ? null : Number(minScore),
      max_score: maxScore === '' ? null : Number(maxScore),
      can_use_decimal: canUseDecimal,
    });
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" data-testid="field-scoring-dialog">
      <DialogTitle><SectionHeader icon={CalculateOutlinedIcon} title="ตั้งคะแนนของคำถาม" description="กำหนดคะแนนของแต่ละตัวเลือก หรือช่วงคะแนนของคำถาม" /></DialogTitle>
      <DialogContent dividers><Stack spacing={2.25} sx={{ pt: 0.5 }}>
        <Box>
          <Typography variant="caption" color="text.secondary">{field.section}</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{field.label}</Typography>
        </Box>
        {optionMode ? (
          <Stack spacing={1}>
            <SectionHeader level={2} title="คะแนนของแต่ละตัวเลือก" />
            {field.options.map((option, index) => (
              <Box key={option.id} sx={{ display: 'grid', gridTemplateColumns: '22px minmax(0, 1fr) 112px', gap: 1, alignItems: 'center' }}>
                <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>{index + 1}</Typography>
                <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{option.label}</Typography>
                <TextField
                  size="small"
                  type="number"
                  value={scores[option.id] ?? ''}
                  placeholder="เช่น 5"
                  onChange={(event) => setScores((current) => ({ ...current, [option.id]: event.target.value }))}
                  slotProps={{ htmlInput: { step: 'any', 'aria-label': `คะแนนของ ${option.label}`, 'data-testid': 'field-scoring-option-score-input' } }}
                />
              </Box>
            ))}
          </Stack>
        ) : (
          <>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}><TextField fullWidth label="คะแนนต่ำสุด" type="number" placeholder="เช่น 0" value={minScore} onChange={(e) => setMinScore(e.target.value)} slotProps={{ htmlInput: { step: 'any', 'data-testid': 'field-scoring-min-input' } }} /></Grid>
              <Grid size={{ xs: 6 }}><TextField fullWidth label="คะแนนเต็ม" type="number" placeholder="เช่น 10" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} slotProps={{ htmlInput: { step: 'any', 'data-testid': 'field-scoring-max-input' } }} /></Grid>
            </Grid>
            <FormControlLabel control={<Checkbox checked={canUseDecimal} onChange={(_, checked) => setCanUseDecimal(checked)} slotProps={{ input: { 'data-testid': 'field-scoring-decimal-checkbox' } as React.InputHTMLAttributes<HTMLInputElement> }} />} label="อนุญาตคะแนนทศนิยม" />
          </>
        )}
        {error && <Alert severity="error">{error}</Alert>}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} data-testid="field-scoring-cancel-button" onClick={onClose} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} loading={saving} data-testid="field-scoring-save-button" onClick={submit}>บันทึกคะแนน</Button>
      </DialogActions>
    </Dialog>
  );
}
