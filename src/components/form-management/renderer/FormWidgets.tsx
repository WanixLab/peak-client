'use client';

import * as React from 'react';
import {
  Box,
  ButtonBase,
  Checkbox,
  IconButton,
  MenuItem,
  Radio,
  Rating,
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
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import type { EnumOptionsType, WidgetProps } from '@rjsf/utils';
import { ACCENT } from '@/theme/accents';
import { RichTextWidget } from './RichTextWidget';
import { uiPx } from '@/lib/fontScale';

function enumOptionsOf(options: WidgetProps['options']): EnumOptionsType[] {
  return Array.isArray(options.enumOptions) ? options.enumOptions : [];
}

const inputRootSx = {
  borderRadius: 1.25,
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
    minHeight: uiPx(48),
    justifyContent: 'flex-start',
    gap: 0.5,
    pl: 0.5,
    pr: 1.5,
    py: 0.5,
    border: '1px solid',
    borderColor: selected ? tone : (theme.vars ?? theme).palette.divider,
    borderRadius: 1.25,
    boxSizing: 'border-box',
    bgcolor: selected ? alpha(tone, 0.06) : 'background.paper',
    textAlign: 'left',
    transition: 'border-color .15s ease, background-color .15s ease',
    '&:hover': { borderColor: selected ? tone : (theme.vars ?? theme).palette.text.disabled },
    '&.Mui-focusVisible': { boxShadow: `0 0 0 3px ${alpha(tone, 0.16)}` },
    '&.Mui-disabled': { opacity: 1, cursor: 'default' },
    '& .MuiRadio-root, & .MuiCheckbox-root': { color: selected ? tone : (theme.vars ?? theme).palette.text.disabled },
    '& .MuiRadio-root.Mui-checked, & .MuiCheckbox-root.Mui-checked': { color: tone },
  };
};

