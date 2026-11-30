'use client';

import * as React from 'react';
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import type {
  CustomValidator,
  FieldTemplateProps,
  ObjectFieldTemplateProps,
  RJSFValidationError,
} from '@rjsf/utils';
import {
  Box,
  Divider,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SxProps, Theme } from '@mui/material/styles';
import FormSurface from './FormSurface';
import type { FormSurfaceProps } from './FormSurface';
import type { FormDraft } from '@/models';
import { ACCENT } from '@/theme/accents';
import { toRjsfSchema } from '../builder/formBuilder';
import { activeAnswers, resolveConditions } from '../conditionalLogic';
import { FORM_WIDGETS } from './FormWidgets';
import { richTextToPlainText } from './richText';
import ContainerBreakpoints from './ContainerBreakpoints';

export interface FormRendererStyles {
  header?: SxProps<Theme>;
  section?: SxProps<Theme>;
  question?: SxProps<Theme>;
}

const FormStyleContext = React.createContext<FormRendererStyles>({});
/** เลขส่วนแรกที่แสดง — ใช้เมื่อแสดงบางส่วนของฟอร์ม ให้เลขส่วนตรงกับฟอร์มเต็ม */
const SectionOffsetContext = React.createContext(0);
/** คะแนนรายข้อ key = RJSF id (root_section_N_<field_code>) */
const FieldScoreContext = React.createContext<Map<string, { raw: number; max: number }>>(new Map());

export interface FormRendererProps {
  draft: FormDraft;
  formData: Record<string, unknown>;
  onChange: (formData: Record<string, unknown>) => void;
  /** แสดงหน้าตาฟอร์มจริงโดยปิดการกรอกและไม่แสดงความคืบหน้า */
  readOnly?: boolean;
  /** Override canvas spacing, background, or reading width without duplicating layout. */
  surfaceProps?: Omit<FormSurfaceProps, 'children'>;
  styles?: FormRendererStyles;
  showHeader?: boolean;
  /** Defaults to hidden in read-only mode. */
  showProgress?: boolean;
  beforeForm?: React.ReactNode;
  afterForm?: React.ReactNode;
  /** เลขของส่วนแรก (ค่าเริ่มต้น 1) เมื่อ draft เป็นเพียงบางส่วนของฟอร์ม */
  firstSectionNumber?: number;
  /** คะแนนที่ได้รายข้อ (key = field id) — แสดงแทนป้าย "ให้คะแนน" ในหน้าดูผล */
  fieldScores?: Record<string, { raw: number; max: number }>;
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
  const { section: sectionSx = [] } = React.useContext(FormStyleContext);
  const sectionOffset = React.useContext(SectionOffsetContext);
  const visibleProperties = properties.filter((property) => !property.hidden);
  const isRoot = fieldPathId.path.length === 0;
  if (isRoot) {
    return <Stack spacing={2}>{visibleProperties.map((property) => <React.Fragment key={property.name}>{property.content}</React.Fragment>)}</Stack>;
  }

