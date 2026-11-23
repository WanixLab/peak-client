'use client';

import * as React from 'react';
import { Autocomplete, FormControl, FormHelperText, FormLabel, TextField } from '@mui/material';
import { Controller, type Control } from 'react-hook-form';
import type { StudentUserRefDto } from '@/models';
import * as studentService from '@/services/studentService';
import type { StudentFormValues } from '@/components/validate/studentForm';
import { helperSx, labelSx, useFormTestId, withInputTestId } from './formKit';

/** รอให้หยุดพิมพ์ก่อนค้นหา จะได้ไม่ยิง API ทุกตัวอักษร */
const SEARCH_DELAY_MS = 300;

const optionLabel = (user: StudentUserRefDto) => `${user.name} (${user.username})`;

/**
 * Dropdown ค้นหาบัญชีผู้ใช้ประเภท Student ที่ยังไม่ผูกกับนักศึกษา (GET /students/student-users)
 * — ค้นหาฝั่ง server จาก username / ชื่อ / อีเมล; ผูกกับช่อง `userId` ของฟอร์มนักศึกษา
 */
export default function StudentUserPicker({
  control,
  errorMessage,
  onUserChange,
}: {
  control: Control<StudentFormValues>;
  errorMessage?: string;
  /** เรียกเมื่อเลือก/ล้างบัญชี — ใช้เติมชื่อนักศึกษาให้อัตโนมัติ */
  onUserChange?: (user: StudentUserRefDto | null) => void;
}) {
  const testId = useFormTestId();
  const [selected, setSelected] = React.useState<StudentUserRefDto | null>(null);
  const [keyword, setKeyword] = React.useState('');
  const [options, setOptions] = React.useState<StudentUserRefDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      studentService.studentUsers(keyword.trim() || undefined)
        .then((rows) => { if (!cancelled) { setOptions(rows); setLoadError(false); } })
        .catch(() => { if (!cancelled) setLoadError(true); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, SEARCH_DELAY_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [keyword]);

  // คงบัญชีที่เลือกไว้ในตัวเลือกเสมอ แม้ผลค้นหารอบใหม่จะไม่มีบัญชีนั้น
  const allOptions = selected && !options.some((user) => user.id === selected.id) ? [selected, ...options] : options;
  const emptyHint = keyword.trim()
    ? 'ไม่พบบัญชีที่ค้นหา'
    : 'ยังไม่มีบัญชีนักศึกษาที่ว่าง — สร้างบัญชีใหม่ได้ที่แท็บ "สร้างบัญชีใหม่"';
  const helperText = loadError
    ? 'โหลดรายการบัญชีไม่สำเร็จ กรุณาลองพิมพ์ค้นหาใหม่'
    : !loading && !keyword.trim() && options.length === 0
      ? emptyHint
      : 'แสดงเฉพาะบัญชีประเภทนักศึกษาที่ยังไม่ผูกกับนักศึกษาคนอื่น (สูงสุด 50 รายการ)';

  return (
    <FormControl fullWidth required error={Boolean(errorMessage) || loadError}>
      <FormLabel sx={labelSx}>บัญชีผู้ใช้</FormLabel>
      <Controller
        control={control}
        name="userId"
        render={({ field }) => (
          <Autocomplete
            options={allOptions}
            value={selected}
            loading={loading}
            // ค้นหาฝั่ง server แล้ว — ไม่ต้องกรองซ้ำฝั่ง client
            filterOptions={(items) => items}
            onChange={(_, user) => {
              setSelected(user);
              field.onChange(user?.id ?? '');
              onUserChange?.(user);
            }}
            onInputChange={(_, value, reason) => { if (reason === 'input' || reason === 'clear') setKeyword(value); }}
            onBlur={field.onBlur}
            getOptionLabel={optionLabel}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderOption={({ key, ...props }, user) => (
              <li key={key} {...props} data-testid="select-option">
                {optionLabel(user)}
                <span style={{ marginLeft: 8, opacity: 0.6 }}>{user.email}</span>
              </li>
            )}
            loadingText="กำลังค้นหาบัญชี…"
            noOptionsText={emptyHint}
            clearText="ล้าง"
            openText="เปิดรายการ"
            closeText="ปิด"
            renderInput={(params) => (
              <TextField {...withInputTestId(params, testId('user-id-input'))} inputRef={field.ref} placeholder="ค้นหาด้วยชื่อผู้ใช้ ชื่อ หรืออีเมล" error={Boolean(errorMessage)} />
            )}
          />
        )}
      />
      <FormHelperText sx={helperSx} data-testid={testId('user-id-helper')}>{errorMessage ?? helperText}</FormHelperText>
    </FormControl>
  );
}