/** เลือกหนึ่งคำตอบ: รายการวงกลมแสดงข้อความ ไม่มีตัวเลขนำหน้า จึงไม่สับสนกับสเกลคะแนน; คะแนนแสดงท้ายข้อเฉพาะเมื่อข้อนั้นคิดคะแนน */
export function ChoiceCardWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const scoreValues = props.options.isScored === true && Array.isArray(props.options.scoreValues)
    ? props.options.scoreValues as Array<number | undefined>
    : [];
  return (
    <Box role="radiogroup" aria-required={props.required} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: choices.length > 3 ? '1fr 1fr' : '1fr' }, gap: 1 }}>
      {choices.map((choice, index) => {
        const selected = props.value === choice.value;
        return (
          <ButtonBase
            key={String(choice.value)}
            data-testid={`${props.id}-option-${index}`}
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
            {scoreValues[index] !== undefined && (
              <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto', pl: 1, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                {scoreValues[index]} คะแนน
              </Typography>
            )}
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
            data-testid={`${props.id}-option-${index}`}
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
            data-testid={`${props.id}-option-${index}`}
            role="radio"
            aria-checked={selected}
            disabled={props.disabled || props.readonly}
            onClick={() => props.onChange(choice.value)}
            sx={(theme) => ({ ...optionCardSx(selected, color)(theme), justifyContent: 'center', gap: 1, px: 1.5 })}
          >
            <Icon sx={{ color: selected ? color : 'text.disabled', fontSize: 20 }} />
            <Typography variant="body2" sx={{ fontWeight: selected ? 500 : 400 }}>{choice.label}</Typography>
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
        width: uiPx(32),
        height: uiPx(32),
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
  background: `linear-gradient(${side === 'start' ? 'to right' : 'to left'}, ${(theme.vars ?? theme).palette.background.paper} 20%, transparent)`,
});

export function RatingScaleWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const scoreValues = Array.isArray(props.options.scoreValues)
    ? props.options.scoreValues as Array<number | undefined>
    : [];
  // ทุกระดับอยู่ในกรอบเดียวกันเป็นสเกลต่อเนื่อง หน้าตาเดียวกันทุกจำนวนระดับ ต่างกันแค่ที่อยู่ของคำอธิบาย:
  // ไม่เกิน 5 ระดับอยู่ใต้ตัวเลขในช่องเดียวกัน เกินนั้นแสดงบรรทัดเดียวใต้กรอบ ของระดับที่ชี้หรือเลือกไว้
  const compact = choices.length > 5;
  const [previewed, setPreviewed] = React.useState<number | null>(null);
  const scoreOf = (index: number) => scoreValues[index] ?? index + 1;
  const pickedIndex = choices.findIndex((choice) => choice.value === props.value);
  const describedIndex = previewed ?? pickedIndex;
  const described = choices[describedIndex];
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
          p: 0.5,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1.5,
          bgcolor: 'background.paper',
          '&::-webkit-scrollbar': { display: 'none' },
        }}
      >
        {/* จอเล็ก: เรียงเป็นรายการแนวตั้ง (เลขในวงกลม + คำอธิบาย) แทนการเลื่อนแนวนอน */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: `repeat(${Math.max(choices.length, 1)}, minmax(44px, 1fr))` }, gap: 0.5 }}>
          {choices.map((choice, index) => {
            const selected = props.value === choice.value;
            const score = scoreOf(index);
            return (
              <ButtonBase
                key={String(choice.value)}
                role="radio"
                aria-checked={selected}
                aria-label={`${score} ${choice.label}`}
                onMouseEnter={compact ? () => setPreviewed(index) : undefined}
                onMouseLeave={compact ? () => setPreviewed(null) : undefined}
                onBlur={compact ? () => setPreviewed(null) : undefined}
                disabled={props.disabled || props.readonly}
                onClick={() => props.onChange(choice.value)}
                onFocus={(event) => {
                  event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
                  if (compact) setPreviewed(index);
                }}
                sx={(theme) => ({
                  position: 'relative',
                  minHeight: { xs: uiPx(48), sm: uiPx(compact ? 48 : 72) },
                  scrollSnapAlign: 'start',
                  px: { xs: 0.75, sm: compact ? 0.5 : 1 },
                  py: { xs: 0.5, sm: compact ? 0.5 : 1.25 },
                  display: 'flex',
                  flexDirection: { xs: 'row', sm: 'column' },
                  alignItems: 'center',
                  // คำอธิบายยาวไม่เท่ากันได้ ตัวเลขยังเรียงแนวเดียวกันเพราะชิดบน
                  justifyContent: { xs: 'flex-start', sm: compact ? 'center' : 'flex-start' },
                  gap: { xs: 1.25, sm: 0.5 },
                  borderRadius: 1,
                  bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : 'transparent',
                  boxShadow: selected ? `inset 0 0 0 1.5px ${theme.palette.primary.main}` : 'none',
                  transition: 'box-shadow .15s ease, background-color .15s ease',
                  // เส้นคั่นบาง ๆ ระหว่างระดับ เว้นไว้ข้างระดับที่เลือก
                  ...(index > 0 && !selected && index - 1 !== pickedIndex && {
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      bgcolor: 'divider',
                      left: { xs: 8, sm: '-2.5px' },
                      right: { xs: 8, sm: 'auto' },
                      top: { xs: '-2.5px', sm: '22%' },
                      bottom: { xs: 'auto', sm: '22%' },
                      width: { xs: 'auto', sm: '1px' },
                      height: { xs: '1px', sm: 'auto' },
                    },
                  }),
                  '&:hover': { bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : 'action.hover' },
                  '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${theme.palette.primary.main}` },
                  '&.Mui-disabled': { opacity: 1, cursor: 'default' },
                })}
              >
                <Typography
                  sx={(theme) => ({
                    fontSize: { xs: 16, sm: 18 },
                    // น้ำหนักตัวอักษรเท่ากันทุก field: ปกติ 400 ที่เลือก 500
                    fontWeight: selected ? 500 : 400,
                    lineHeight: 1.2,
                    color: selected ? 'primary.main' : 'text.primary',
                    fontVariantNumeric: 'tabular-nums',
                    flexShrink: 0,
                    [theme.breakpoints.down('sm')]: {
                      width: uiPx(36),
                      height: uiPx(36),
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '50%',
                      bgcolor: selected ? (theme.vars ?? theme).palette.primary.main : (theme.vars ?? theme).palette.action.hover,
                      color: selected ? (theme.vars ?? theme).palette.primary.contrastText : (theme.vars ?? theme).palette.text.primary,
                    },
                  })}
                >
                  {score}
                </Typography>
                <Typography variant="caption" data-testid="rating-scale-label" sx={{ color: selected ? 'primary.main' : 'text.secondary', display: { xs: 'block', sm: compact ? 'none' : 'block' }, fontSize: 14, fontWeight: selected ? 500 : 400, lineHeight: 1.4, textAlign: { xs: 'left', sm: 'center' }, whiteSpace: 'normal', overflowWrap: 'break-word' }}>
                  {choice.label}
                </Typography>
              </ButtonBase>
            );
          })}
        </Box>
      </Box>
      {compact && (
        // ความสูงคงที่แม้ยังไม่เลือก ฟอร์มจึงไม่ขยับตอนชี้หรือเลือก
        <Box aria-live="polite" data-testid="rating-scale-description" sx={{ display: { xs: 'none', sm: 'flex' }, justifyContent: 'space-between', gap: 2, mt: 1, px: 0.5, minHeight: '1.6em', lineHeight: 1.6, fontSize: 14, color: 'text.secondary' }}>
          {described ? (
            <span>
              <Box component="span" sx={{ mr: 1, fontWeight: 500, color: 'primary.main', fontVariantNumeric: 'tabular-nums' }}>{scoreOf(describedIndex)}</Box>
              {described.label}
            </span>
          ) : (
            <><span>{choices[0].label}</span><Box component="span" sx={{ textAlign: 'right' }}>{choices[choices.length - 1].label}</Box></>
          )}
        </Box>
      )}
      {(canScrollStart || canScrollEnd) && (
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.75, textAlign: 'right' }}>
          เลื่อนเพื่อดูระดับอื่น
        </Typography>
      )}
    </Box>
  );
}

