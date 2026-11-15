'use client';

import * as React from 'react';
import {
  Box,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
} from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import SectionAccordion from '@/components/group-permission/SectionAccordion';
import { softCard } from '@/theme/surfaces';
import type { RefDto, StatusDto } from '@/models';

const ALLOWED_USER_TYPE_CODES = new Set([
  'STUDENT',
  'TEACHER',
  'STAFF',
  'ADMIN',
  'ADVISOR',
]);
const ALLOWED_STATUS_CODES = new Set(['ACTIVE', 'INACTIVE']);

/**
 * ชนิดผู้ใช้ที่เลือกได้ในฟอร์ม
 * @param canAssign จาก usePagePermission().canAssignUserType — ตั้งได้เฉพาะชนิดที่ต่ำกว่าตัวเอง
 * @param keepId ชนิดเดิมของบัญชีที่แก้อยู่ ให้คงไว้ในรายการเสมอ
 */
export function allowedUserTypes(
  userTypes: RefDto[],
  canAssign: (code: string | null | undefined) => boolean = () => true,
  keepId?: string,
): RefDto[] {
  return userTypes.filter(
    (type) =>
      type.id === keepId ||
      (ALLOWED_USER_TYPE_CODES.has(type.code?.toUpperCase() ?? '') && canAssign(type.code)),
  );
}

export function allowedUserStatuses(statuses: StatusDto[]): StatusDto[] {
  return statuses.filter((status) =>
    ALLOWED_STATUS_CODES.has(status.code.toUpperCase()),
  );
}

export interface UserFormValue {
  name: string;
  email: string;
  username: string;
  password: string;
  profile_url: string;
  user_type_id: string;
  status_code: string;
  must_change_password: boolean;
}

