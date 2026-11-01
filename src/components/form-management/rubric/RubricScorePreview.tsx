'use client';

import * as React from 'react';
import { Alert, Box, Card, CardContent, Stack, Tooltip, Typography } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import type { RubricDto } from '@/models';
import SectionHeader from '@/components/common/SectionHeader';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { FORMULA_HELP, FORMULA_LABEL, num, type FieldChoice } from './rubricConfig';

const format = (value: number) => Number(value.toFixed(2)).toLocaleString('th-TH');

/** One hue per criterion, reused by the stacked bar and the row dots. */
const SEGMENT_COLORS = [
  ACCENT.violet, ACCENT.blue, ACCENT.cyan, ACCENT.green, ACCENT.amber,
  ACCENT.pink, ACCENT.indigo, ACCENT.teal, ACCENT.orange, ACCENT.lime,
];

/** Summary pill that reads as a phrase: muted label, bold value, muted hint. */
function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: 'inline-flex', alignItems: 'baseline', gap: 0.75, px: 1.5, py: 0.75,
        borderRadius: 1.25, bgcolor: 'action.hover', whiteSpace: 'nowrap',
      }}
    >
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Box>
  );
}

/**
 * How the final score of one rubric is put together, before anyone evaluates:
 * each criterion's full score and its share of the total, mirroring the
 * server's `totalOf` (score-formula.ts). A criterion without a full score
 * (no max on its field, no level yet) is not scored at all, so it is flagged.
 *
 * "Share" is the criterion's real effect on the total (always sums to 100%);
 * "weight" is what the user typed. They only differ when weights don't add up
 * to 100, so the weight is shown only then.
 */
