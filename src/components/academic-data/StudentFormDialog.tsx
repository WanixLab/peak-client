'use client';

import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';


import * as React from 'react';
import InlineAlert from '@/components/common/InlineAlert';
import { alert } from '@/components/alert/AlertProvider';
import { Box, Stack, Tab, Tabs } from '@mui/material';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import PeopleIcon from '@mui/icons-material/People';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import type { StudentUserRefDto } from '@/models';
import {
  STUDENT_PASSWORD_MIN_LENGTH,
  studentFormSchema,
  type StudentAccountMode,
  type StudentFormValues,
  type StudentInput,
} from '@/components/validate/studentForm';
import { FormDialogShell, RHFSelect, RHFText } from './formKit';
import StudentUserPicker from './StudentUserPicker';
import { uiPx } from '@/lib/fontScale';

export type { StudentInput };

/**
 * กล่องเพิ่ม/แก้ไขนักศึกษา — remount ใหม่ทุกครั้งที่เปิด (ผ่าน `key`) เพื่อ seed จาก `initial`
 * ตอนเพิ่มมี 2 แท็บ: เลือกบัญชีนักศึกษาที่มีอยู่ หรือสร้างบัญชีใหม่พร้อมข้อมูลนักศึกษาในฟอร์มเดียว;
 * ตอนแก้ไขคงบัญชีเดิม ไม่แสดงส่วนบัญชี
 */