export function emptyUserForm(): UserFormValue {
  return {
    name: '',
    email: '',
    username: '',
    password: '',
    profile_url: '',
    user_type_id: '',
    status_code: '',
    must_change_password: true,
  };
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function isUserFormValid(value: UserFormValue, requirePassword: boolean): boolean {
  return Boolean(
    value.name.trim() &&
      value.username.trim() &&
      isEmail(value.email) &&
      value.user_type_id &&
      value.status_code &&
      (!requirePassword || value.password.length >= 8),
  );
}

const labelSx = {
  mb: 0.75,
  color: 'text.primary',
  '&.Mui-focused': { color: 'text.primary' },
  '& .MuiFormLabel-asterisk': { color: 'error.main' },
} as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;

export default function UserForm({
  value,
  statuses,
  userTypes,
  requirePassword,
  disabled = false,
  onChange,
  testId = 'user-form',
}: {
  value: UserFormValue;
  statuses: StatusDto[];
  userTypes: RefDto[];
  requirePassword: boolean;
  disabled?: boolean;
  onChange: (value: UserFormValue) => void;
  /** `data-testid` prefix for Playwright: fields get `<testId>-<field>-input` / `-select` / `-checkbox`. */
  testId?: string;
}) {
  const [touched, setTouched] = React.useState(false);
  const update = <K extends keyof UserFormValue>(key: K, nextValue: UserFormValue[K]) =>
    onChange({ ...value, [key]: nextValue });

  return (
    <SectionAccordion
      icon={PersonOutlineIcon}
      title="ข้อมูลผู้ใช้งาน"
      expanded
      onToggle={() => undefined}
    >
      <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
        <Stack spacing={1.5}>
          <FormControl fullWidth required error={touched && !value.name.trim()}>
            <FormLabel sx={labelSx}>ชื่อ-นามสกุล</FormLabel>
            <OutlinedInput
              autoFocus
              disabled={disabled}
              value={value.name}
              placeholder="เช่น อ.ดร.อนงค์ วัฒนา"
              inputProps={{ 'data-testid': `${testId}-name-input` }}
              onChange={(event) => update('name', event.target.value)}
              onBlur={() => setTouched(true)}
            />
            <FormHelperText sx={helperSx} data-testid={`${testId}-name-helper`}>
              {touched && !value.name.trim()
                ? 'กรุณาระบุชื่อ-นามสกุล'
                : 'ชื่อที่จะแสดงในระบบ'}
            </FormHelperText>
          </FormControl>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <FormControl fullWidth required error={touched && !isEmail(value.email)}>
              <FormLabel sx={labelSx}>อีเมล</FormLabel>
              <OutlinedInput
                disabled={disabled}
                value={value.email}
                placeholder="name@example.com"
                inputProps={{ 'data-testid': `${testId}-email-input` }}
                onChange={(event) => update('email', event.target.value)}
                onBlur={() => setTouched(true)}
              />
              <FormHelperText sx={helperSx} data-testid={`${testId}-email-helper`}>
                {touched && !isEmail(value.email)
                  ? 'กรุณาระบุอีเมลที่ถูกต้อง'
                  : 'ใช้สำหรับติดต่อและเข้าสู่ระบบ'}
              </FormHelperText>
            </FormControl>
            <FormControl fullWidth required error={touched && !value.username.trim()}>
              <FormLabel sx={labelSx}>ชื่อผู้ใช้</FormLabel>
              <OutlinedInput
                disabled={disabled}
                value={value.username}
                placeholder="เช่น anong.w"
                inputProps={{ 'data-testid': `${testId}-username-input` }}
                onChange={(event) => update('username', event.target.value)}
                onBlur={() => setTouched(true)}
              />
              <FormHelperText sx={helperSx} data-testid={`${testId}-username-helper`}>
                {touched && !value.username.trim()
                  ? 'กรุณาระบุชื่อผู้ใช้'
                  : 'ชื่อสำหรับเข้าสู่ระบบ'}
              </FormHelperText>
            </FormControl>
          </Stack>

          {requirePassword && (
            <FormControl
              fullWidth
              required
              error={touched && value.password.length < 8}
            >
              <FormLabel sx={labelSx}>รหัสผ่านเริ่มต้น</FormLabel>
              <OutlinedInput
                type="password"
                autoComplete="new-password"
                disabled={disabled}
                value={value.password}
                placeholder="อย่างน้อย 8 ตัวอักษร"
                inputProps={{ 'data-testid': `${testId}-password-input` }}
                onChange={(event) => update('password', event.target.value)}
                onBlur={() => setTouched(true)}
              />
              <FormHelperText sx={helperSx} data-testid={`${testId}-password-helper`}>
                {touched && value.password.length < 8
                  ? 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร'
                  : 'ผู้ใช้งานจะถูกขอให้เปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบ'}
              </FormHelperText>
            </FormControl>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <FormControl fullWidth required error={touched && !value.user_type_id}>
              <FormLabel sx={labelSx}>ประเภทผู้ใช้งาน</FormLabel>
              <Select
                disabled={disabled}
                value={value.user_type_id}
                SelectDisplayProps={{ 'data-testid': `${testId}-user-type-select` } as React.HTMLAttributes<HTMLDivElement>}
                onChange={(event) => update('user_type_id', event.target.value)}
              >
                {userTypes.map((type) => (
                  <MenuItem key={type.id} value={type.id}>
                    {type.name}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText sx={helperSx}>กำหนดประเภทการใช้งานในระบบ</FormHelperText>
            </FormControl>
            <FormControl fullWidth required error={touched && !value.status_code}>
              <FormLabel sx={labelSx}>สถานะ</FormLabel>
              <Select
                disabled={disabled}
                value={value.status_code}
                SelectDisplayProps={{ 'data-testid': `${testId}-status-select` } as React.HTMLAttributes<HTMLDivElement>}
                onChange={(event) => update('status_code', event.target.value)}
              >
                {statuses.map((status) => (
                  <MenuItem key={status.code} value={status.code}>
                    {status.name}
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText sx={helperSx}>สถานะบัญชีผู้ใช้งาน</FormHelperText>
            </FormControl>
          </Stack>

          <FormControl fullWidth>
            <FormLabel sx={labelSx}>URL รูปโปรไฟล์</FormLabel>
            <OutlinedInput
              disabled={disabled}
              value={value.profile_url}
              placeholder="https://example.com/avatar.jpg"
              inputProps={{ 'data-testid': `${testId}-profile-url-input` }}
              onChange={(event) => update('profile_url', event.target.value)}
            />
            <FormHelperText sx={helperSx}>ไม่บังคับ</FormHelperText>
          </FormControl>

          <FormControlLabel
            control={
              <Checkbox
                disabled={disabled}
                checked={value.must_change_password}
                slotProps={{ input: { 'data-testid': `${testId}-must-change-password-checkbox` } as React.InputHTMLAttributes<HTMLInputElement> }}
                onChange={(event) => update('must_change_password', event.target.checked)}
              />
            }
            label="บังคับเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบ"
          />
        </Stack>
      </Box>
    </SectionAccordion>
  );
}