/** ช่องกรอกตัวเลข ใช้เดี่ยว ๆ และใต้แถบเลื่อนหรือดาว: กันพิมพ์เกิน (เช่น 20 จาก 10) และปัดตาม step; ไม่ส่ง step = รับทศนิยมอิสระ */
function ScoreInput({ widget, minimum, maximum, step, label }: {
  widget: WidgetProps;
  minimum?: number;
  maximum?: number;
  step?: number;
  label: string;
}) {
  const placeholder = widget.placeholder || (widget.options.isScored === true ? 'ระบุคะแนน' : 'กรอกตัวเลข');
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <TextField
        type="number"
        value={widget.value ?? ''}
        placeholder={placeholder}
        disabled={widget.disabled || widget.readonly}
        onChange={(event) => {
          if (event.target.value === '') { widget.onChange(undefined); return; }
          const next = Number(event.target.value);
          if (Number.isNaN(next)) return;
          const rounded = step === undefined ? next : Math.round(next / step) * step;
          widget.onChange(Math.min(maximum ?? Infinity, rounded));
        }}
        // ค่าต่ำสุดตรวจตอนออกจากช่อง ไม่งั้นช่วง 10–100 จะพิมพ์ 50 ไม่ได้ เพราะเลข 5 ตัวแรกถูกดันเป็น 10
        onBlur={() => {
          if (typeof widget.value === 'number' && minimum !== undefined && widget.value < minimum) widget.onChange(minimum);
        }}
        slotProps={{ htmlInput: { id: widget.id, min: minimum, max: maximum, step: step ?? 'any', inputMode: step === undefined || step < 1 ? 'decimal' : 'numeric', 'aria-label': label } }}
        sx={{
          // ข้อความตัวอย่างที่ตั้งเองอาจยาวกว่าค่าเริ่มต้น
          width: uiPx(placeholder.length > 12 ? 260 : 132),
          '& .MuiOutlinedInput-root': inputRootSx,
          // ซ่อนลูกศรเพิ่มลด ตัวเลขจึงอยู่กลางช่อง (ปุ่มลูกศรบนคีย์บอร์ดยังใช้ได้)
          '& input': { py: 1.25, textAlign: 'center', fontSize: 18, fontWeight: 400, fontVariantNumeric: 'tabular-nums', MozAppearance: 'textfield' },
          '& input::placeholder': { fontSize: 15, fontWeight: 400 },
          '& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button': { WebkitAppearance: 'none', m: 0 },
        }}
      />
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
        {maximum !== undefined && `/ ${maximum}`}{widget.options.isScored === true && ' คะแนน'}
      </Typography>
    </Stack>
  );
}

