'use client';

import * as React from 'react';
import { Box, ButtonBase, Card, CardContent, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { STEP_META } from './AssignmentStepper';

const MAIN = ACCENT.violet;

/**
 * Vertical step list of the assignment editor. A step can be opened once every
 * step before it is valid, so the user can jump back (or forward) freely.
 */
export function EditorStepNav({ step, stepValid, visited, onSelect }: {
  step: number;
  stepValid: boolean[];
  /** Steps the user has opened; an unopened step never shows as done. */
  visited: number[];
  onSelect: (index: number) => void;
}) {
  return (
    <Card sx={softCard}>
      <CardContent sx={{ p: 1.25, '&:last-child': { pb: 1.25 } }}>
        <Stack spacing={0.5}>
          {STEP_META.map((meta, index) => {
            const active = index === step;
            const done = index !== step && visited.includes(index) && stepValid[index];
            const reachable = stepValid.slice(0, index).every(Boolean);
            const hint = done
              ? 'กรอกครบแล้ว'
              : active
                ? 'กำลังกรอก'
                : visited.includes(index)
                  ? 'ยังกรอกไม่ครบ'
                  : reachable
                    ? 'ยังไม่ได้กรอก'
                    : 'กรอกขั้นก่อนหน้าให้ครบก่อน';
            const color = active ? MAIN : done ? ACCENT.green : undefined;
            return (
              <ButtonBase
                key={meta.label}
                disabled={!reachable}
                onClick={() => onSelect(index)}
                sx={{
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  gap: 1.25,
                  px: 1.25,
                  py: 1.1,
                  borderRadius: 1.25,
                  bgcolor: active ? alpha(MAIN, 0.08) : 'transparent',
                  opacity: reachable ? 1 : 0.5,
                  '&:hover': { bgcolor: active ? alpha(MAIN, 0.1) : 'action.hover' },
                }}
              >
                <Box
                  sx={{
                    display: 'grid',
                    placeItems: 'center',
                    width: 28,
                    height: 28,
                    flexShrink: 0,
                    borderRadius: '50%',
                                        
                    color: color ? '#fff' : 'text.secondary',
                    bgcolor: color ?? 'action.hover',
                  }}
                >
                  {done ? <CheckRoundedIcon sx={{ fontSize: 17 }} /> : index + 1}
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant={active ? 'subtitle2' : 'body2'} sx={{ color: active ? MAIN : 'text.primary', lineHeight: 1.35 }}>
                    {meta.label}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.35 }}>
                    {hint}
                  </Typography>
                </Box>
              </ButtonBase>
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}

/** Live summary of what the user picked so far. */
export function EditorSummary({ rows, footer }: {
  rows: Array<{ label: string; value: React.ReactNode; muted?: boolean }>;
  footer?: React.ReactNode;
}) {
  return (
    <Card sx={softCard}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Typography variant="subtitle1" sx={{ mb: 1.25 }}>สรุปการมอบหมาย</Typography>
        <Stack spacing={1}>
          {rows.map((row) => (
            <Box key={row.label} sx={{ minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.3 }}>{row.label}</Typography>
              <Typography
                variant={row.muted ? "body2" : "subtitle2"}
                sx={{ color: row.muted ? 'text.disabled' : 'text.primary', overflowWrap: 'anywhere' }}
              >
                {row.value}
              </Typography>
            </Box>
          ))}
        </Stack>
        {footer && (
          <Box sx={{ mt: 1.75, pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>{footer}</Box>
        )}
      </CardContent>
    </Card>
  );
}
