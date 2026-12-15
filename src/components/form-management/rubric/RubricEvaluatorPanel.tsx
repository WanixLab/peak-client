'use client';

import * as React from 'react';
import { Alert, Box, ButtonBase, Paper, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { FormDraft, RubricDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { FORMULA_LABEL, SCORING_MODE_META, num } from './rubricConfig';

export type PreviewRubric = Omit<RubricDto, 'form_versions'>;

const format = (value: number) => Number(value.toFixed(2)).toLocaleString('th-TH');

type DraftField = FormDraft['sections'][number]['fields'][number];

/**
 * The draft as the evaluator of `rubric` sees it: only questions that really
 * feed the score keep the "ให้คะแนน" mark. In LEVEL mode no answer is scored,
 * in FIELD mode only questions bound to a criterion are.
 */
export function draftForRubric(draft: FormDraft, rubric: PreviewRubric | null): FormDraft {
  if (!rubric) return draft;
  const bound = new Set(rubric.rubric_criteria.map((item) => item.field_id).filter(Boolean));
  return {
    ...draft,
    sections: draft.sections.map((section) => ({
      ...section,
      fields: section.fields.map((field) => ({
        ...field,
        scoring: {
          ...field.scoring,
          enabled: rubric.scoring_mode === 'FIELD' && field.scoring.enabled && bound.has(field.id ?? ''),
        },
      })),
    })),
  };
}

const findField = (draft: FormDraft, fieldId: string | null) => {
  for (const [index, section] of draft.sections.entries()) {
    const field = section.fields.find((item) => item.id === fieldId);
    if (field) return { field, sectionKey: `section_${index + 1}` };
  }
  return null;
};

/** Score of one answer, mirroring how the server reads a scored question. */
function answerScore(field: DraftField, answer: unknown): number | null {
  if (answer === undefined || answer === null || answer === '') return null;
  const max = field.scoring.max_score;
  const clamp = (value: number) => {
    const low = Math.max(value, field.scoring.min_score ?? -Infinity);
    return max == null ? low : Math.min(low, max);
  };
  if (field.scoring.scoring_type === 'option' || field.options.some((item) => item.score != null)) {
    if (typeof answer === 'boolean') return clamp(field.options[answer ? 0 : 1]?.score ?? 0);
    const values = Array.isArray(answer) ? answer : [answer];
    if (!values.length) return null;
    const total = values.reduce<number>(
      (sum, value) => sum + (field.options.find((item) => item.value === value)?.score ?? 0),
      0,
    );
    return clamp(total);
  }
  const value = Number(answer);
  return Number.isFinite(value) ? clamp(value) : null;
}

interface Props {
  rubric: PreviewRubric;
  draft: FormDraft;
  formData: Record<string, unknown>;
  levels: Record<string, string>;
  onLevelsChange: (levels: Record<string, string>) => void;
}

/**
 * The scoring part of the form preview: what the evaluator does for this
 * rubric (pick a level per criterion, or nothing extra in FIELD mode) and the
 * score the current answers would give. An estimate — the server is final.
 */
export default function RubricEvaluatorPanel({ rubric, draft, formData, levels, onLevelsChange }: Props) {
  const isLevel = rubric.scoring_mode === 'LEVEL';
  const criteria = [...rubric.rubric_criteria].sort((a, b) => a.sort_order - b.sort_order);

  const rows = criteria.map((criterion) => {
    const weight = num(criterion.weight);
    if (isLevel) {
      const options = [...criterion.rubric_levels].sort((a, b) => a.level_no - b.level_no);
      const max = options.length ? Math.max(...options.map((level) => num(level.score))) : 0;
      const picked = options.find((level) => level.id === levels[criterion.id]);
      return { criterion, options, max, weight, score: picked ? num(picked.score) : null, source: null as string | null };
    }
    const found = findField(draft, criterion.field_id);
    const sectionAnswers = found ? (formData[found.sectionKey] as Record<string, unknown> | undefined) : undefined;
    const score = found ? answerScore(found.field, sectionAnswers?.[found.field.field_code]) : null;
    return {
      criterion,
      options: [],
      max: found?.field.scoring.max_score ?? 0,
      weight,
      // Unanswered counts as 0 in FIELD mode.
      score: score ?? 0,
      answered: score != null,
      source: found?.field.label ?? 'ไม่พบคำถามที่ผูกไว้',
    };
  });

  const scored = rows.filter((row) => row.max > 0);
  const totalWeight = scored.reduce((sum, row) => sum + row.weight, 0);
  const sumScore = scored.reduce((sum, row) => sum + (row.score ?? 0), 0);
  const sumMax = scored.reduce((sum, row) => sum + row.max, 0);
  const weightedSum = scored.reduce((sum, row) => sum + ((row.score ?? 0) / row.max) * row.weight, 0);
  const total = {
    sum: sumScore,
    average: scored.length ? sumScore / scored.length : 0,
    weighted_sum: weightedSum,
    weighted_average: totalWeight > 0 ? (weightedSum / totalWeight) * 100 : 0,
  }[rubric.formula_type];
  const full = {
    sum: sumMax,
    average: scored.length ? sumMax / scored.length : 0,
    weighted_sum: totalWeight,
    weighted_average: 100,
  }[rubric.formula_type];
  const percent = full > 0 ? (total / full) * 100 : 0;
  const threshold = rubric.pass_threshold == null ? null : num(rubric.pass_threshold);
  const pending = isLevel ? rows.filter((row) => row.score == null).length : 0;
  const passed = threshold == null ? null : percent >= threshold;

  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5, overflow: 'hidden' }}>
      <Box sx={{ height: 4, bgcolor: ACCENT.violet }} />
      <Box sx={{ px: { xs: 2.5, sm: 4 }, py: { xs: 2.5, sm: 3 } }}>
        <Typography sx={{ fontSize: 17, fontWeight: 600 }}>{rubric.name}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {SCORING_MODE_META[rubric.scoring_mode].label} {FORMULA_LABEL[rubric.formula_type]}
          {threshold != null && `, ผ่านเมื่อ ≥ ${format(threshold)}%`}
        </Typography>

        <Stack spacing={2.5} sx={{ mt: 2.5 }}>
          {rows.map((row, index) => (
            <Box key={row.criterion.id} data-testid="rubric-evaluator-criterion">
              <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                <Typography sx={{ flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 500 }}>
                  <Box component="span" sx={{ mr: 1, color: 'text.disabled' }}>{index + 1}.</Box>
                  {row.criterion.label}
                  {isLevel && <Box component="span" aria-hidden sx={{ ml: 0.5, color: 'error.main' }}>*</Box>}
                </Typography>
                <Typography variant="body2" sx={{ flexShrink: 0, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: row.score == null ? 'text.disabled' : ACCENT.violet }}>
                  {row.score == null ? '–' : format(row.score)} / {format(row.max)}
                </Typography>
              </Stack>
              {row.criterion.description && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{row.criterion.description}</Typography>
              )}
              {isLevel ? (
                <Box sx={{ mt: 1.25, display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: `repeat(${Math.min(row.options.length || 1, 5)}, 1fr)` } }}>
                  {row.options.map((level) => {
                    const active = levels[row.criterion.id] === level.id;
                    return (
                      <ButtonBase
                        key={level.id}
                        data-testid="rubric-evaluator-level-option"
                        onClick={() => onLevelsChange({ ...levels, [row.criterion.id]: level.id })}
                        sx={{
                          display: 'block', textAlign: 'left', p: 1.25, borderRadius: 1.25, border: '1px solid',
                          borderColor: active ? ACCENT.violet : 'divider',
                          bgcolor: active ? alpha(ACCENT.violet, 0.08) : 'transparent',
                        }}
                      >
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{level.label}</Typography>
                        <Typography variant="caption" sx={{ color: ACCENT.violet, fontWeight: 600 }}>{format(num(level.score))} คะแนน</Typography>
                        {level.description && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>{level.description}</Typography>
                        )}
                      </ButtonBase>
                    );
                  })}
                  {!row.options.length && <Typography variant="caption" color="error.main">หัวข้อนี้ยังไม่มีระดับคะแนน</Typography>}
                </Box>
              ) : (
                <Typography variant="caption" color="text.secondary">
                  จากข้อ “{row.source}”{'answered' in row && !row.answered ? ', ยังไม่ได้ตอบ นับเป็น 0' : ''}
                </Typography>
              )}
            </Box>
          ))}
        </Stack>

        <Box sx={{ mt: 3, p: 2, borderRadius: 1.25, bgcolor: 'action.hover' }}>
          <Stack direction="row" sx={{ alignItems: 'baseline', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant="body2" color="text.secondary">คะแนนรวม (ประมาณการ)</Typography>
            <Typography sx={{ fontWeight: 700, fontSize: 20, fontVariantNumeric: 'tabular-nums' }} data-testid="rubric-evaluator-total">
              {format(total)}{rubric.formula_type === 'weighted_average' ? '%' : ''}
              <Box component="span" sx={{ fontSize: 14, fontWeight: 500, color: 'text.secondary' }}>
                {' '}/ {format(full)}{rubric.formula_type === 'weighted_average' ? '%' : ''} ({format(percent)}%)
              </Box>
            </Typography>
          </Stack>
          {pending > 0 ? (
            <Typography variant="caption" color="text.secondary" data-testid="rubric-evaluator-pending">ยังไม่ได้เลือกระดับ {pending} หัวข้อ</Typography>
          ) : passed != null && (
            <Typography variant="caption" sx={{ fontWeight: 600, color: passed ? ACCENT.green : 'error.main' }} data-testid="rubric-evaluator-result">
              {passed ? 'ผ่านเกณฑ์' : 'ไม่ผ่านเกณฑ์'}
            </Typography>
          )}
        </Box>
      </Box>
    </Paper>
  );
}

/** One-line note above the form that says where the score comes from. */
export function RubricModeNote({ rubric }: { rubric: PreviewRubric }) {
  return (
    <Alert severity="info" sx={{ borderRadius: 1.5 }}>
      {rubric.scoring_mode === 'LEVEL'
        ? 'เกณฑ์นี้ให้ผู้ประเมินเลือกระดับคะแนนท้ายฟอร์ม คำตอบในฟอร์มจะถูกบันทึกไว้ แต่ไม่ถูกนำไปคิดคะแนน'
        : 'เกณฑ์นี้คิดคะแนนจากคำตอบของข้อที่มีป้าย “ให้คะแนน” เท่านั้น ดูคะแนนที่ได้ท้ายฟอร์ม'}
    </Alert>
  );
}
