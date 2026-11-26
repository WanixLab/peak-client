'use client';

import * as React from 'react';
import { Box, ButtonBase, Card, CardContent, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import LeaderboardOutlinedIcon from '@mui/icons-material/LeaderboardOutlined';
import type { LevelCriterion } from '@/data/myEvaluations';
import { softCard, RADIUS } from '@/theme/surfaces';

/**
 * ให้คะแนนแบบเลือกระดับ — 1 ระดับต่อ 1 เกณฑ์ (rubric แบบ LEVEL)
 * คะแนนของงานนี้มาจากระดับที่เลือกเท่านั้น คำตอบในฟอร์มด้านบนไม่ถูกนำมาคิดคะแนน
 */
export default function LevelScoring({ criteria, value, onChange, readOnly, color, showErrors }: {
  criteria: LevelCriterion[];
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  readOnly: boolean;
  color: string;
  showErrors: boolean;
}) {
  const done = criteria.filter((criterion) => value[criterion.id]).length;
  return (
    <Card sx={(theme) => ({ ...softCard(theme), borderTop: `6px solid ${color}` })}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 0.5 }}>
          <LeaderboardOutlinedIcon sx={{ color }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>ให้คะแนนตามเกณฑ์</Typography>
          <Typography variant="body2" color="text.secondary" data-testid="level-scoring-done">{done}/{criteria.length}</Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          เลือกระดับที่ตรงที่สุดของแต่ละเกณฑ์ คะแนนสรุปคิดจากระดับที่เลือก ต้องเลือกครบทุกเกณฑ์จึงจะส่งได้
        </Typography>
        <Stack spacing={2.5}>
          {criteria.map((criterion, index) => {
            const missing = showErrors && !value[criterion.id];
            return (
              <Box key={criterion.id} role="radiogroup" aria-label={criterion.label} data-testid="level-scoring-criterion">
                <Typography variant="subtitle1" data-testid="level-scoring-criterion-label">
                  {index + 1}. {criterion.label} <Box component="span" sx={{ color: 'error.main' }}>*</Box>
                </Typography>
                {criterion.description && <Typography variant="body2" color="text.secondary">{criterion.description}</Typography>}
                <Box sx={{ mt: 1.25, display: 'grid', gap: 1, gridTemplateColumns: { xs: '1fr', sm: `repeat(${Math.min(criterion.levels.length, 5)}, minmax(0, 1fr))` } }}>
                  {criterion.levels.map((level) => {
                    const selected = value[criterion.id] === level.id;
                    return (
                      <ButtonBase
                        key={level.id}
                        data-testid="level-scoring-level"
                        role="radio"
                        aria-checked={selected}
                        disabled={readOnly}
                        onClick={() => onChange({ ...value, [criterion.id]: level.id })}
                        sx={{
                          p: 1.25, borderRadius: RADIUS.card, border: 2, textAlign: 'left',
                          display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'flex-start',
                          borderColor: selected ? color : missing ? 'error.main' : 'divider',
                          bgcolor: selected ? alpha(color, 0.08) : 'transparent',
                          opacity: readOnly && !selected ? 0.6 : 1,
                        }}
                      >
                        <Typography variant="body2" >{level.label}</Typography>
                        <Typography variant="caption" sx={{ color: selected ? color : 'text.secondary' }}>{level.score} คะแนน</Typography>
                        {level.description && <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>{level.description}</Typography>}
                      </ButtonBase>
                    );
                  })}
                </Box>
                {missing && <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5 }} data-testid="level-scoring-criterion-error">กรุณาเลือกระดับคะแนน</Typography>}
              </Box>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}
