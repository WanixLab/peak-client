'use client';

import * as React from 'react';
import { Box, Checkbox, FormControl, FormHelperText, FormLabel, MenuItem, OutlinedInput, Select, Stack } from '@mui/material';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import SectionAccordion from '@/components/group-permission/SectionAccordion';
import { softCard } from '@/theme/surfaces';
import { DEPARTMENTS, GROUPS, ROLE_META, STATUS_META, type MemberInput, type MemberRole, type MemberStatus } from '@/data/members';

const labelSx = { mb: 0.75, color: 'text.primary', '&.Mui-focused': { color: 'text.primary' }, '& .MuiFormLabel-asterisk': { color: 'error.main' } } as const;
const helperSx = { mx: 0, mt: 0.75, minHeight: 20 } as const;
const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export default function MemberForm({ initial, onChange }: { initial: MemberInput; onChange: (value: MemberInput, valid: boolean) => void }) {
  const [form, setForm] = React.useState(initial);
  const [touched, setTouched] = React.useState(false);
  const valid = Boolean(form.name.trim() && form.username.trim() && isEmail(form.email));
  const update = <K extends keyof MemberInput>(key: K, value: MemberInput[K]) => {
    const next = { ...form, [key]: value };
    setForm(next);
    onChange(next, Boolean(next.name.trim() && next.username.trim() && isEmail(next.email)));
  };

  React.useEffect(() => onChange(form, valid), []); // Seed the parent with the initial value.

  return (
    <SectionAccordion icon={PersonOutlineIcon} title="ข้อมูลสมาชิก" expanded onToggle={() => undefined}>
      <Box sx={(theme) => ({ ...softCard(theme), p: { xs: 1.5, sm: 2 } })}>
        <Stack spacing={1.5}>
          <FormControl fullWidth required error={touched && !form.name.trim()}>
            <FormLabel sx={labelSx}>ชื่อ-นามสกุล</FormLabel>
            <OutlinedInput autoFocus value={form.name} placeholder="เช่น อ.ดร.อนงค์ วัฒนา" onChange={(e) => update('name', e.target.value)} onBlur={() => setTouched(true)} />
            <FormHelperText sx={helperSx}>{touched && !form.name.trim() ? 'กรุณาระบุชื่อ-นามสกุล' : 'ชื่อที่จะแสดงในระบบ'}</FormHelperText>
          </FormControl>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <FormControl fullWidth required error={touched && !isEmail(form.email)}>
              <FormLabel sx={labelSx}>อีเมล</FormLabel>
              <OutlinedInput value={form.email} placeholder="name@example.com" onChange={(e) => update('email', e.target.value)} onBlur={() => setTouched(true)} />
              <FormHelperText sx={helperSx}>{touched && !isEmail(form.email) ? 'กรุณาระบุอีเมลที่ถูกต้อง' : 'ใช้สำหรับติดต่อและรีเซ็ตรหัสผ่าน'}</FormHelperText>
            </FormControl>
            <FormControl fullWidth required error={touched && !form.username.trim()}>
              <FormLabel sx={labelSx}>ชื่อผู้ใช้</FormLabel>
              <OutlinedInput value={form.username} placeholder="เช่น anong.w" onChange={(e) => update('username', e.target.value)} onBlur={() => setTouched(true)} />
              <FormHelperText sx={helperSx}>{touched && !form.username.trim() ? 'กรุณาระบุชื่อผู้ใช้' : 'ชื่อสำหรับเข้าสู่ระบบ'}</FormHelperText>
            </FormControl>
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <FormControl fullWidth><FormLabel sx={labelSx}>บทบาท</FormLabel><Select value={form.role} onChange={(e) => update('role', e.target.value as MemberRole)}>{(Object.keys(ROLE_META) as MemberRole[]).map((role) => <MenuItem key={role} value={role}>{ROLE_META[role].label}</MenuItem>)}</Select><FormHelperText sx={helperSx}>กำหนดประเภทการใช้งานของสมาชิก</FormHelperText></FormControl>
            <FormControl fullWidth><FormLabel sx={labelSx}>สถานะ</FormLabel><Select value={form.status} onChange={(e) => update('status', e.target.value as MemberStatus)}>{(Object.keys(STATUS_META) as MemberStatus[]).map((status) => <MenuItem key={status} value={status}>{STATUS_META[status].label}</MenuItem>)}</Select><FormHelperText sx={helperSx}>ควบคุมการเข้าสู่ระบบของสมาชิก</FormHelperText></FormControl>
          </Stack>
          <FormControl fullWidth><FormLabel sx={labelSx}>หน่วยงาน / องค์กร</FormLabel><Select value={form.department} onChange={(e) => update('department', e.target.value)}>{DEPARTMENTS.map((department) => <MenuItem key={department} value={department}>{department}</MenuItem>)}</Select><FormHelperText sx={helperSx}>หน่วยงานหลักที่สมาชิกสังกัด</FormHelperText></FormControl>
          <FormControl fullWidth><FormLabel sx={labelSx}>กลุ่มสิทธิ์</FormLabel><Select multiple value={form.groups} onChange={(e) => update('groups', typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)} renderValue={(selected) => selected.join(', ')}>{GROUPS.map((group) => <MenuItem key={group} value={group}><Checkbox size="small" checked={form.groups.includes(group)} sx={{ mr: 1, p: 0.5 }} />{group}</MenuItem>)}</Select><FormHelperText sx={helperSx}>เลือกได้มากกว่าหนึ่งกลุ่มสิทธิ์</FormHelperText></FormControl>
        </Stack>
      </Box>
    </SectionAccordion>
  );
}