  const pathPart = String(fieldPathId.path.at(-1) ?? '');
  const sectionNumber = Number(pathPart.match(/\d+/)?.[0] ?? 1) + sectionOffset;
  return (
    <Paper
      data-form-section={pathPart}
      tabIndex={-1}
      elevation={0}
      sx={[{
        scrollMarginTop: 96,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 1.5,
        bgcolor: 'background.paper',
        outline: 'none',
      }, ...(Array.isArray(sectionSx) ? sectionSx : [sectionSx])]}
    >
      <Stack spacing={0.5} sx={{ px: { xs: 2.5, sm: 4 }, pt: { xs: 2.5, sm: 3.5 }, pb: { xs: 1, sm: 1.5 } }}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, letterSpacing: 0.4 }}>
          ส่วนที่ {sectionNumber}
        </Typography>
        <Typography variant="h6" sx={{ fontWeight: 600, lineHeight: 1.4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {title || `ส่วนที่ ${sectionNumber}`}
        </Typography>
        {schema.description && (
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {schema.description}
          </Typography>
        )}
      </Stack>
      <Stack divider={<Divider flexItem sx={{ mx: { xs: 2.5, sm: 4 } }} />}>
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
  const { question: questionSx = [] } = React.useContext(FormStyleContext);
  const fieldScore = React.useContext(FieldScoreContext).get(id);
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
      // `id` is the RJSF field id (root_<section>_<field_code>) — stable per question.
      data-testid={`form-question-${id}`}
      sx={[{ px: { xs: 2.5, sm: 4 }, py: { xs: 2.5, sm: 3 } }, ...(Array.isArray(questionSx) ? questionSx : [questionSx])]}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', mb: rawDescription ? 0.5 : 1.75 }}>
        <Typography component="label" htmlFor={id} sx={{ flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 500, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {questionNumber > 0 && (
            <Box component="span" sx={{ mr: 1, color: 'text.disabled', fontVariantNumeric: 'tabular-nums' }}>
              {questionNumber}.
            </Box>
          )}
          {label || 'คำถามไม่มีชื่อ'}
          {required && <Box component="span" aria-hidden sx={{ ml: 0.5, color: 'error.main' }}>*</Box>}
        </Typography>
        {fieldScore ? (
          <Typography
            variant="caption"
            data-testid={`form-question-score-${id}`}
            sx={{ flexShrink: 0, px: 1, py: 0.25, borderRadius: 1, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: ACCENT.amber, bgcolor: (theme) => alpha(ACCENT.amber, theme.palette.mode === 'dark' ? 0.2 : 0.12) }}
          >
            {fieldScore.raw} / {fieldScore.max} คะแนน
          </Typography>
        ) : isScored && (
          <Typography variant="caption" sx={{ flexShrink: 0, color: ACCENT.amber, fontWeight: 500 }}>
            ให้คะแนน
          </Typography>
        )}
      </Stack>
      {rawDescription && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.75, lineHeight: 1.7, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {rawDescription}
        </Typography>
      )}
      {children}
      {errors}
      {help}
    </Box>
  );
}

/** จำกัดความยาวคำตอบข้อความจากข้อความล้วน ไม่นับแท็ก HTML ของ rich text */
function textLengthValidator(draft: FormDraft): CustomValidator {
  return (formData, errors) => {
    draft.sections.forEach((section, index) => {
      const key = `section_${index + 1}`;
      const answers = (formData as Record<string, Record<string, unknown> | undefined> | undefined)?.[key];
      section.fields.forEach((field) => {
        if ((field.field_type !== 'text' && field.field_type !== 'textarea') || !field.max_length) return;
        if (richTextToPlainText(answers?.[field.field_code]).length <= field.max_length) return;
        const sectionErrors = (errors as unknown as Record<string, Record<string, { addError: (message: string) => void } | undefined> | undefined>)[key];
        sectionErrors?.[field.field_code]?.addError('ข้อความยาวเกินกำหนด');
      });
    });
    return errors;
  };
}

const FORM_TEMPLATES = {
  FieldTemplate: FormFieldTemplate,
  ObjectFieldTemplate: FormObjectTemplate,
};

export default function FormRenderer({
  draft, formData, onChange, readOnly = false,
  surfaceProps, styles = {}, showHeader = true, showProgress = !readOnly,
  beforeForm, afterForm, firstSectionNumber = 1, fieldScores,
}: FormRendererProps) {
  const scoreById = React.useMemo(() => {
    const map = new Map<string, { raw: number; max: number }>();
    if (!fieldScores) return map;
    draft.sections.forEach((section, index) => section.fields.forEach((field) => {
      const score = fieldScores[field.id];
      if (score) map.set(`root_section_${index + 1}_${field.field_code}`, score);
    }));
    return map;
  }, [draft, fieldScores]);
  const headerSx = styles.header ?? [];
  const { schema, uiSchema } = React.useMemo(() => toRjsfSchema(draft, formData), [draft, formData]);
  const states = resolveConditions(draft, formData);
  const fieldCount = [...states.values()].filter((state) => state.visible && state.enabled).length;
  const filteredAnswers = activeAnswers(draft, formData);
  const scoredCount = draft.sections.reduce((sum, section) => sum + section.fields.filter((field) => field.scoring.enabled).length, 0);
  const answeredCount = Math.min(countAnswered(filteredAnswers), fieldCount);
  const progress = fieldCount ? (answeredCount / fieldCount) * 100 : 0;

  return (
    <SectionOffsetContext.Provider value={firstSectionNumber - 1}>
    <FieldScoreContext.Provider value={scoreById}>
    <FormStyleContext.Provider value={styles}>
      <FormSurface {...surfaceProps}>
        {/* responsive ตามความกว้างกล่องฟอร์ม ไม่ใช่หน้าจอ — ดู ContainerBreakpoints */}
        <ContainerBreakpoints>
        <Stack spacing={2}>
          {beforeForm}
          {showHeader && <Paper
            elevation={0}
            sx={[{
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.5,
              bgcolor: 'background.paper',
            }, ...(Array.isArray(headerSx) ? headerSx : [headerSx])]}
          >
            <Box sx={{ height: 4, bgcolor: 'primary.main' }} />
            <Box sx={{ px: { xs: 2.5, sm: 4 }, pt: { xs: 2.5, sm: 3.5 }, pb: { xs: 2.5, sm: 3 } }}>
              <Typography variant="h5" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 600, lineHeight: 1.35, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {draft.name || 'แบบฟอร์มไม่มีชื่อ'}
              </Typography>
              {draft.description && (
                <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.75, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                  {draft.description}
                </Typography>
              )}
              <Stack direction="row" spacing={2.5} sx={{ mt: 2, flexWrap: 'wrap', rowGap: 0.5 }}>
                <Typography variant="body2" color="text.secondary">{draft.sections.length} ส่วน</Typography>
                <Typography variant="body2" color="text.secondary">{fieldCount} คำถาม</Typography>
                {scoredCount > 0 && <Typography variant="body2" color="text.secondary">{scoredCount} ข้อให้คะแนน</Typography>}
              </Stack>
            </Box>
            {showProgress && (
              <Box sx={{ px: { xs: 2.5, sm: 4 }, py: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <LinearProgress
                    variant="determinate"
                    value={progress}
                    aria-label="ความคืบหน้า"
                    sx={{
                      flex: 1,
                      height: 4,
                      borderRadius: 99,
                      bgcolor: 'action.hover',
                      '& .MuiLinearProgress-bar': { borderRadius: 99, bgcolor: progress === 100 ? ACCENT.green : 'primary.main' },
                    }}
                  />
                  <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    {answeredCount}/{fieldCount}
                  </Typography>
                </Stack>
              </Box>
            )}
          </Paper>}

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
            customValidate={textLengthValidator(draft)}
            // ไม่ให้ rjsf เลือกตัวเลือกแรกของ oneOf ไว้ให้ก่อน (ค่าเริ่มต้นของ v6) — ผู้ประเมินต้องเลือกเอง
            experimental_defaultFormStateBehavior={{ constAsDefaults: 'skipOneOf' }}
            onChange={(event) => onChange(activeAnswers(draft, (event.formData ?? {}) as Record<string, unknown>))}
            onSubmit={() => undefined}
          >
            <></>
          </Form>
          {afterForm}
        </Stack>
        </ContainerBreakpoints>
      </FormSurface>
    </FormStyleContext.Provider>
    </FieldScoreContext.Provider>
    </SectionOffsetContext.Provider>
  );
}
