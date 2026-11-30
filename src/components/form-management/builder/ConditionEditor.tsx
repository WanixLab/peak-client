'use client';

import { Alert, Button, MenuItem, Paper, Stack, TextField } from '@mui/material';
import type { BuilderConditionDraft, BuilderFieldDraft } from '@/models';
import { CONDITION_ACTIONS, CONDITION_OPERATORS } from '../conditionalLogic';
import { isNumericField } from './formBuilder';
import SectionHeader from '@/components/common/SectionHeader';

export default function ConditionEditor({ field, fields, onChange }: {
  field: BuilderFieldDraft; fields: BuilderFieldDraft[];
  onChange: (conditions: BuilderConditionDraft[]) => void;
}) {
  const rules = field.conditions ?? [];
  const sources = fields.filter((item) => item.field_code !== field.field_code);
  const update = (index: number, changes: Partial<BuilderConditionDraft>) => onChange(rules.map((rule, i) => i === index ? { ...rule, ...changes } : rule));
  return <Paper variant="outlined" sx={{ p: 2, borderRadius: 1.25 }}><Stack spacing={1.5}>
    <SectionHeader level={2} title="เงื่อนไขระหว่างคำถาม" meta={rules.length || undefined} description="แสดงหรือเปิดให้กรอกเมื่อครบทุกเงื่อนไข ส่วนซ่อนหรือปิดการกรอกทำงานเมื่อเข้าเงื่อนไขใดเงื่อนไขหนึ่ง คำตอบที่ซ่อนหรือปิดจะถูกล้าง" />
    {rules.map((rule, index) => {
      const source = sources.find((item) => item.field_code === rule.source_field_code);
      const choices = source?.field_type === 'yes_no'
        ? [{ value: 'true', label: source.options[0]?.label || 'ใช่' }, { value: 'false', label: source.options[1]?.label || 'ไม่ใช่' }]
        : source?.options ?? [];
      const operators = Object.entries(CONDITION_OPERATORS).filter(([key]) => (source && isNumericField(source.field_type)) || !['greater_than', 'greater_than_or_equal', 'less_than', 'less_than_or_equal'].includes(key));
      return <Stack key={index} spacing={1} sx={{ borderTop: '1px solid', borderColor: 'divider', pt: 1.5 }}>
        <TextField select label="การทำงาน" value={rule.action} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'builder-condition-action-select' } as React.HTMLAttributes<HTMLDivElement> } }} onChange={(event) => update(index, { action: event.target.value as BuilderConditionDraft['action'] })}>
          {Object.entries(CONDITION_ACTIONS).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        <TextField select label="คำถามต้นทาง" value={source ? rule.source_field_code : ''} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'builder-condition-source-select' } as React.HTMLAttributes<HTMLDivElement> }, formHelperText: { 'data-testid': 'builder-condition-source-helper' } as React.HTMLAttributes<HTMLParagraphElement> }} onChange={(event) => update(index, { source_field_code: event.target.value, compare_value: '', operator: 'equals' })} error={!source} helperText={!source ? 'เลือกคำถามต้นทาง' : undefined}>
          <MenuItem value="">เลือกคำถาม</MenuItem>
          {sources.map((item) => <MenuItem key={item.field_code} value={item.field_code}>{item.label} ({item.field_code})</MenuItem>)}
        </TextField>
        <TextField select label="เงื่อนไข" value={rule.operator} slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'builder-condition-operator-select' } as React.HTMLAttributes<HTMLDivElement> } }} onChange={(event) => update(index, { operator: event.target.value as BuilderConditionDraft['operator'] })}>
          {operators.map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
        </TextField>
        {!['is_empty', 'is_not_empty'].includes(rule.operator) && <TextField label="คำตอบที่ใช้เปรียบเทียบ" select={choices.length > 0} type={source && isNumericField(source.field_type) ? 'number' : 'text'} value={rule.compare_value} slotProps={{ htmlInput: { 'data-testid': 'builder-condition-value-input' }, select: { SelectDisplayProps: { 'data-testid': 'builder-condition-value-select' } as React.HTMLAttributes<HTMLDivElement> } }} onChange={(event) => update(index, { compare_value: event.target.value })}>
          {choices.map((item) => <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>)}
        </TextField>}
        <Button color="error" data-testid="builder-condition-delete-button" onClick={() => onChange(rules.filter((_, i) => i !== index))}>ลบเงื่อนไข {index + 1}</Button>
      </Stack>;
    })}
    {!sources.length && <Alert severity="info">เพิ่มคำถามอีกข้อก่อนตั้งเงื่อนไข</Alert>}
    <Button disabled={!sources.length} data-testid="builder-condition-add-button" onClick={() => onChange([...rules, { source_field_code: '', operator: 'equals', action: 'show', compare_value: '' }])}>เพิ่มเงื่อนไข</Button>
  </Stack></Paper>;
}