/** คะแนน / ตัวเลข: ช่องกรอกเสมอ ไม่ว่าจะคิดคะแนนหรือไม่ (แถบเลื่อนเลือกได้ที่ "รูปแบบการตอบ" ในหน้าสร้างฟอร์ม) */
export function NumberInputWidget(props: WidgetProps) {
  // ข้อที่คิดคะแนนและไม่อนุญาตทศนิยม ระบบรับเฉพาะจำนวนเต็ม
  const wholeOnly = props.options.isScored === true && props.options.canUseDecimal !== true;
  return <ScoreInput widget={props} minimum={props.schema.minimum} maximum={props.schema.maximum} step={wholeOnly ? 1 : undefined} label="คำตอบเป็นตัวเลข" />;
}

export function ScoreSliderWidget(props: WidgetProps) {
  const minimum = typeof props.schema.minimum === 'number' ? props.schema.minimum : 0;
  const maximum = typeof props.schema.maximum === 'number' ? props.schema.maximum : 100;
  const answered = typeof props.value === 'number';
  const value = answered ? (props.value as number) : minimum;
  const disabled = props.disabled || props.readonly;
  // สเกลตัวเลขให้คะแนนเป็นจำนวนเต็มเสมอ
  const step = 1;
  const span = maximum - minimum;
  // ช่วงสั้นแสดงเลขทุกขีด ช่วงยาวแสดงทุกหนึ่งในสี่ (ถ้าหารลงตัว) ไม่งั้นแสดงแค่สองปลาย
  const markStep = span <= 10 ? 1 : span % 4 === 0 ? span / 4 : span;
  const marks = span > 0
    ? Array.from({ length: Math.floor(span / markStep) + 1 }, (_, index) => minimum + index * markStep).map((mark) => ({ value: mark, label: String(mark) }))
    : [];
  return (
    <Stack spacing={1.5}>
      <Box sx={{ px: 1.5 }}>
        <Slider
          value={value}
          min={minimum}
          max={maximum}
          step={step}
          disabled={disabled}
          valueLabelDisplay="auto"
          marks={marks}
          aria-label="เลื่อนเพื่อให้คะแนน"
          onChange={(_, nextValue) => props.onChange(nextValue)}
          // กดที่ค่าต่ำสุดตอนยังไม่ตอบ Slider ไม่แจ้ง onChange เพราะค่าไม่เปลี่ยน จึงบันทึกตอนปล่อยมือ
          onChangeCommitted={(_, nextValue) => { if (!answered) props.onChange(nextValue); }}
          sx={{
            display: 'block',
            '& .MuiSlider-rail': { opacity: 0.2 },
            '& .MuiSlider-markLabel': { fontSize: 14, fontVariantNumeric: 'tabular-nums' },
            // ยังไม่ตอบ: แถบและจุดจาง ไม่ให้ดูเหมือนตอบ 0 ไปแล้ว
            ...(!answered && { '& .MuiSlider-thumb, & .MuiSlider-track': { opacity: 0.35 } }),
          }}
        />
      </Box>
      <ScoreInput widget={props} minimum={minimum} maximum={maximum} step={step} label="คะแนน" />
    </Stack>
  );
}

export function SelectCardWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const placeholder = props.placeholder || 'เลือกคำตอบ';
  return (
    <TextField
      select
      fullWidth
      value={props.value ?? ''}
      disabled={props.disabled || props.readonly}
      onChange={(event) => props.onChange(event.target.value)}
      slotProps={{
        htmlInput: { id: props.id },
        select: {
          displayEmpty: true,
          renderValue: (value) => choices.find((choice) => choice.value === value)?.label
            ?? <Box component="span" sx={{ color: 'text.disabled' }}>{placeholder}</Box>,
        },
      }}
      sx={{ '& .MuiOutlinedInput-root': inputRootSx, '& .MuiSelect-select': { py: 1.5 } }}
    >
      <MenuItem value="" disabled>{placeholder}</MenuItem>
      {choices.map((choice) => <MenuItem key={String(choice.value)} value={choice.value}>{choice.label}</MenuItem>)}
    </TextField>
  );
}

/** Red → amber → green across a scale, so the ends of a Likert or emoji row read at a glance. */
function scaleTone(index: number, count: number): string {
  const tones = [ACCENT.red, ACCENT.orange, ACCENT.amber, ACCENT.lime, ACCENT.green];
  if (count <= 1) return tones[2];
  return tones[Math.round((index / (count - 1)) * (tones.length - 1))];
}