export default function RubricScorePreview({ rubric, fieldMap }: {
  rubric: RubricDto;
  fieldMap: Map<string, FieldChoice>;
}) {
  const rows = rubric.rubric_criteria.map((criterion, index) => {
    const field = criterion.field_id ? fieldMap.get(criterion.field_id) : undefined;
    const max = rubric.scoring_mode === 'FIELD'
      ? field?.maxScore ?? null
      : criterion.rubric_levels.length
        ? Math.max(...criterion.rubric_levels.map((level) => num(level.score)))
        : null;
    return {
      id: criterion.id,
      label: criterion.label,
      color: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
      source: rubric.scoring_mode === 'FIELD'
        ? field?.label ?? 'ไม่พบคำถามที่ผูกไว้'
        : `${criterion.rubric_levels.length} ระดับ`,
      max: max != null && max > 0 ? max : null,
      weight: num(criterion.weight),
    };
  });
  const scored = rows.filter((row) => row.max != null);
  const weighted = rubric.formula_type.startsWith('weighted');
  const totalWeight = scored.reduce((sum, row) => sum + row.weight, 0);
  const totalMaxSum = scored.reduce((sum, row) => sum + (row.max ?? 0), 0);
  const fullScore = {
    sum: totalMaxSum,
    average: scored.length ? totalMaxSum / scored.length : 0,
    weighted_sum: totalWeight,
    weighted_average: 100,
  }[rubric.formula_type];
  const shareOf = (row: (typeof rows)[number]) => {
    if (row.max == null) return 0;
    if (weighted) return totalWeight > 0 ? (row.weight / totalWeight) * 100 : 0;
    return totalMaxSum > 0 ? (row.max / totalMaxSum) * 100 : 0;
  };
  const threshold = rubric.pass_threshold == null ? null : num(rubric.pass_threshold);
  // Weight is worth showing only when it isn't already the share.
  const showWeight = weighted && Math.abs(totalWeight - 100) > 0.001;

  const notes = rubric.scoring_mode === 'FIELD'
    ? 'ข้อที่ไม่ได้ตอบนับเป็น 0 และคำถามเลือกหลายข้อได้คะแนนไม่เกินคะแนนเต็ม'
    : 'ผู้ประเมินต้องเลือกระดับให้ครบทุกหัวข้อ';
  const notesAll = `${notes} เมื่อมีผู้ประเมินหลายคน คะแนนแต่ละหัวข้อใช้ค่าเฉลี่ยของทุกคนก่อนรวม`;

  return (
    <Card sx={softCard}>
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        {/* Title and the three key numbers share one row. */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={{ xs: 1.5, md: 3 }}
          sx={{ alignItems: { md: 'center' } }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <SectionHeader
              title="การคิดคะแนนรวม"
              meta={
                <Tooltip title={`${FORMULA_HELP[rubric.formula_type]} ${notesAll}`}>
                  <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, cursor: 'help' }}>
                    {FORMULA_LABEL[rubric.formula_type]}
                    <InfoOutlinedIcon sx={{ fontSize: 15 }} />
                  </Box>
                </Tooltip>
              }
            />
          </Box>
          <Stack direction="row" sx={{ flexShrink: 0, gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Stat
              label="คะแนนเต็ม"
              value={`${format(fullScore)}${rubric.formula_type === 'weighted_average' ? '%' : ''}`}
            />
            {threshold == null ? (
              <Stat label="ไม่กำหนดเกณฑ์ผ่าน" value="" />
            ) : (
              <Stat
                label="ผ่านเมื่อได้"
                value={`≥ ${format(threshold)}%`}
                hint={`(${format((fullScore * threshold) / 100)} คะแนน)`}
              />
            )}
            <Stat label="นับคะแนน" value={`${scored.length}/${rows.length}`} hint="หัวข้อ" />
          </Stack>
        </Stack>

        {/* Stacked bar: how much each criterion counts towards the total. */}
        {scored.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}>
              <Typography variant="caption" color="text.secondary">
                แต่ละหัวข้อมีผลต่อคะแนนรวมเท่าไร
              </Typography>
              <Typography variant="caption" color="text.secondary">รวม 100%</Typography>
            </Stack>
            <Stack direction="row" sx={{ height: 10, borderRadius: 99, overflow: 'hidden', gap: '2px', bgcolor: 'action.hover' }}>
              {scored.map((row) => (
                <Tooltip key={row.id} title={`${row.label}: ${format(shareOf(row))}%`}>
                  <Box sx={{ width: `${shareOf(row)}%`, bgcolor: row.color }} />
                </Tooltip>
              ))}
            </Stack>
          </Box>
        )}

        {/* Legend: one compact item per criterion, wrapping across the row. */}
        <Box sx={{ mt: 1.5, display: 'flex', flexWrap: 'wrap', columnGap: 2.5, rowGap: 0.75 }}>
          {rows.map((row) => {
            const missing = row.max == null;
            return (
              <Tooltip
                key={row.id}
                title={`${row.source}: ${missing ? 'ยังไม่ได้ตั้งคะแนนเต็ม' : `เต็ม ${format(row.max ?? 0)} คะแนน`}${showWeight && !missing ? `, น้ำหนัก ${format(row.weight)}` : ''}`}
              >
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0, maxWidth: 260, cursor: 'default' }}>
                  <Box sx={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, bgcolor: missing ? 'action.disabled' : row.color }} />
                  <Typography variant="caption" noWrap sx={{ color: missing ? 'error.main' : 'text.secondary', minWidth: 0 }}>
                    {row.label}
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 600, flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                    {missing ? '—' : `${format(shareOf(row))}%`}
                  </Typography>
                </Stack>
              </Tooltip>
            );
          })}
        </Box>

        {(scored.length < rows.length || showWeight) && (
          <Alert severity="warning" sx={{ mt: 1.5, py: 0 }}>
            {scored.length < rows.length
              ? `หัวข้อที่ยังไม่ได้ตั้งคะแนนเต็มจะไม่ถูกนำมาคิดคะแนน ${rubric.scoring_mode === 'FIELD' ? 'กด “ตั้งคะแนน” ที่หัวข้อ' : 'เพิ่มระดับคะแนนให้หัวข้อนั้น'}`
              : `น้ำหนักรวม ${format(totalWeight)} ไม่เท่ากับ 100 ระบบปรับเป็นสัดส่วนให้รวม 100% อัตโนมัติ`}
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
