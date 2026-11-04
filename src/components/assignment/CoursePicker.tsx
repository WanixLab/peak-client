'use client';

import { Autocomplete, Button, Stack, TextField } from '@mui/material';
import type { CourseOption } from '@/services/courseService';

export default function CoursePicker({ courses, value, loading, error, onChange, onRetry, disabled = false, lockedHint }: {
  courses: CourseOption[];
  value: CourseOption | null;
  loading: boolean;
  error: boolean;
  onChange: (value: CourseOption | null) => void;
  onRetry: () => void;
  disabled?: boolean;
  /** Shown instead of the usual helper text while locked. */
  lockedHint?: string;
}) {
  return (
    <Stack spacing={1}>
      <Autocomplete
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
          <TextField {...params} required label="รายวิชา" error={error}
            placeholder="ค้นหาด้วยรหัสวิชาหรือชื่อรายวิชา"
            helperText={disabled && lockedHint ? lockedHint : error ? 'โหลดรายวิชาไม่สำเร็จ กรุณาลองใหม่' : loading ? 'กำลังโหลดรายวิชา…' : courses.length === 0 ? 'ยังไม่มีรายวิชาที่เปิดใช้งาน' : 'เลือกรายวิชาที่มีอยู่แล้วสำหรับการมอบหมายนี้'} />
        )}
      />
      {error && <Button onClick={onRetry} sx={{ alignSelf: 'flex-start' }}>ลองใหม่</Button>}
    </Stack>
  );
}
