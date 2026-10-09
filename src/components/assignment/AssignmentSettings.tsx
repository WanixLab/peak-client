'use client';

import { Box, FormControlLabel, Stack, Switch, TextField, Typography } from '@mui/material';
import { softCard } from '@/theme/surfaces';

export interface AssignmentSettingsValue {
  is_anonymous: boolean;
  can_resubmit: boolean;
  max_attempts: number;
}

export const DEFAULT_ASSIGNMENT_SETTINGS: AssignmentSettingsValue = {
  is_anonymous: false,
  can_resubmit: false,
  max_attempts: 1,
};

export function validAssignmentSettings(value: AssignmentSettingsValue) {
  return !value.can_resubmit || (Number.isSafeInteger(value.max_attempts) && value.max_attempts >= 2);
}

export function AssignmentSettingsSummary({ value }: { value: Partial<AssignmentSettingsValue> }) {
  return (
    <Stack spacing={0.75}>
      <Typography variant="subtitle2">เงื่อนไขการประเมิน</Typography>
      <Typography variant="body2">การเปิดเผยชื่อ: {value.is_anonymous ? 'ไม่เปิดเผยชื่อผู้ประเมินในผลคะแนน' : 'แสดงชื่อผู้ประเมินในผลคะแนน'}</Typography>
      <Typography variant="body2">การส่งคำตอบ: {value.can_resubmit ? (Number.isSafeInteger(value.max_attempts) && (value.max_attempts ?? 0) >= 2 ? `ส่งได้ทั้งหมด ${value.max_attempts} ครั้ง (รวมครั้งแรก)` : 'กรุณาระบุจำนวนครั้งให้ถูกต้อง') : 'ส่งได้ 1 ครั้ง ไม่อนุญาตให้ส่งใหม่'}</Typography>
    </Stack>
  );
}

export default function AssignmentSettings({ value, onChange }: {
  value: AssignmentSettingsValue;
  onChange: (value: AssignmentSettingsValue) => void;
}) {
  const valid = validAssignmentSettings(value);
  return (
    <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
      <Stack spacing={2.5}>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>การเปิดเผยผู้ประเมิน</Typography>
          <FormControlLabel control={<Switch checked={value.is_anonymous} onChange={(_, checked) => onChange({ ...value, is_anonymous: checked })} />} label="ไม่เปิดเผยชื่อผู้ประเมิน" />
          <Typography variant="body2" color="text.secondary">ซ่อนชื่อผู้ประเมินในผลคะแนน โดยผู้จัดการมอบหมายยังดูรายชื่อเพื่อจัดการงานได้</Typography>
        </Box>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>การส่งคำตอบ</Typography>
          <FormControlLabel control={<Switch checked={value.can_resubmit} onChange={(_, checked) => onChange({ ...value, can_resubmit: checked, max_attempts: checked ? 2 : 1 })} />} label="อนุญาตให้ส่งคำตอบใหม่" />
          {value.can_resubmit ? (
            <TextField
              fullWidth
              label="จำนวนครั้งที่ส่งได้ทั้งหมด"
              type="number"
              value={Number.isNaN(value.max_attempts) ? '' : value.max_attempts}
              onChange={(event) => onChange({ ...value, max_attempts: event.target.value === '' ? Number.NaN : Number(event.target.value) })}
              error={!valid}
              slotProps={{ htmlInput: { min: 2, step: 1 } }}
              helperText={valid ? 'รวมการส่งครั้งแรก เช่น 3 ครั้ง = ส่งครั้งแรกและส่งใหม่อีก 2 ครั้ง' : 'กรอกจำนวนเต็มตั้งแต่ 2 ครั้งขึ้นไป'}
              sx={{ mt: 1.5 }}
            />
          ) : <Typography variant="body2" color="text.secondary">ผู้ประเมินส่งคำตอบได้เพียงครั้งเดียว</Typography>}
        </Box>
      </Stack>
    </Box>
  );
}
