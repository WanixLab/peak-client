'use client';

import Box from '@mui/material/Box';
import { Autocomplete, FormControl, FormHelperText, FormLabel, Stack, TextField } from '@mui/material';
import { fieldHelperSx, fieldLabelSx } from './formKit';
import type { CourseOption } from '@/services/courseService';
import RetryButton from '@/components/common/RetryButton';

export default function CoursePicker({ courses, value, loading, error, onChange, onRetry, disabled = false, lockedHint, testId }: {
  courses: CourseOption[];
  value: CourseOption | null;
  loading: boolean;
  error: boolean;
  onChange: (value: CourseOption | null) => void;
  onRetry: () => void;
  /** `data-testid` for Playwright: the input gets `<testId>-input`. */
  testId?: string;
  disabled?: boolean;
  /** Shown instead of the usual helper text while locked. */
  lockedHint?: string;
}) {
  return (
    <Stack spacing={1}>
      <FormControl fullWidth required error={error} disabled={disabled || loading || error}>
      <FormLabel sx={fieldLabelSx} htmlFor={testId ? `${testId}-autocomplete` : 'course-picker'}>รายวิชา</FormLabel>
      <Autocomplete
        id={testId ? `${testId}-autocomplete` : 'course-picker'}
        options={courses}
        value={value}
        loading={loading}
        disabled={disabled || loading || error}
        onChange={(_, course) => onChange(course)}
        getOptionLabel={(course) => course.course_code + ' — ' + course.name}
        isOptionEqualToValue={(option, selected) => option.id === selected.id}
        loadingText="กำลังโหลดรายวิชา…"
        noOptionsText="ไม่พบรายวิชา"
        clearText="ล้างรายวิชา"
        openText="เลือกรายวิชา"
        closeText="ปิด"
        renderInput={(params) => (
          <TextField {...params} error={error}
            slotProps={{ ...params.slotProps, htmlInput: { ...params.slotProps.htmlInput, ...(testId ? { 'data-testid': `${testId}-input` } : {}) } }}
            placeholder="ค้นหาด้วยรหัสวิชาหรือชื่อรายวิชา" />
        )}
      />
      <FormHelperText sx={fieldHelperSx}>{disabled && lockedHint ? lockedHint : error ? 'โหลดรายวิชาไม่สำเร็จ กรุณาลองใหม่' : loading ? 'กำลังโหลดรายวิชา…' : courses.length === 0 ? 'ยังไม่มีรายวิชาที่เปิดใช้งาน' : 'เลือกรายวิชาที่มีอยู่แล้วสำหรับการมอบหมายนี้'}</FormHelperText>
      </FormControl>
      {error && <Box sx={{ alignSelf: 'flex-start' }}><RetryButton onClick={onRetry} /></Box>}
    </Stack>
  );
}
