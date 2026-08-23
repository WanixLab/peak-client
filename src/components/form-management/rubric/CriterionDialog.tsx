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
import LinkIcon from '@mui/icons-material/LinkOutlined';
import LockIcon from '@mui/icons-material/LockClockOutlined';
import RuleIcon from '@mui/icons-material/RuleOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import type { RubricCriterionDto, RubricMetadataDto, SaveRubricCriterionInput } from '@/models';
import { ACCENT } from '@/theme/accents';
import { SCORING_TYPE_LABEL, num, type FieldChoice } from './rubricConfig';
import { zodFieldErrors, type FieldErrors } from '../formValidation';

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
 * A criterion scores in one of two ways, and a rubric may only mix one:
 *  - `rubric` — the evaluator picks a level (ดีมาก / ดี / พอใช้); the weight is
 *    typed here, and levels are added afterwards or seeded from a template.
 *  - `field`  — the score comes from a scored question of the form, and the
 *    weight is inherited from that question so it is never applied twice.
 *
 * `lockedMode` is set once the rubric already has a criterion, pinning every
 * later criterion to the same method.
 */
export default function CriterionDialog({ open, initial, fields, levelTemplates, lockedMode, otherWeight, nextOrder, saving, onClose, onSave }: {
  open: boolean;
  initial: RubricCriterionDto | null;
  fields: FieldChoice[];
  /** Total weight of the rubric's *other* criteria — the new value must fit under 100%. */
  otherWeight: number;
  levelTemplates: RubricMetadataDto['level_templates'];
  lockedMode: 'field' | 'rubric' | null;
  nextOrder: number;
  saving: boolean;
  onClose: () => void;
  onSave: (input: SaveRubricCriterionInput) => Promise<void>;
}) {
  const [fieldId, setFieldId] = React.useState(initial?.field_id ?? '');
  const [sourceMode, setSourceMode] = React.useState<'rubric' | 'field'>(
    lockedMode ?? (initial?.rubric_levels.length ? 'rubric' : initial?.field_id ? 'field' : 'rubric'),
  );
  const [label, setLabel] = React.useState(initial?.label ?? '');
  const [description, setDescription] = React.useState(initial?.description ?? '');
  const [weight, setWeight] = React.useState(initial ? String(initial.weight) : '');
  const [levelTemplateCode, setLevelTemplateCode] = React.useState<'' | 'five_level' | 'three_level'>('');
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const changeField = (id: string) => {
    setFieldId(id);
    const field = fields.find((item) => item.id === id);
    if (field) {
      if (!label.trim()) setLabel(field.label);
      setWeight(field.weight == null ? '' : String(field.weight));
    }
  };
  const selectedField = fields.find((item) => item.id === fieldId) ?? null;
  const selectSourceMode = (mode: 'rubric' | 'field') => {
    if (lockedMode && lockedMode !== mode) return;
    setSourceMode(mode);
    if (mode === 'rubric') setFieldId('');
    if (mode === 'field') setLevelTemplateCode('');
  };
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
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 600 }}>{initial ? 'แก้ไขหัวข้อเกณฑ์' : 'เพิ่มหัวข้อเกณฑ์'}</DialogTitle>
      <DialogContent dividers><Stack spacing={2.25} sx={{ pt: 0.5 }}>
        {lockedMode && <Alert severity="info" icon={<LockIcon />}>Rubric นี้ล็อกเป็นโหมด “{lockedMode === 'field' ? 'ใช้คะแนนจากคำถาม' : 'เลือกระดับ Rubric'}” แล้ว ทุกหัวข้อต้องใช้วิธีเดียวกัน</Alert>}
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>วิธีให้คะแนนหัวข้อนี้</Typography>
          <Grid container spacing={1.25}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Card
                variant="outlined"
                sx={{
                  height: '100%',
                  borderColor: sourceMode === 'rubric' ? ACCENT.violet : 'divider',
                  bgcolor: sourceMode === 'rubric' ? alpha(ACCENT.violet, 0.06) : 'transparent',
                  opacity: lockedMode === 'field' ? 0.45 : 1,
                }}
              >
                <CardActionArea disabled={lockedMode === 'field'} onClick={() => selectSourceMode('rubric')} sx={{ height: '100%', p: 1.5 }}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
                    <Avatar sx={{ width: 34, height: 34, bgcolor: alpha(ACCENT.violet, 0.12), color: ACCENT.violet }}><RuleIcon fontSize="small" /></Avatar>
                    <Box><Typography variant="body2" sx={{ fontWeight: 600 }}>เลือกระดับ Rubric</Typography><Typography variant="caption" color="text.secondary">ผู้ประเมินเลือกระดับ เช่น ดีมาก / ดี / พอใช้</Typography></Box>
                  </Stack>
                </CardActionArea>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Card
                variant="outlined"
                sx={{
                  height: '100%',
                  borderColor: sourceMode === 'field' ? ACCENT.cyan : 'divider',
                  bgcolor: sourceMode === 'field' ? alpha(ACCENT.cyan, 0.06) : 'transparent',
                  opacity: lockedMode === 'rubric' ? 0.45 : 1,
                }}
              >
                <CardActionArea disabled={lockedMode === 'rubric'} onClick={() => selectSourceMode('field')} sx={{ height: '100%', p: 1.5 }}>
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
                    <Avatar sx={{ width: 34, height: 34, bgcolor: alpha(ACCENT.cyan, 0.12), color: ACCENT.cyan }}><LinkIcon fontSize="small" /></Avatar>
                    <Box><Typography variant="body2" sx={{ fontWeight: 600 }}>ใช้คะแนนจากคำถาม</Typography><Typography variant="caption" color="text.secondary">ดึงคะแนนจากคำตอบที่ตั้งค่าไว้ในแบบฟอร์ม</Typography></Box>
                  </Stack>
                </CardActionArea>
              </Card>
            </Grid>
          </Grid>
        </Box>
        {sourceMode === 'field' ? fields.length ? (
          <Autocomplete
            options={fields}
            value={selectedField}
            onChange={(_, field) => changeField(field?.id ?? '')}
            groupBy={(field) => field.section}
            getOptionLabel={(field) => field.label}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            filterOptions={(options, state) => {
              const keyword = state.inputValue.trim().toLocaleLowerCase('th');
              if (!keyword) return options;
              return options.filter((field) => `${field.section} ${field.label}`.toLocaleLowerCase('th').includes(keyword));
            }}
            noOptionsText="ไม่พบคำถามที่ตั้งค่าคะแนน"
            renderGroup={(params) => (
              <li key={params.key}>
                <Box sx={{ px: 2, py: 1, bgcolor: alpha(ACCENT.violet, 0.07), color: 'text.secondary', fontSize: 12, fontWeight: 600 }}>{params.group}</Box>
                <Box component="ul" sx={{ p: 0 }}>{params.children}</Box>
              </li>
            )}
            renderOption={(props, field) => {
              const { key, ...optionProps } = props;
              const range = field.minScore != null || field.maxScore != null
                ? `${field.minScore ?? '–'}–${field.maxScore ?? '–'} คะแนน`
                : null;
              return (
                <Box component="li" key={key} {...optionProps} sx={{ alignItems: 'flex-start !important', gap: 1.25, py: '10px !important' }}>
                  <Avatar sx={{ width: 32, height: 32, mt: 0.15, bgcolor: alpha(ACCENT.cyan, 0.11), color: ACCENT.cyan }}><FormulaIcon sx={{ fontSize: 17 }} /></Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 500, whiteSpace: 'normal', lineHeight: 1.45 }}>{field.label}</Typography>
                    <Stack direction="row" sx={{ mt: 0.55, gap: 0.65, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip label={SCORING_TYPE_LABEL[field.scoringType ?? ''] ?? 'คำถามให้คะแนน'} size="sm" color={ACCENT.cyan} variant="plain" />
                      {range && <Typography variant="caption" color="text.secondary">{range}</Typography>}
                      {field.weight != null && <Typography variant="caption" color="text.secondary">น้ำหนักใน Form {field.weight}%</Typography>}
                    </Stack>
                  </Box>
                </Box>
              );
            }}
            renderInput={(params) => <TextField {...params} required label="ค้นหาและเลือกคำถามให้คะแนน" placeholder="พิมพ์ชื่อ Section หรือคำถาม" error={Boolean(errors.fieldId)} helperText={errors.fieldId} />}
          />
        ) : <Alert severity="warning">Version นี้ยังไม่มีคำถามที่ตั้งค่าคะแนน กรุณากลับไปตั้งค่าคะแนนใน Form Builder หรือเลือก “เลือกระดับ Rubric”</Alert> : (
          <Alert severity="info">หลังบันทึกหัวข้อ ให้เพิ่มระดับคะแนนอย่างน้อย 1 ระดับ ระบบจะใช้คะแนนจากระดับ Rubric และไม่คำนวณคะแนนคำตอบซ้ำ</Alert>
        )}
        {sourceMode === 'field' && selectedField && (
          <Alert severity="success" icon={<CheckIcon />}>
            {selectedField.weight == null
              ? 'คำถามนี้ไม่มีน้ำหนัก กรุณากลับไปกำหนดน้ำหนักใน Form Builder'
              : `ใช้น้ำหนัก ${selectedField.weight}% จาก Form อัตโนมัติ ไม่ต้องกรอกซ้ำ และจะไม่นำไปคูณสองครั้ง`}
          </Alert>
        )}
        <TextField label="ชื่อหัวข้อ" required placeholder="เช่น คุณภาพของผลงาน" value={label} onChange={(e) => setLabel(e.target.value)} error={Boolean(errors.label)} helperText={errors.label} slotProps={{ htmlInput: { maxLength: 500 } }} />
        <TextField label="คำอธิบาย" placeholder="อธิบายสิ่งที่ต้องพิจารณาในหัวข้อนี้" multiline minRows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        {sourceMode === 'field' ? selectedField && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, p: 1.5, borderRadius: 2, bgcolor: alpha(ACCENT.cyan, 0.07), border: '1px solid', borderColor: alpha(ACCENT.cyan, 0.2) }}>
            <Box><Typography variant="caption" color="text.secondary">น้ำหนักที่ใช้ใน Rubric</Typography><Typography variant="body2" sx={{ fontWeight: 500 }}>อ้างอิงจากน้ำหนักคำถามใน Form และล็อกอัตโนมัติ</Typography></Box>
            <Chip label={`${selectedField.weight ?? 0}%`} color={ACCENT.cyan} variant="soft" />
          </Box>
        ) : (
          <TextField
            label="น้ำหนักหัวข้อใน Rubric (%)"
            required
            type="number"
            value={weight}
            placeholder="เช่น 20"
            onChange={(e) => setWeight(e.target.value)}
            slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01 } }}
            error={Boolean(errors.weight)}
            helperText={errors.weight}
          />
        )}
        {sourceMode === 'rubric' && !initial && (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 600 }}>แม่แบบระดับคะแนน</Typography>
            <Typography variant="caption" color="text.secondary">เลือกได้ทันที ระบบจะสร้างชื่อระดับ คะแนน และคำอธิบายพร้อมหัวข้อนี้ หรือข้ามเพื่อเพิ่มระดับเองภายหลัง</Typography>
            <Grid container spacing={1.25} sx={{ mt: 0.25 }}>
              {levelTemplates.map((template) => {
                const selected = levelTemplateCode === template.code;
                return <Grid key={template.code} size={{ xs: 12, sm: 6 }}><Card variant="outlined" sx={{ height: '100%', borderColor: selected ? ACCENT.violet : 'divider', bgcolor: selected ? alpha(ACCENT.violet, 0.065) : 'transparent' }}><CardActionArea onClick={() => setLevelTemplateCode(selected ? '' : template.code)} sx={{ height: '100%', p: 1.5 }}><Stack direction="row" spacing={1.1} sx={{ alignItems: 'center' }}><Avatar sx={{ width: 34, height: 34, bgcolor: alpha(ACCENT.violet, 0.12), color: ACCENT.violet, fontSize: 13 }}>{template.level_count}</Avatar><Box sx={{ flexGrow: 1 }}><Typography variant="body2" sx={{ fontWeight: 600 }}>{template.name}</Typography><Typography variant="caption" color="text.secondary">สร้าง {template.level_count} ระดับ พร้อมแก้ไขต่อได้</Typography></Box>{selected && <CheckIcon sx={{ color: ACCENT.green }} />}</Stack></CardActionArea></Card></Grid>;
              })}
            </Grid>
          </Box>
        )}
      </Stack></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="solid" color={ACCENT.red} onClick={onClose} disabled={saving}>ยกเลิก</Button>
        <Button variant="solid" color={ACCENT.green} loading={saving} onClick={submit}>{sourceMode === 'rubric' && levelTemplateCode ? 'สร้างหัวข้อพร้อมระดับคะแนน' : 'บันทึกหัวข้อ'}</Button>
      </DialogActions>
    </Dialog>
  );
}
