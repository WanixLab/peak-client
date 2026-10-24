'use client';

import * as React from 'react';
import {
  Box,
  ButtonBase,
  Checkbox,
  IconButton,
  MenuItem,
  Radio,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import HighlightOffRoundedIcon from '@mui/icons-material/HighlightOffRounded';
import type { EnumOptionsType, WidgetProps } from '@rjsf/utils';
import { ACCENT } from '@/theme/accents';
import { RichTextWidget } from './RichTextWidget';

function enumOptionsOf(options: WidgetProps['options']): EnumOptionsType[] {
  return Array.isArray(options.enumOptions) ? options.enumOptions : [];
}

const inputRootSx = {
  borderRadius: 2,
  bgcolor: 'background.paper',
  transition: 'box-shadow .18s ease',
  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'divider' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'text.disabled' },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1, borderColor: 'primary.main' },
  '&.Mui-focused': { boxShadow: (theme: Theme) => `0 0 0 3px ${alpha(theme.palette.primary.main, 0.12)}` },
};

const optionCardSx = (selected: boolean, color?: string) => (theme: Theme) => {
  const tone = color ?? theme.palette.primary.main;
  return {
    width: '100%',
    minHeight: 48,
    justifyContent: 'flex-start',
    gap: 0.5,
    pl: 0.5,
    pr: 1.5,
    py: 0.5,
    border: '1px solid',
    borderColor: selected ? tone : theme.palette.divider,
    borderRadius: 2,
    boxSizing: 'border-box',
    bgcolor: selected ? alpha(tone, 0.06) : 'background.paper',
    textAlign: 'left',
    transition: 'border-color .15s ease, background-color .15s ease',
    '&:hover': { borderColor: selected ? tone : theme.palette.text.disabled },
    '&.Mui-focusVisible': { boxShadow: `0 0 0 3px ${alpha(tone, 0.16)}` },
    '&.Mui-disabled': { opacity: 1, cursor: 'default' },
    '& .MuiRadio-root, & .MuiCheckbox-root': { color: selected ? tone : theme.palette.text.disabled },
    '& .MuiRadio-root.Mui-checked, & .MuiCheckbox-root.Mui-checked': { color: tone },
  };
};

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
            sx={optionCardSx(selected)}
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
            sx={optionCardSx(selected)}
          >
            <Checkbox checked={selected} tabIndex={-1} size="small" />
            <Typography variant="body2" sx={{ lineHeight: 1.55, whiteSpace: 'normal', overflowWrap: 'anywhere' }}>
              {choice.label}
            </Typography>
            {scoreValues[index] !== undefined && (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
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
    <Box role="radiogroup" sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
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
            sx={(theme) => ({ ...optionCardSx(selected, color)(theme), justifyContent: 'center', gap: 1, px: 1.5 })}
          >
            <Icon sx={{ color: selected ? color : 'text.disabled', fontSize: 20 }} />
            <Typography variant="body2" sx={{ fontWeight: 500 }}>{choice.label}</Typography>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** ติดตามว่ากล่องเลื่อนแนวนอนยังเลื่อนไปทางซ้าย/ขวาได้อีกหรือไม่ */
function useHorizontalOverflow(ref: React.RefObject<HTMLElement | null>) {
  const [edges, setEdges] = React.useState({ start: false, end: false });
  React.useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = element;
      setEdges({ start: scrollLeft > 1, end: scrollLeft + clientWidth < scrollWidth - 1 });
    };
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [ref]);
  return edges;
}

function ScrollArrow({ side, onClick }: { side: 'start' | 'end'; onClick: () => void }) {
  const Icon = side === 'start' ? ChevronLeftRoundedIcon : ChevronRightRoundedIcon;
  return (
    <IconButton
      size="small"
      tabIndex={-1}
      aria-label={side === 'start' ? 'ดูตัวเลือกก่อนหน้า' : 'ดูตัวเลือกเพิ่มเติม'}
      onClick={onClick}
      sx={(theme) => ({
        position: 'absolute',
        top: '50%',
        [side === 'start' ? 'left' : 'right']: -6,
        zIndex: 2,
        width: 32,
        height: 32,
        transform: 'translateY(-50%)',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        color: 'text.primary',
        boxShadow: `0 4px 12px -4px ${alpha(theme.palette.common.black, 0.25)}`,
        '&:hover': { bgcolor: 'background.paper', borderColor: 'text.disabled' },
      })}
    >
      <Icon fontSize="small" />
    </IconButton>
  );
}