/**
 * จอเล็กเท่านั้น: ป้ายใต้สเกลแบบกระชับ ยังไม่ตอบ = ป้ายปลายซ้าย/ขวา, ตอบแล้ว = ป้ายที่เลือกอยู่กึ่งกลาง
 * แทนการยัดป้ายทุกช่องที่ต้องตัดคำหลายบรรทัด
 */
function MobileScaleCaption({ choices, value, tone }: { choices: EnumOptionsType[]; value: unknown; tone?: string }) {
  const selectedIndex = choices.findIndex((choice) => choice.value === value);
  const selected = selectedIndex >= 0 ? choices[selectedIndex] : undefined;
  return (
    <Box sx={{ display: { xs: 'block', sm: 'none' }, mt: 1 }}>
      {selected ? (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Typography
            variant="body2"
            sx={{
              px: 1.5,
              py: 0.25,
              borderRadius: 999,
              fontWeight: 500,
              textAlign: 'center',
              color: tone ?? 'text.primary',
              bgcolor: tone ? alpha(tone, 0.1) : 'action.hover',
            }}
          >
            {selected.label}
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35 }}>{choices[0]?.label}</Typography>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.35, textAlign: 'right' }}>{choices[choices.length - 1]?.label}</Typography>
        </Box>
      )}
    </Box>
  );
}

/** Agree/disagree as one connected bar of segments, labelled underneath. */
export function LikertWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const disabled = props.disabled || props.readonly;
  return (
    <Box role="radiogroup" aria-required={props.required}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(choices.length, 1)}, minmax(0, 1fr))`,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1.25,
          overflow: 'hidden',
        }}
      >
        {choices.map((choice, index) => {
          const selected = props.value === choice.value;
          const tone = scaleTone(index, choices.length);
          return (
            <ButtonBase
              key={String(choice.value)}
              role="radio"
              aria-checked={selected}
              aria-label={choice.label}
              disabled={disabled}
              onClick={() => props.onChange(choice.value)}
              sx={{
                height: uiPx(44),
                borderLeft: index === 0 ? 0 : '1px solid',
                borderColor: 'divider',
                bgcolor: selected ? tone : 'background.paper',
                color: selected ? '#fff' : 'text.primary',
                fontSize: 16,
                fontWeight: selected ? 500 : 400,
                fontVariantNumeric: 'tabular-nums',
                transition: 'background-color .15s ease',
                '&:hover': { bgcolor: selected ? tone : alpha(tone, 0.1) },
                '&.Mui-focusVisible': { boxShadow: `inset 0 0 0 2px ${tone}` },
                '&.Mui-disabled': { opacity: 1, cursor: 'default' },
              }}
            >
              {index + 1}
            </ButtonBase>
          );
        })}
      </Box>
      <MobileScaleCaption
        choices={choices}
        value={props.value}
        tone={(() => {
          const index = choices.findIndex((choice) => choice.value === props.value);
          return index >= 0 ? scaleTone(index, choices.length) : undefined;
        })()}
      />
      <Box sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: `repeat(${Math.max(choices.length, 1)}, minmax(0, 1fr))`, mt: 0.75 }}>
        {choices.map((choice) => (
          <Typography
            key={String(choice.value)}
            variant="caption"
            sx={{ px: 0.25, textAlign: 'center', lineHeight: 1.35, overflowWrap: 'anywhere', color: props.value === choice.value ? 'text.primary' : 'text.secondary', fontWeight: props.value === choice.value ? 500 : 400 }}
          >
            {choice.label}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

const EMOJI_FACES = ['😞', '🙁', '😐', '🙂', '😄'];

/** Satisfaction as a row of faces; the picked face grows and the rest fade. */
export function EmojiWidget(props: WidgetProps) {
  const choices = enumOptionsOf(props.options);
  const disabled = props.disabled || props.readonly;
  const answered = props.value !== undefined && props.value !== null && props.value !== '';
  const selectedIndex = choices.findIndex((choice) => choice.value === props.value);
  return (
    <Box>
    <Box role="radiogroup" aria-required={props.required} sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(choices.length, 1)}, minmax(0, 1fr))`, gap: { xs: 0.5, sm: 1 }, maxWidth: { xs: 360, sm: 'none' }, mx: 'auto' }}>
      {choices.map((choice, index) => {
        const selected = props.value === choice.value;
        const tone = scaleTone(index, choices.length);
        const face = EMOJI_FACES[Math.round((index / Math.max(choices.length - 1, 1)) * (EMOJI_FACES.length - 1))];
        return (
          <ButtonBase
            key={String(choice.value)}
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            aria-label={choice.label}
            onClick={() => props.onChange(choice.value)}
            sx={{
              py: { xs: 1, sm: 1.25 },
              px: 0.5,
              aspectRatio: { xs: '1 / 1', sm: 'auto' },
              borderRadius: { xs: '50%', sm: 1.25 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 0.5,
              border: '1px solid',
              borderColor: selected ? tone : 'transparent',
              bgcolor: selected ? alpha(tone, 0.08) : 'transparent',
              transition: 'background-color .15s ease, border-color .15s ease',
              '&:hover': { bgcolor: alpha(tone, 0.06) },
              '&.Mui-focusVisible': { boxShadow: `0 0 0 3px ${alpha(tone, 0.2)}` },
              '&.Mui-disabled': { opacity: 1, cursor: 'default' },
            }}
          >
            <Box
              component="span"
              aria-hidden
              sx={{
                fontSize: { xs: 30, sm: 38 },
                lineHeight: 1,
                transform: selected ? 'scale(1.15)' : 'none',
                filter: answered && !selected ? 'grayscale(0.85)' : 'none',
                opacity: answered && !selected ? 0.55 : 1,
                transition: 'transform .15s ease, filter .15s ease, opacity .15s ease',
              }}
            >
              {face}
            </Box>
            <Typography variant="caption" sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'center', lineHeight: 1.35, overflowWrap: 'anywhere', color: selected ? 'text.primary' : 'text.secondary', fontWeight: selected ? 500 : 400 }}>
              {choice.label}
            </Typography>
          </ButtonBase>
        );
      })}
    </Box>
    <Box sx={{ maxWidth: 360, mx: 'auto' }}>
      <MobileScaleCaption
        choices={choices}
        value={props.value}
        tone={selectedIndex >= 0 ? scaleTone(selectedIndex, choices.length) : undefined}
      />
    </Box>
    </Box>
  );
}

