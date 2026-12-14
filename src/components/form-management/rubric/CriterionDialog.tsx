'use client';

import * as React from 'react';
import { z } from 'zod';
import {
  Alert, Autocomplete, Avatar, Box, Card, CardActionArea, Dialog, DialogActions,
  DialogContent, DialogTitle, Grid, Stack, TextField, Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/CheckCircleRounded';
import FormulaIcon from '@mui/icons-material/FunctionsOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import type { RubricCriterionDto, RubricMetadataDto, RubricScoringMode, SaveRubricCriterionInput } from '@/models';
import { ACCENT } from '@/theme/accents';
import { SCORING_MODE_META, SCORING_TYPE_LABEL, fieldScoreSummary, num, type FieldChoice } from './rubricConfig';
import { zodFieldErrors, type FieldErrors } from '../formValidation';
import ChecklistRtlOutlinedIcon from '@mui/icons-material/ChecklistRtlOutlined';
import SectionHeader from '@/components/common/SectionHeader';
import { uiPx } from '@/lib/fontScale';

const criterionInputSchema = z.object({
  label: z.string().trim().min(1, 'กรุณากรอกชื่อหัวข้อ').max(500, 'ชื่อหัวข้อต้องไม่เกิน 500 ตัวอักษร'),
  weight: z.string().min(1, 'กรุณากรอกน้ำหนัก').refine((value) => Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100, 'น้ำหนักต้องอยู่ระหว่าง 0–100'),
  fieldId: z.string(),
  sourceMode: z.enum(['field', 'rubric']),
  otherWeight: z.number(),
}).superRefine((value, context) => {
  if (value.sourceMode === 'field' && !value.fieldId) {
    context.addIssue({ code: 'custom', path: ['fieldId'], message: 'กรุณาเลือกคำถามที่มีการตั้งค่าคะแนน' });
  }
  if (value.otherWeight + num(value.weight) > 100.001) {
    context.addIssue({ code: 'custom', path: ['weight'], message: `น้ำหนักรวมต้องไม่เกิน 100% (ปัจจุบัน ${(value.otherWeight + num(value.weight)).toFixed(2)}%)` });
  }
});

/**
 * Create/edit one criterion of a rubric.
 *
 * How it scores follows the rubric's `scoringMode`, chosen when the rubric
 * was created:
 *  - `LEVEL` — the evaluator picks a level (ดีมาก / ดี / พอใช้); levels are
 *    added afterwards or seeded from a template.
 *  - `FIELD` — the score comes from a scored question of the form; its option
 *    scores / range are edited from the criterion card afterwards.
 *
 * Either way the weight is typed here: the rubric is the only place it lives.
 */
export default function CriterionDialog({ open, initial, fields, levelTemplates, scoringMode, otherWeight, nextOrder, saving, onClose, onSave }: {
  open: boolean;
  initial: RubricCriterionDto | null;
  fields: FieldChoice[];
  /** Total weight of the rubric's *other* criteria — the new value must fit under 100%. */
  otherWeight: number;
  levelTemplates: RubricMetadataDto['level_templates'];
  scoringMode: RubricScoringMode;
  nextOrder: number;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveRubricCriterionInput) => Promise<void>;
}) {
  const [fieldId, setFieldId] = React.useState(initial?.field_id ?? '');
  const sourceMode = scoringMode === 'FIELD' ? 'field' : 'rubric';
  const modeMeta = SCORING_MODE_META[scoringMode];
  const [label, setLabel] = React.useState(initial?.label ?? '');
  const [description, setDescription] = React.useState(initial?.description ?? '');
  const [weight, setWeight] = React.useState(
    initial ? String(initial.weight) : String(Number(Math.max(0, 100 - otherWeight).toFixed(2))),
  );
  const [levelTemplateCode, setLevelTemplateCode] = React.useState<'' | 'five_level' | 'three_level'>('');
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const changeField = (id: string) => {
    setFieldId(id);
    const field = fields.find((item) => item.id === id);
    if (field && !label.trim()) setLabel(field.label);
  };
  const selectedField = fields.find((item) => item.id === fieldId) ?? null;
  const sectionNo = React.useMemo(() => {
    const order = new Map<string, number>();
    fields.forEach((field) => { if (!order.has(field.section)) order.set(field.section, order.size + 1); });
    return order;
  }, [fields]);
  const submit = () => {
    const result = criterionInputSchema.safeParse({ label, weight, fieldId, sourceMode, otherWeight });
    if (!result.success) {
      setErrors(zodFieldErrors(result.error));
      return;
    }
    setErrors({});
    void onSave({ field_id: sourceMode === 'field' ? fieldId : null, label: label.trim(), description: description.trim() || undefined, weight: num(weight), sort_order: initial?.sort_order ?? nextOrder, level_template_code: sourceMode === 'rubric' && !initial && levelTemplateCode ? levelTemplateCode : undefined });
  };
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm" data-testid="criterion-editor-dialog">
      <DialogTitle><SectionHeader icon={ChecklistRtlOutlinedIcon} title={initial ? 'แก้ไขหัวข้อเกณฑ์' : 'เพิ่มหัวข้อเกณฑ์'} description="คำถามที่ใช้คิดคะแนน ชื่อหัวข้อ และน้ำหนักในชุดเกณฑ์" /></DialogTitle>
      <DialogContent dividers><Stack spacing={2.25} sx={{ pt: 0.5 }}>
        <Alert severity="info" icon={<modeMeta.Icon />}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{modeMeta.label}</Typography>
          <Typography variant="caption">{sourceMode === 'field' ? 'เลือกคำถามที่มีคะแนน คะแนนของหัวข้อนี้มาจากคำตอบของคำถามนั้น' : 'ผู้ประเมินเลือกระดับของหัวข้อนี้เองตอนประเมิน'}</Typography>
        </Alert>
        {sourceMode === 'field' ? fields.length ? (
          <Autocomplete
            options={fields}
            value={selectedField}
            onChange={(_, field) => changeField(field?.id ?? '')}
            getOptionLabel={(field) => `${field.section} (${field.label})`}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            filterOptions={(options, state) => {
              const keyword = state.inputValue.trim().toLocaleLowerCase('th');
              if (!keyword) return options;
              return options.filter((field) => `${field.section} ${field.label}`.toLocaleLowerCase('th').includes(keyword));
            }}
            noOptionsText="ไม่พบคำถามที่ตั้งค่าคะแนน"
            slotProps={{ listbox: { sx: { p: 1, display: "flex", flexDirection: "column", gap: 0.75, "& > li": { flexShrink: 0 } } } }}
            renderOption={(props, field, { selected }) => {
              const { key, ...optionProps } = props;
              const range = field.minScore != null || field.maxScore != null
                ? `${field.minScore ?? '-'}–${field.maxScore ?? '-'} คะแนน`
                : null;
              return (
                <Box
                  component="li"
                  key={key}
                  {...optionProps}
                  data-testid="select-option"
                  sx={{
                    alignItems: 'center !important',
                    gap: 1.5,
                    py: '12px !important',
                    px: '12px !important',
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: selected ? ACCENT.violet : 'divider',
                    bgcolor: selected ? `${alpha(ACCENT.violet, 0.08)} !important` : undefined,
                  }}
                >
                  <Avatar sx={{ width: uiPx(30), height: uiPx(30), flexShrink: 0, fontSize: 13, fontWeight: 600, bgcolor: alpha(ACCENT.violet, 0.12), color: ACCENT.violet }}>
                    {sectionNo.get(field.section)}
                  </Avatar>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "text.primary", whiteSpace: 'normal', lineHeight: 1.45 }}>{field.section}</Typography>
                    <Stack direction="row" sx={{ mt: 0.5, gap: 0.75, alignItems: 'center', flexWrap: 'wrap' }}>
                      <FormulaIcon sx={{ fontSize: 15, color: ACCENT.cyan }} />
                      <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'normal' }}>{field.label}</Typography>
                      <Chip label={SCORING_TYPE_LABEL[field.scoringType ?? ''] ?? 'คำถามให้คะแนน'} size="sm" color={ACCENT.cyan} variant="plain" />
                      {range && <Typography variant="caption" color="text.secondary">{range}</Typography>}
                    </Stack>
                  </Box>
                  {selected && <CheckIcon sx={{ fontSize: 20, color: ACCENT.violet, mt: 0.25 }} />}
                </Box>
              );
            }}
            renderInput={(params) => <TextField {...params} required label="ค้นหาและเลือกคำถามให้คะแนน" placeholder="พิมพ์ชื่อ Section หรือคำถาม" slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, 'data-testid': 'criterion-editor-field-input' } }} error={Boolean(errors.fieldId)} helperText={errors.fieldId} />}
          />
        ) : <Alert severity="warning">Version นี้ยังไม่มีคำถามที่เปิดให้คะแนน กรุณาเปิด “นำคำตอบข้อนี้ไปคิดคะแนน” ใน Form Builder แล้วกลับมาเพิ่มหัวข้อ</Alert> : (
          <Alert severity="info">หลังบันทึกหัวข้อ ให้เพิ่มระดับคะแนนอย่างน้อย 1 ระดับ ระบบจะใช้คะแนนจากระดับชุดเกณฑ์และไม่คำนวณคะแนนคำตอบซ้ำ</Alert>
        )}
        {sourceMode === 'field' && selectedField && (
          <Alert severity="success" icon={<CheckIcon />}>
            คะแนนปัจจุบัน: {fieldScoreSummary(selectedField)} แก้ได้ที่ปุ่ม “ตั้งคะแนน” ในการ์ดหัวข้อหลังบันทึก
          </Alert>
        )}
        <TextField label="ชื่อหัวข้อ" required placeholder="เช่น คุณภาพของผลงาน" value={label} onChange={(e) => setLabel(e.target.value)} error={Boolean(errors.label)} helperText={errors.label} slotProps={{ htmlInput: { maxLength: 500, 'data-testid': 'criterion-editor-label-input' } }} />
        <TextField label="คำอธิบาย" placeholder="อธิบายสิ่งที่ต้องพิจารณาในหัวข้อนี้" multiline minRows={2} value={description} onChange={(e) => setDescription(e.target.value)} slotProps={{ htmlInput: { 'data-testid': 'criterion-editor-description-input' } }} />
        <TextField
          label="น้ำหนักหัวข้อในชุดเกณฑ์ (%)"
          required
          type="number"
          value={weight}
          placeholder="เช่น 20"
          onChange={(e) => setWeight(e.target.value)}
          slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01, 'data-testid': 'criterion-editor-weight-input' } }}
          error={Boolean(errors.weight)}
          helperText={errors.weight ?? `ยังเหลือน้ำหนักให้ใช้ได้อีก ${Number(Math.max(0, 100 - otherWeight).toFixed(2))}%`}
        />
        {sourceMode === 'rubric' && !initial && (
          <Box>
            <Box sx={{ mb: 1 }}><SectionHeader level={2} title="แม่แบบระดับคะแนน" /></Box>
            <Typography variant="caption" color="text.secondary">เลือกได้ทันที ระบบจะสร้างชื่อระดับ คะแนน และคำอธิบายพร้อมหัวข้อนี้ หรือข้ามเพื่อเพิ่มระดับเองภายหลัง</Typography>
            <Grid container spacing={1.25} sx={{ mt: 0.25 }}>
              {levelTemplates.map((template) => {
                const selected = levelTemplateCode === template.code;
                return <Grid key={template.code} size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%', borderColor: selected ? ACCENT.violet : 'divider', bgcolor: selected ? alpha(ACCENT.violet, 0.065) : 'transparent' }}><CardActionArea data-testid="criterion-editor-level-template-option" onClick={() => setLevelTemplateCode(selected ? '' : template.code)} sx={{ height: '100%', p: 1.5 }}><Stack direction="row" spacing={1.1} sx={{ alignItems: 'center' }}><Avatar sx={{ width: uiPx(34), height: uiPx(34), bgcolor: alpha(ACCENT.violet, 0.12), color: ACCENT.violet, fontSize: 13 }}>{template.level_count}</Avatar><Box sx={{ flexGrow: 1 }}><Typography variant="body2" sx={{ fontWeight: 600 }}>{template.name}</Typography><Typography variant="caption" color="text.secondary">สร้าง {template.level_count} ระดับ พร้อมแก้ไขต่อได้</Typography></Box>{selected && <CheckIcon sx={{ color: ACCENT.green }} />}</Stack></CardActionArea></Card></Grid>;
              })}
            </Grid>
          </Box>
        )}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} data-testid="criterion-editor-cancel-button" onClick={onClose} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} loading={saving} data-testid="criterion-editor-save-button" onClick={submit}>{sourceMode === 'rubric' && levelTemplateCode ? 'สร้างหัวข้อพร้อมระดับคะแนน' : 'บันทึกหัวข้อ'}</Button>
      </DialogActions>
    </Dialog>
  );
}
