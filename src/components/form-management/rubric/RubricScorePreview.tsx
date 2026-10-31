'use client';

import * as React from 'react';
import {
  Alert, Box, Card, CardContent, Stack, Table, TableBody, TableCell, TableContainer, TableFooter, TableHead, TableRow, Typography,
} from '@mui/material';
import type { RubricDto } from '@/models';
import { softCard } from '@/theme/surfaces';
import { FORMULA_HELP, FORMULA_LABEL, num, type FieldChoice } from './rubricConfig';

const format = (value: number) => Number(value.toFixed(2)).toLocaleString('th-TH');

/**
 * How the final score of one rubric is put together, before anyone evaluates:
 * each criterion's full score, its weight and its share of the total, mirroring
 * the server's `totalOf` (score-formula.ts). A criterion without a full score
 * (no max on its field, no level yet) is not scored at all, so it is flagged.
 */
export default function RubricScorePreview({ rubric, fieldMap }: {
  rubric: RubricDto;
  fieldMap: Map<string, FieldChoice>;
}) {
  const rows = rubric.rubric_criteria.map((criterion) => {
    const field = criterion.field_id ? fieldMap.get(criterion.field_id) : undefined;
    const max = rubric.scoring_mode === 'FIELD'
      ? field?.maxScore ?? null
      : criterion.rubric_levels.length
        ? Math.max(...criterion.rubric_levels.map((level) => num(level.score)))
        : null;
    return {
      id: criterion.id,
      label: criterion.label,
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

  return (
    <Card sx={softCard}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>การคิดคะแนนรวม</Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
          {FORMULA_LABEL[rubric.formula_type]} · {FORMULA_HELP[rubric.formula_type]}
        </Typography>
        <TableContainer sx={{ border: 1, borderColor: 'divider', borderRadius: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover', '& th': { whiteSpace: 'nowrap', color: 'text.secondary' } }}>
                <TableCell sx={{ fontWeight: 600 }}>หัวข้อ</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>{rubric.scoring_mode === 'FIELD' ? 'คำถาม' : 'ระดับ'}</TableCell>
                <TableCell align="right" sx={{ fontWeight: 600 }}>คะแนนเต็ม</TableCell>
                {weighted && <TableCell align="right" sx={{ fontWeight: 600 }}>น้ำหนัก</TableCell>}
                <TableCell align="right" sx={{ fontWeight: 600 }}>สัดส่วนในคะแนนรวม</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} sx={row.max == null ? { bgcolor: 'action.hover' } : undefined}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell sx={{ color: 'text.secondary', maxWidth: 220, overflowWrap: 'anywhere' }}>{row.source}</TableCell>
                  <TableCell align="right" sx={{ color: row.max == null ? 'error.main' : undefined }}>
                    {row.max == null ? 'ยังไม่ได้ตั้ง' : format(row.max)}
                  </TableCell>
                  {weighted && <TableCell align="right">{format(row.weight)}%</TableCell>}
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>{format(shareOf(row))}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2} sx={{ fontWeight: 600, color: 'text.primary' }}>คะแนนรวมเต็ม</TableCell>
                <TableCell align="right" colSpan={weighted ? 2 : 1} sx={{ fontWeight: 600, color: 'text.primary' }}>
                  {format(fullScore)}{rubric.formula_type === 'weighted_average' ? ' (ร้อยละ)' : ''}
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 600, color: 'text.primary' }}>100%</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </TableContainer>
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          {threshold != null && (
            <Box sx={{ pl: 1.5, borderLeft: '2px solid', borderColor: 'success.main' }}>
              <Typography variant="body2">
                ผ่านเมื่อได้ตั้งแต่ {format(threshold)}% หรือ {format((fullScore * threshold) / 100)} จาก {format(fullScore)} คะแนน
              </Typography>
            </Box>
          )}
          {scored.length < rows.length && (
            <Alert severity="warning">
              หัวข้อที่ยังไม่ได้ตั้งคะแนนเต็มจะไม่ถูกนำมาคิดคะแนน {rubric.scoring_mode === 'FIELD' ? 'กด “ตั้งคะแนน” ที่หัวข้อเพื่อกำหนดคะแนนเต็มของคำถาม' : 'เพิ่มระดับคะแนนให้หัวข้อนั้น'}
            </Alert>
          )}
          <Typography variant="caption" color="text.secondary">
            {rubric.scoring_mode === 'FIELD'
              ? 'ข้อที่ผู้ประเมินไม่ได้ตอบนับเป็น 0 และคำถามที่เลือกได้หลายข้อจะได้คะแนนไม่เกินคะแนนเต็ม'
              : 'ผู้ประเมินต้องเลือกระดับให้ครบทุกหัวข้อจึงจะส่งการประเมินได้'}
            {' '}เมื่อมีผู้ประเมินหลายคน คะแนนแต่ละหัวข้อใช้ค่าเฉลี่ยของทุกคนก่อนรวม
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