const edgeFadeSx = (side: 'start' | 'end') => (theme: Theme) => ({
  position: 'absolute',
  top: 0,
  bottom: 0,
  [side === 'start' ? 'left' : 'right']: 0,
  width: 48,
  zIndex: 1,
  pointerEvents: 'none',
  background: `linear-gradient(${side === 'start' ? 'to right' : 'to left'}, ${theme.palette.background.paper} 20%, ${alpha(theme.palette.background.paper, 0)})`,
});

export function RatingScaleWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const scoreValues = Array.isArray(props.options.scoreValues)
    ? props.options.scoreValues as Array<number | undefined>
    : [];
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const { start: canScrollStart, end: canScrollEnd } = useHorizontalOverflow(scrollerRef);
  const scrollByPage = (direction: 1 | -1) => {
    const element = scrollerRef.current;
    if (element) element.scrollBy({ left: direction * element.clientWidth * 0.75, behavior: 'smooth' });
  };

  return (
    <Box sx={{ position: 'relative' }}>
      {canScrollStart && <Box aria-hidden sx={edgeFadeSx('start')} />}
      {canScrollEnd && <Box aria-hidden sx={edgeFadeSx('end')} />}
      {canScrollStart && <ScrollArrow side="start" onClick={() => scrollByPage(-1)} />}
      {canScrollEnd && <ScrollArrow side="end" onClick={() => scrollByPage(1)} />}
      <Box
        ref={scrollerRef}
        role="radiogroup"
        sx={{
          overflowX: 'auto',
          scrollSnapType: 'x proximity',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(choices.length, 1)}, minmax(96px, 1fr))`, gap: 0.75 }}>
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
                onFocus={(event) => event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })}
                sx={(theme) => ({
                  minHeight: 76,
                  scrollSnapAlign: 'start',
                  p: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 0.5,
                  border: '1px solid',
                  borderColor: selected ? theme.palette.primary.main : theme.palette.divider,
                  borderRadius: 2,
                  bgcolor: selected ? alpha(theme.palette.primary.main, 0.06) : 'background.paper',
                  boxSizing: 'border-box',
                  transition: 'border-color .15s ease, background-color .15s ease',
                  '&:hover': { borderColor: selected ? theme.palette.primary.main : theme.palette.text.disabled },
                  '&.Mui-focusVisible': { boxShadow: `0 0 0 3px ${alpha(theme.palette.primary.main, 0.16)}` },
                  '&.Mui-disabled': { opacity: 1, cursor: 'default' },
                })}
              >
                <Typography sx={{ fontSize: 18, fontWeight: 600, lineHeight: 1.2, color: selected ? 'primary.main' : 'text.primary', fontVariantNumeric: 'tabular-nums' }}>
                  {score}
                </Typography>
                <Typography variant="caption" color={selected ? 'primary.main' : 'text.secondary'} sx={{ lineHeight: 1.35, textAlign: 'center', whiteSpace: 'normal', overflowWrap: 'break-word' }}>
                  {choice.label}
                </Typography>
              </ButtonBase>
            );
          })}
        </Box>
      </Box>
      {(canScrollStart || canScrollEnd) && (
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.75, textAlign: 'right' }}>
          เลื่อนเพื่อดูระดับอื่น
        </Typography>
      )}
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
          sx={{ '& .MuiSlider-rail': { opacity: 0.2 } }}
        />
      </Box>
      <TextField
        type="number"
        value={props.value ?? ''}
        placeholder="ระบุคะแนน"
        disabled={disabled}
        onChange={(event) => props.onChange(event.target.value === '' ? undefined : Number(event.target.value))}
        slotProps={{ htmlInput: { min: minimum, max: maximum, step: props.options.canUseDecimal ? 0.5 : 1, 'aria-label': 'คะแนน' } }}
        sx={{ width: { xs: '100%', sm: 120 }, '& .MuiOutlinedInput-root': inputRootSx }}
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
      sx={{ '& .MuiOutlinedInput-root': inputRootSx, '& .MuiSelect-select': { py: 1.5 } }}
    >
      <MenuItem value="" disabled>เลือกคำตอบ</MenuItem>
      {choices.map((choice) => <MenuItem key={String(choice.value)} value={choice.value}>{choice.label}</MenuItem>)}
    </TextField>
  );
}

export const FORM_WIDGETS = {
  RichTextWidget,
  ChoiceCardWidget,
  CheckboxCardWidget,
  YesNoWidget,
  RatingScaleWidget,
  ScoreSliderWidget,
  SelectCardWidget,
};