export default function StudentFormDialog({
  open,
  initial,
  departments,
  enrollYears,
  yearNotice,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: StudentInput;
  /** สาขาที่เลือกได้ (จาก GET /departments) */
  departments: { value: string; label: string }[];
  /** ปีที่เข้าศึกษาให้เลือก (ค.ศ.) */
  enrollYears: string[];
  /** ข้อความใต้ช่องปี เช่น แจ้งว่าแปลงปี พ.ศ. ของข้อมูลเดิมเป็น ค.ศ. ให้แล้ว */
  yearNotice?: string;
  onClose: () => void | Promise<void>;
  onSubmit: (input: StudentInput) => void | Promise<void>;
}) {
  const defaults: StudentFormValues = initial ?? {
    accountMode: 'existing',
    userId: '',
    username: '',
    email: '',
    password: '',
    code: '',
    name: '',
    departmentId: '',
    enrollYear: enrollYears[0] ?? String(new Date().getFullYear()),
  };
  const { control, handleSubmit, formState, getValues, setValue, clearErrors } = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema),
    defaultValues: defaults,
    mode: 'onTouched',
  });
  const { errors, isDirty, isSubmitting } = formState;
  const accountMode = useWatch({ control, name: 'accountMode' });
  const code = useWatch({ control, name: 'code' });

  // ชื่อผู้ใช้ของบัญชีใหม่ตั้งเป็นรหัสนักศึกษาให้อัตโนมัติ จนกว่าจะแก้ชื่อผู้ใช้เป็นอย่างอื่นเอง
  const previousCode = React.useRef(code);
  React.useEffect(() => {
    const username = getValues('username');
    if (!username || username === previousCode.current.trim()) setValue('username', code.trim());
    previousCode.current = code;
  }, [code, getValues, setValue]);

  const changeAccountMode = (mode: StudentAccountMode) => {
    setValue('accountMode', mode, { shouldDirty: true });
    clearErrors(['userId', 'username', 'email', 'password']);
  };

  // เลือกบัญชีแล้ว → เติมชื่อ-นามสกุลและรหัสนักศึกษา (ชื่อผู้ใช้ของบัญชีนักศึกษา) ให้อัตโนมัติ (แก้ต่อได้)
  const fillFromUser = (user: StudentUserRefDto | null) => {
    if (!user) return;
    setValue('name', user.name, { shouldDirty: true, shouldValidate: true });
    setValue('code', user.username, { shouldDirty: true, shouldValidate: true });
  };

  const submit = handleSubmit(async (data) => {
    if (await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกข้อมูลใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' })) await onSubmit({ ...data, code: data.code.trim(), name: data.name.trim() });
  });

  // ข้อมูลนักศึกษา — ลำดับ: รหัส/ปีที่เข้า → ชื่อ-นามสกุล → สาขา
  const studentFields = (
    <>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <RHFText
          control={control}
          name="code"
          label="รหัสนักศึกษา"
          required
          placeholder="เช่น 67010001"
          autoFocus={Boolean(initial)}
          errorMessage={errors.code?.message}
          helperText="รหัสประจำตัวนักศึกษา"
        />
        <RHFSelect
          control={control}
          name="enrollYear"
          label="ปีที่เข้าศึกษา"
          options={enrollYears.map((year) => ({ value: year, label: year }))}
          errorMessage={errors.enrollYear?.message}
          helperText={yearNotice ?? "ปีการศึกษา ค.ศ."}
          sx={{ maxWidth: { sm: 160 } }}
        />
      </Stack>
      <RHFText
        control={control}
        name="name"
        label="ชื่อ-นามสกุล"
        required
        placeholder="เช่น สมชาย ใจดี"
        errorMessage={errors.name?.message}
        helperText="ชื่อสำหรับแสดงในระบบ"
      />
      <RHFSelect
        control={control}
        name="departmentId"
        label="สาขา"
        required
        options={departments}
        errorMessage={errors.departmentId?.message}
        helperText="เลือกสาขาที่นักศึกษาสังกัด"
      />
    </>
  );

  return (
    <FormDialogShell
      sectionTitle="ข้อมูลนักศึกษา"
      sectionDescription="บัญชีผู้ใช้ รหัสนักศึกษา สาขา และปีที่เข้าศึกษา"
      open={open}
      isDirty={isDirty}
      onClose={onClose}
      icon={PeopleIcon}
      testId="student-form"
      title={initial ? 'แก้ไขนักศึกษา' : 'เพิ่มนักศึกษา'}
      subtitle={
        initial
          ? 'ปรับปรุงข้อมูลประจำตัวและสาขาของนักศึกษา'
          : 'กรอกข้อมูลเพื่อเพิ่มนักศึกษาเข้าสู่ระบบ'
      }
      actions={(close) => (
        <>
          <Button variant="solid" color={ACCENT.red} disabled={isSubmitting} onClick={close} startIcon={CloseRoundedIcon} data-testid="student-form-cancel-button">
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.green} loading={isSubmitting} onClick={submit} startIcon={SaveOutlinedIcon} data-testid="student-form-save-button">
            บันทึก
          </Button>
        </>
      )}
    >
      {/* ผูกบัญชีได้ตอนเพิ่มเท่านั้น — ตอนแก้ไขคงบัญชีเดิมไว้ แสดงเฉพาะข้อมูลนักศึกษา */}
      {initial ? (
        <Stack spacing={2} sx={{ mt: 1 }}>{studentFields}</Stack>
      ) : (
        <Box sx={{ mt: 1 }}>
          <Tabs
            value={accountMode}
            onChange={(_, mode: StudentAccountMode) => changeAccountMode(mode)}
            aria-label="วิธีผูกบัญชีผู้ใช้"
            sx={{
              mb: 2,
              minHeight: uiPx(36),
              borderBottom: 1,
              borderColor: 'divider',
              '& .MuiTab-root': { minHeight: uiPx(36), minWidth: 0, px: 1.5, py: 0.75, fontSize: 14 },
            }}
          >
            <Tab value="existing" label="เลือกบัญชีที่มีอยู่" data-testid="student-form-account-existing-tab" />
            <Tab value="new" label="สร้างบัญชีใหม่" data-testid="student-form-account-new-tab" />
          </Tabs>
          {accountMode === 'existing' ? (
            <Stack spacing={2}>
              <InlineAlert severity="warning">
                ใช้แท็บนี้เมื่อนักศึกษามี<b>บัญชีผู้ใช้ประเภทนักศึกษาอยู่แล้ว</b> — ค้นหาแล้วเลือกบัญชีที่จะผูก
                (1 บัญชีผูกได้ 1 นักศึกษา) ถ้ายังไม่มีบัญชี ให้ใช้แท็บ “สร้างบัญชีใหม่”
              </InlineAlert>
              <StudentUserPicker control={control} errorMessage={errors.userId?.message} onUserChange={fillFromUser} />
              {studentFields}
            </Stack>
          ) : (
            <Stack spacing={2}>
              <InlineAlert severity="warning">
                ใช้แท็บนี้เมื่อนักศึกษา<b>ยังไม่มีบัญชีผู้ใช้</b> — ระบบจะสร้างบัญชีประเภทนักศึกษา (สถานะใช้งาน)
                พร้อมข้อมูลนักศึกษาในครั้งเดียว โดยใช้ชื่อ-นามสกุลเดียวกัน
              </InlineAlert>
              {/* ลำดับการกรอก: ข้อมูลนักศึกษา → ข้อมูลเข้าสู่ระบบ (ชื่อผู้ใช้ตั้งเป็นรหัสนักศึกษาให้ก่อน) */}
              {studentFields}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <RHFText
                  control={control}
                  name="username"
                  label="ชื่อผู้ใช้"
                  required
                  placeholder="เช่น 67010001"
                  errorMessage={errors.username?.message}
                  helperText="ชื่อสำหรับเข้าสู่ระบบ"
                />
                <RHFText
                  control={control}
                  name="email"
                  label="อีเมล"
                  required
                  type="email"
                  placeholder="name@example.com"
                  errorMessage={errors.email?.message}
                  helperText="ใช้สำหรับติดต่อและเข้าสู่ระบบ"
                />
              </Stack>
              <RHFText
                control={control}
                name="password"
                label="รหัสผ่านเริ่มต้น"
                required
                type="password"
                placeholder={`อย่างน้อย ${STUDENT_PASSWORD_MIN_LENGTH} ตัวอักษร`}
                errorMessage={errors.password?.message}
                helperText="ผู้ใช้งานจะถูกขอให้เปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบ"
              />
            </Stack>
          )}
        </Box>
      )}
    </FormDialogShell>
  );
}
