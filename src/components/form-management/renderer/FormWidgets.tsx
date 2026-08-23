'use client';

import * as React from 'react';
import {
  Box,
  ButtonBase,
  Checkbox,
  MenuItem,
  Radio,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import HighlightOffRoundedIcon from '@mui/icons-material/HighlightOffRounded';
import type { EnumOptionsType, WidgetProps } from '@rjsf/utils';
import { ACCENT } from '@/theme/accents';

function enumOptionsOf(options: WidgetProps['options']): EnumOptionsType[] {
  return Array.isArray(options.enumOptions) ? options.enumOptions : [];
}

export function TextAnswerWidget(props: WidgetProps) {
  const disabled = props.disabled || props.readonly;
  return (
    <TextField
      id={props.id}
      name={props.name}
      fullWidth
      value={props.value ?? ''}
      placeholder={props.placeholder || 'พิมพ์คำตอบของคุณ'}
      disabled={disabled}
      autoFocus={props.autofocus}
      onChange={(event) => props.onChange(event.target.value)}
      onBlur={(event) => props.onBlur(props.id, event.target.value)}
      onFocus={(event) => props.onFocus(props.id, event.target.value)}
      slotProps={{ htmlInput: { maxLength: props.schema.maxLength } }}
      sx={{
        '& .MuiOutlinedInput-root': {
          minHeight: 52,
          bgcolor: 'background.paper',
          transition: 'background-color .18s ease, box-shadow .18s ease',
          '&:hover': { bgcolor: alpha(ACCENT.violet, 0.025) },
          '&.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(ACCENT.violet, 0.08)}` },
        },
      }}
    />
  );
}

export function LongTextWidget(props: WidgetProps) {
  const disabled = props.disabled || props.readonly;
  const value = String(props.value ?? '');
  const maxLength = typeof props.schema.maxLength === 'number' ? props.schema.maxLength : undefined;
  return (
    <Stack spacing={0.5}>
      <TextField
        id={props.id}
        name={props.name}
        fullWidth
        multiline
        minRows={Number(props.options.rows) || 4}
        value={value}
        placeholder={props.placeholder || 'เขียนคำตอบหรือความคิดเห็นเพิ่มเติม'}
        disabled={disabled}
        autoFocus={props.autofocus}
        onChange={(event) => props.onChange(event.target.value)}
        onBlur={(event) => props.onBlur(props.id, event.target.value)}
        onFocus={(event) => props.onFocus(props.id, event.target.value)}
        slotProps={{ htmlInput: { maxLength } }}
        sx={{
          '& .MuiOutlinedInput-root': {
            alignItems: 'flex-start',
            bgcolor: 'background.paper',
            transition: 'background-color .18s ease, box-shadow .18s ease',
            '&:hover': { bgcolor: alpha(ACCENT.violet, 0.025) },
            '&.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(ACCENT.violet, 0.08)}` },
          },
        }}
      />
      {maxLength && (
        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'flex-end' }}>
          {value.length.toLocaleString('th-TH')} / {maxLength.toLocaleString('th-TH')} ตัวอักษร
        </Typography>
      )}
    </Stack>
  );
}

const optionCardSx = (selected: boolean, color: string) => ({
  width: '100%',
  minHeight: 58,
  justifyContent: 'flex-start',
  gap: 1,
  px: 1.25,
  py: 1,
  border: '1.5px solid',
  borderColor: selected ? color : 'divider',
  borderRadius: 2,
  boxSizing: 'border-box',
  bgcolor: selected ? alpha(color, 0.08) : 'background.paper',
  textAlign: 'left',
  transition: 'border-color .18s ease, background-color .18s ease, box-shadow .18s ease',
  '&:hover': {
    borderColor: alpha(color, 0.65),
    boxShadow: `0 0 0 1px ${alpha(color, 0.16)}`,
  },
  '&.Mui-disabled': { opacity: 1, cursor: 'default' },
});

