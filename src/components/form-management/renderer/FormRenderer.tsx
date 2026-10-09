'use client';

import * as React from 'react';
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import type {
  FieldTemplateProps,
  ObjectFieldTemplateProps,
  RJSFValidationError,
} from '@rjsf/utils';
import {
  Box,
  Chip,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import type { FormDraft } from '@/models';
import { ACCENT } from '@/theme/accents';
import { toRjsfSchema } from '../builder/formBuilder';
import { activeAnswers, resolveConditions } from '../conditionalLogic';
import { FORM_WIDGETS } from './FormWidgets';

interface FormRendererProps {
  draft: FormDraft;
  formData: Record<string, unknown>;
  onChange: (formData: Record<string, unknown>) => void;
  /** แสดงหน้าตาฟอร์มจริงโดยปิดการกรอกและไม่แสดงความคืบหน้า */
  readOnly?: boolean;
}

function translateErrors(errors: RJSFValidationError[]): RJSFValidationError[] {
  return errors.map((error) => {
    if (error.name === 'required') return { ...error, message: 'กรุณาตอบคำถามนี้' };
    if (error.name === 'maxLength') return { ...error, message: 'ข้อความยาวเกินกำหนด' };
    if (error.name === 'minimum') return { ...error, message: 'ค่าน้อยกว่าที่กำหนด' };
    if (error.name === 'maximum') return { ...error, message: 'ค่ามากกว่าที่กำหนด' };
    return error;
  });
}

function countAnswered(value: unknown): number {
  if (!value || typeof value !== 'object') return 0;
  return Object.values(value).reduce((sum, item) => {
    if (Array.isArray(item)) return sum + (item.length ? 1 : 0);
    if (item && typeof item === 'object') return sum + countAnswered(item);
    return sum + (item === '' || item === undefined || item === null ? 0 : 1);
  }, 0);
}

function FormObjectTemplate({
  title,
  schema,
  properties,
  fieldPathId,
}: ObjectFieldTemplateProps) {
  const visibleProperties = properties.filter((property) => !property.hidden);
  const isRoot = fieldPathId.path.length === 0;
  if (isRoot) {
    return <Stack spacing={2.5}>{visibleProperties.map((property) => <React.Fragment key={property.name}>{property.content}</React.Fragment>)}</Stack>;
  }

  const pathPart = String(fieldPathId.path.at(-1) ?? '');
  const sectionNumber = Number(pathPart.match(/\d+/)?.[0] ?? 1);
  return (
    <Paper
      data-form-section={pathPart}
      tabIndex={-1}
      elevation={0}
      sx={{
        scrollMarginTop: 96,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: { xs: 2.5, sm: 3.5 },
        bgcolor: 'background.paper',
        boxShadow: '0 18px 45px -38px rgba(15,23,42,.65)',
      }}
    >
      <Box sx={{ height: 6, background: `linear-gradient(90deg, ${ACCENT.violet}, ${ACCENT.cyan})` }} />
      <Stack spacing={0.75} sx={{ px: { xs: 2, sm: 3 }, pt: { xs: 2, sm: 2.5 }, pb: 2 }}>
        <Chip label={`ส่วนที่ ${sectionNumber}`} size="small" sx={{ alignSelf: 'flex-start', fontWeight: 500, color: ACCENT.violet, bgcolor: alpha(ACCENT.violet, 0.09) }} />
        <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {title || `ส่วนที่ ${sectionNumber}`}
        </Typography>
        {schema.description && (
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {schema.description}
          </Typography>
        )}
      </Stack>
      <Stack spacing={1.5} sx={{ px: { xs: 1.5, sm: 2 }, pb: { xs: 1.5, sm: 2 } }}>
        {visibleProperties.map((property) => <React.Fragment key={property.name}>{property.content}</React.Fragment>)}
      </Stack>
    </Paper>
  );
}

function FormFieldTemplate({
  id,
  children,
  classNames,
  style,
  hidden,
  label,
  required,
  rawDescription,
  schema,
  uiSchema,
  errors,
  help,
}: FieldTemplateProps) {
  if (hidden) return <Box sx={{ display: 'none' }}>{children}</Box>;
  if (schema.type === 'object') {
    return <Box className={classNames} style={style}>{children}{errors}{help}</Box>;
  }

  const uiOptions = (uiSchema?.['ui:options'] ?? {}) as Record<string, unknown>;
  const questionNumber = typeof uiOptions.questionNumber === 'number'
    ? uiOptions.questionNumber
    : 0;
  const isScored = uiOptions.isScored === true;

  return (
    <Box
      className={classNames}
      style={style}
      sx={(theme) => ({
        p: { xs: 1.5, sm: 2 },
        border: '1px solid',
        borderColor: isScored ? alpha(ACCENT.amber, 0.32) : theme.palette.divider,
        borderRadius: 2.5,
        bgcolor: isScored ? alpha(ACCENT.amber, 0.022) : alpha(theme.palette.primary.main, 0.012),
        transition: 'border-color .2s ease, box-shadow .2s ease',
        '&:focus-within': {
          borderColor: isScored ? alpha(ACCENT.amber, 0.7) : alpha(theme.palette.primary.main, 0.6),
          boxShadow: `0 10px 30px -24px ${isScored ? ACCENT.amber : theme.palette.primary.main}`,
        },
      })}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', mb: rawDescription ? 0.5 : 1.5 }}>
        {questionNumber > 0 && (
          <Box sx={{ flexShrink: 0, minWidth: 30, height: 30, px: 0.75, display: 'grid', placeItems: 'center', borderRadius: 1.5, bgcolor: alpha(isScored ? ACCENT.amber : ACCENT.violet, 0.1), color: isScored ? ACCENT.amber : ACCENT.violet, fontSize: 13, fontWeight: 500 }}>
            {questionNumber}
          </Box>
        )}
        <Typography component="label" htmlFor={id} variant="subtitle1" sx={{ flex: 1, minWidth: 0, fontWeight: 500, lineHeight: 1.55, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {label || 'คำถามไม่มีชื่อ'}
          {required && <Box component="span" sx={{ ml: 0.5, color: 'error.main' }}>*</Box>}
        </Typography>
        {isScored && <Chip size="small" icon={<WorkspacePremiumOutlinedIcon />} label="ให้คะแนน" sx={{ flexShrink: 0, color: ACCENT.amber, bgcolor: alpha(ACCENT.amber, 0.1), fontWeight: 500 }} />}
      </Stack>
      {rawDescription && (
        <Typography variant="body2" color="text.secondary" sx={{ ml: questionNumber > 0 ? 4.75 : 0, mb: 1.5, lineHeight: 1.65, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {rawDescription}
        </Typography>
      )}
      <Box sx={{ ml: { sm: questionNumber > 0 ? 4.75 : 0 } }}>{children}</Box>
      {errors}
      {help}
    </Box>
  );
}

const FORM_TEMPLATES = {
  FieldTemplate: FormFieldTemplate,
  ObjectFieldTemplate: FormObjectTemplate,
};

export default function FormRenderer({ draft, formData, onChange, readOnly = false }: FormRendererProps) {
  const { schema, uiSchema } = React.useMemo(() => toRjsfSchema(draft, formData), [draft, formData]);
  const states = resolveConditions(draft, formData);
  const fieldCount = [...states.values()].filter((state) => state.visible && state.enabled).length;
  const filteredAnswers = activeAnswers(draft, formData);
  const scoredCount = draft.sections.reduce((sum, section) => sum + section.fields.filter((field) => field.scoring.enabled).length, 0);
  const answeredCount = Math.min(countAnswered(filteredAnswers), fieldCount);
  const progress = fieldCount ? (answeredCount / fieldCount) * 100 : 0;

  return (
    <Stack spacing={2.5}>
      <Paper
        elevation={0}
        sx={{
          position: 'relative',
          overflow: 'hidden',
          p: { xs: 2.25, sm: 3 },
          borderRadius: { xs: 2.5, sm: 3.5 },
          color: '#fff',
          background: `linear-gradient(135deg, #312E81 0%, ${ACCENT.violet} 58%, ${ACCENT.cyan} 135%)`,
          boxShadow: '0 24px 55px -36px rgba(49,46,129,.85)',
          '&::after': { content: '""', position: 'absolute', width: 220, height: 220, borderRadius: '50%', right: -80, top: -110, bgcolor: 'rgba(255,255,255,.09)' },
        }}
      >
        <Stack spacing={2} sx={{ position: 'relative', zIndex: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2, bgcolor: 'rgba(255,255,255,.14)' }}>
              <AssignmentTurnedInOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="overline" sx={{ color: 'rgba(255,255,255,.72)', letterSpacing: 1.2 }}>PEAK ASSESSMENT</Typography>
              <Typography variant="caption" sx={{ display: 'block', color: 'rgba(255,255,255,.82)' }}>แบบฟอร์มสำหรับการประเมินผล</Typography>
            </Box>
          </Stack>
          <Box>
            <Typography variant="h4" sx={{ fontSize: { xs: 25, sm: 32 }, fontWeight: 600, lineHeight: 1.3, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {draft.name || 'แบบฟอร์มไม่มีชื่อ'}
            </Typography>
            {draft.description && <Typography sx={{ mt: 1, maxWidth: 720, color: 'rgba(255,255,255,.82)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{draft.description}</Typography>}
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
            <Chip label={`${draft.sections.length} ส่วน`} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.13)' }} />
            <Chip label={`${fieldCount} คำถาม`} sx={{ color: '#fff', bgcolor: 'rgba(255,255,255,.13)' }} />
            {scoredCount > 0 && <Chip icon={<WorkspacePremiumOutlinedIcon />} label={`${scoredCount} ข้อให้คะแนน`} sx={{ color: '#fff', bgcolor: 'rgba(245,158,11,.28)', '& .MuiChip-icon': { color: '#fff' } }} />}
          </Stack>
        </Stack>
      </Paper>

      {!readOnly && (
        <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2 }, border: '1px solid', borderColor: 'divider', borderRadius: 2.5 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <CheckCircleOutlineRoundedIcon sx={{ color: progress === 100 ? ACCENT.green : 'text.secondary' }} />
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }}>ความคืบหน้า</Typography>
                <Typography variant="caption" color="text.secondary">ตอบแล้ว {answeredCount}/{fieldCount} ข้อ</Typography>
              </Stack>
              <LinearProgress variant="determinate" value={progress} sx={{ height: 7, borderRadius: 99 }} />
            </Box>
          </Stack>
        </Paper>
      )}

      <Form
        schema={schema}
        uiSchema={uiSchema}
        validator={validator}
        widgets={FORM_WIDGETS}
        templates={FORM_TEMPLATES}
        formData={readOnly ? formData : filteredAnswers}
        readonly={readOnly}
        liveValidate={!readOnly}
        showErrorList={false}
        transformErrors={translateErrors}
        onChange={(event) => onChange(activeAnswers(draft, (event.formData ?? {}) as Record<string, unknown>))}
        onSubmit={() => undefined}
      >
        <></>
      </Form>
    </Stack>
  );
}
