'use client';

import * as React from 'react';
import {
  Box,
  FormControl,
  FormHelperText,
  FormLabel,
  InputAdornment,
  OutlinedInput,
  Stack,
} from '@mui/material';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import BadgeIcon from '@mui/icons-material/Badge';
import DriveFileRenameOutlineIcon from '@mui/icons-material/DriveFileRenameOutline';
import NotesIcon from '@mui/icons-material/NotesOutlined';
import SectionAccordion from '../SectionAccordion';
import { softCard } from '@/theme/surfaces';
import type { GroupFormValues } from '../groupPermissionForm';

/** Label sits above the input; the required `*` is painted red. */
const labelSx = {
  mb: 0.75,
  color: 'text.primary',
  '&.Mui-focused': { color: 'text.primary' },
  '& .MuiFormLabel-asterisk': { color: 'error.main' },
} as const;

/** Reserve helper-text space so the layout doesn't jump when errors appear. */
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

/** A leading icon adornment tinted like placeholder text. */
const leadingIcon = (Icon: typeof DriveFileRenameOutlineIcon) => (
  <InputAdornment position="start">
    <Icon fontSize="small" sx={{ color: 'text.disabled' }} />
  </InputAdornment>
);

/** "ข้อมูลกลุ่ม" — group name & description (react-hook-form fields). */
export default function GroupInfoSection({
  register,
  errors,
  open,
  onToggle,
}: {
  register: UseFormRegister<GroupFormValues>;
  errors: FieldErrors<GroupFormValues>;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <SectionAccordion icon={BadgeIcon} title="ข้อมูลกลุ่ม" expanded={open} onToggle={onToggle}>
      <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
      <Stack spacing={1.5}>
        <FormControl fullWidth required error={Boolean(errors.name)}>
          <FormLabel sx={labelSx}>ชื่อกลุ่มสิทธิ์</FormLabel>
          <OutlinedInput
            {...register('name')}
            placeholder="เช่น กรรมการประเมิน"
            autoFocus
          />
          <FormHelperText sx={helperSx}>
            {errors.name?.message ?? 'ชื่อที่จะแสดงในรายการกลุ่มสิทธิ์'}
          </FormHelperText>
        </FormControl>

        <FormControl fullWidth>
          <FormLabel sx={labelSx}>
            รายละเอียด
            <Box component="span" sx={{ ml: 0.75, color: 'text.disabled', fontWeight: 400 }}>
              (ไม่บังคับ)
            </Box>
          </FormLabel>
          <OutlinedInput
            {...register('description')}
            placeholder="อธิบายขอบเขต/หน้าที่ของกลุ่มนี้"
            multiline
            minRows={3}
          />
          <FormHelperText sx={helperSx}>
            อธิบายสั้น ๆ เพื่อให้ทีมเข้าใจว่ากลุ่มนี้ใช้ทำอะไร
          </FormHelperText>
        </FormControl>
      </Stack>
      </Box>
    </SectionAccordion>
  );
}
