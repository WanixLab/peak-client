'use client';

import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { percentTone } from '@/components/assignment/formKit';
import { FORM_READING_WIDTH } from './FormSurface';

/** แถบความคืบหน้าเหนือฟอร์ม ติดด้านบนตอนเลื่อน — ใช้ทั้งหน้าประเมินและตัวอย่างฟอร์ม ให้หน้าตาตรงกัน */
export default function FormProgressBar({ percent, top = 0 }: {
  percent: number;
  /** ระยะจากขอบบน เช่น ความสูงของแถบหัวเว็บ */
  top?: number | string | Record<string, number | string>;
}) {
  const tone = percentTone(percent);
  return (
    <Box data-testid="form-progress-bar" sx={{ position: 'sticky', top, zIndex: 5, py: 0.75, width: '100%', maxWidth: FORM_READING_WIDTH, alignSelf: 'center', bgcolor: 'background.default' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5, gap: 1 }}>
        <Typography variant="caption" color="text.secondary">ความคืบหน้าการกรอกแบบประเมิน</Typography>
        <Typography variant="caption" sx={{ fontWeight: 600 }}>{percent}%</Typography>
      </Stack>
      <LinearProgress
        variant="determinate"
        value={percent}
        aria-label={`ความคืบหน้า ${percent}%`}
        sx={{ height: 6, borderRadius: 8, bgcolor: alpha(tone, 0.14), '& .MuiLinearProgress-bar': { bgcolor: tone, borderRadius: 8 } }}
      />
    </Box>
  );
}