/** A row of stars; with a 0.5 step the left half of a star picks the half value. */
export function StarRatingWidget(props: WidgetProps) {
  const maximum = typeof props.schema.maximum === 'number' ? props.schema.maximum : 5;
  const step = typeof props.options.step === 'number' ? props.options.step : 1;
  const value = typeof props.value === 'number' ? props.value : null;
  const disabled = props.disabled || props.readonly;
  return (
    <Stack spacing={1.5}>
      {/* ขนาดดาวยืดตามความกว้างกล่อง (container query) ให้ครบทุกดวงในบรรทัดเดียว */}
      <Box sx={{ containerType: 'inline-size' }}>
        <Rating
          name={`${props.id}-stars`}
          value={value}
          max={maximum}
          precision={step}
          size="large"
          readOnly={disabled}
          getLabelText={(stars) => `${stars} ดาว`}
          onChange={(_, next) => props.onChange(next ?? undefined)}
          emptyIcon={<StarRoundedIcon fontSize="inherit" sx={{ color: 'action.disabledBackground' }} />}
          icon={<StarRoundedIcon fontSize="inherit" sx={{ color: ACCENT.amber }} />}
          // ขอบในของไอคอนดาวเว้นที่ไว้ เลื่อนซ้ายเล็กน้อยให้ดาวดวงแรกตรงแนวกับช่องกรอก
          sx={{ display: 'flex', width: 'fit-content', ml: '-4px', fontSize: `min(48px, calc(100cqi / ${maximum}))` }}
        />
      </Box>
      {/* ใส่ 0 ได้จากช่องนี้ เพราะดาวเลือกต่ำสุดได้ครึ่งหรือหนึ่งดวง */}
      <ScoreInput widget={props} minimum={0} maximum={maximum} step={step} label="คะแนนดาว" />
    </Stack>
  );
}

export const FORM_WIDGETS = {
  RichTextWidget,
  ChoiceCardWidget,
  CheckboxCardWidget,
  YesNoWidget,
  RatingScaleWidget,
  NumberInputWidget,
  ScoreSliderWidget,
  SelectCardWidget,
  LikertWidget,
  EmojiWidget,
  StarRatingWidget,
};