export function ChoiceCardWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  return (
    <Box role="radiogroup" aria-required={props.required} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: choices.length > 3 ? '1fr 1fr' : '1fr' }, gap: 1 }}>
      {choices.map((choice) => {
        const selected = props.value === choice.value;
        return (
          <ButtonBase
            key={String(choice.value)}
            role="radio"
            aria-checked={selected}
            disabled={props.disabled || props.readonly}
            onClick={() => props.onChange(choice.value)}
            sx={optionCardSx(selected, ACCENT.violet)}
          >
            <Radio checked={selected} tabIndex={-1} size="small" />
            <Typography variant="body2" sx={{ lineHeight: 1.55, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
              {choice.label}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function CheckboxCardWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const selectedValues = Array.isArray(props.value) ? props.value : [];
  const scoreValues = Array.isArray(props.options.scoreValues)
    ? props.options.scoreValues as Array<number | undefined>
    : [];
  const toggle = (value: unknown) => {
    props.onChange(
      selectedValues.includes(value)
        ? selectedValues.filter((item) => item !== value)
        : [...selectedValues, value],
    );
  };
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: choices.length > 3 ? '1fr 1fr' : '1fr' }, gap: 1 }}>
      {choices.map((choice, index) => {
        const selected = selectedValues.includes(choice.value);
        return (
          <ButtonBase
            key={String(choice.value)}
            role="checkbox"
            aria-checked={selected}
            disabled={props.disabled || props.readonly}
            onClick={() => toggle(choice.value)}
            sx={optionCardSx(selected, ACCENT.indigo)}
          >
            <Checkbox checked={selected} tabIndex={-1} size="small" />
            <Typography variant="body2" sx={{ lineHeight: 1.55, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
              {choice.label}
            </Typography>
            {scoreValues[index] !== undefined && (
              <Typography variant="caption" sx={{ ml: 'auto', px: 0.75, py: 0.25, borderRadius: 1, color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.1), fontWeight: 500 }}>
                {scoreValues[index]} คะแนน
              </Typography>
            )}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function YesNoWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  return (
    <Box role="radiogroup" sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.25 }}>
      {choices.map((choice, index) => {
        const selected = props.value === choice.value;
        const positive = choice.value === true || index === 0;
        const color = positive ? ACCENT.green : ACCENT.red;
        const Icon = positive ? CheckCircleRoundedIcon : HighlightOffRoundedIcon;
        return (
          <ButtonBase
            key={String(choice.value)}
            role="radio"
            aria-checked={selected}
            disabled={props.disabled || props.readonly}
            onClick={() => props.onChange(choice.value)}
            sx={{ ...optionCardSx(selected, color), justifyContent: 'center', minHeight: 72 }}
          >
            <Icon sx={{ color, fontSize: 26 }} />
            <Typography sx={{ fontWeight: 500 }}>{choice.label}</Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

export function RatingScaleWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const scoreValues = Array.isArray(props.options.scoreValues)
    ? props.options.scoreValues as Array<number | undefined>
    : [];
  return (
    <Box role="radiogroup" sx={{ overflowX: 'auto', pb: 0.5 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(choices.length, 1)}, minmax(92px, 1fr))`, gap: 1, minWidth: choices.length > 5 ? 620 : 0 }}>
        {choices.map((choice, index) => {
          const selected = props.value === choice.value;
          const score = scoreValues[index] ?? index + 1;
          return (
            <ButtonBase
              key={String(choice.value)}
              role="radio"
              aria-checked={selected}
              disabled={props.disabled || props.readonly}
              onClick={() => props.onChange(choice.value)}
              sx={{
                minHeight: 104,
                p: 1,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.75,
                border: '1.5px solid',
                borderColor: selected ? ACCENT.amber : 'divider',
                borderRadius: 2.25,
                bgcolor: selected ? alpha(ACCENT.amber, 0.11) : 'background.paper',
                boxSizing: 'border-box',
                transition: 'border-color .18s ease, background-color .18s ease, box-shadow .18s ease',
                '&:hover': {
                  borderColor: alpha(ACCENT.amber, 0.7),
                  boxShadow: `0 0 0 1px ${alpha(ACCENT.amber, 0.16)}`,
                },
              }}
            >
              <Box sx={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: selected ? ACCENT.amber : alpha(ACCENT.amber, 0.1), color: selected ? '#fff' : ACCENT.amber, fontWeight: 500 }}>
                {score}
              </Box>
              <Typography variant="caption" sx={{ lineHeight: 1.35, textAlign: 'center', whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
                {choice.label}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

export function ScoreSliderWidget(props: WidgetProps) {
  const minimum = typeof props.schema.minimum === 'number' ? props.schema.minimum : 0;
  const maximum = typeof props.schema.maximum === 'number' ? props.schema.maximum : 100;
  const value = typeof props.value === 'number' ? props.value : minimum;
  const disabled = props.disabled || props.readonly;
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
      <Box sx={{ flex: 1, px: 1 }}>
        <Slider
          value={value}
          min={minimum}
          max={maximum}
          step={props.options.canUseDecimal ? 0.5 : 1}
          disabled={disabled}
          valueLabelDisplay="auto"
          marks={[{ value: minimum, label: String(minimum) }, { value: maximum, label: String(maximum) }]}
          onChange={(_, nextValue) => props.onChange(nextValue)}
          sx={{ color: ACCENT.amber }}
        />
      </Box>
      <TextField
        type="number"
        value={props.value ?? ''}
        placeholder="ระบุคะแนน"
        disabled={disabled}
        onChange={(event) => props.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
        slotProps={{ htmlInput: { min: minimum, max: maximum, step: props.options.canUseDecimal ? 0.5 : 1, 'aria-label': 'คะแนน' } }}
        sx={{ width: { xs: '100%', sm: 128 } }}
      />
    </Stack>
  );
}

export function SelectCardWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  return (
    <TextField
      select
      fullWidth
      value={props.value ?? ''}
      disabled={props.disabled || props.readonly}
      onChange={(event) => props.onChange(event.target.value)}
      slotProps={{ htmlInput: { id: props.id } }}
      sx={{ '& .MuiSelect-select': { py: 1.5 } }}
    >
      <MenuItem value="" disabled>เลือกคำตอบ</MenuItem>
      {choices.map((choice) => <MenuItem key={String(choice.value)} value={choice.value}>{choice.label}</MenuItem>)}
    </TextField>
  );
}

export const FORM_WIDGETS = {
  TextAnswerWidget,
  LongTextWidget,
  ChoiceCardWidget,
  CheckboxCardWidget,
  YesNoWidget,
  RatingScaleWidget,
  ScoreSliderWidget,
  SelectCardWidget,
};
