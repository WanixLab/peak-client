'use client';

import * as React from 'react';
import { Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import MemberForm from '@/components/members/MemberForm';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { addMember, emptyMember, type MemberInput } from '@/data/members';
import { useRouter } from 'next/navigation';

export default function AddMemberPage() {
  const router = useRouter();
  const [member, setMember] = React.useState<MemberInput>(emptyMember());
  const [valid, setValid] = React.useState(false);
  const back = () => router.push('/users/members');
  const leave = async () => { if (!(await alert.confirm('ออกจากหน้านี้?', 'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป', { confirmText: 'อยู่ต่อ', cancelText: 'ออก', dismissible: false }))) back(); };
  const save = async () => {
    if (!valid) { await alert.error('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุชื่อ อีเมล และชื่อผู้ใช้ให้ถูกต้อง'); return; }
    if (!(await alert.confirm('ยืนยันการบันทึก?', `เพิ่มสมาชิก “${member.name}” ใช่หรือไม่`, { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    addMember(member); await alert.success('บันทึกสำเร็จ', `เพิ่มสมาชิก “${member.name}” แล้ว`); back();
  };
  return <Stack spacing={3}><PageHeader title="เพิ่มสมาชิก" description="กำหนดข้อมูลบัญชี บทบาท และกลุ่มสิทธิ์" actions={<Button variant="ghost" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={leave}>กลับ</Button>} /><MemberForm initial={member} onChange={(value, isValid) => { setMember(value); setValid(isValid); }} /><Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}><Button variant="solid" color={ACCENT.red} onClick={leave}>ยกเลิก</Button><Button variant="solid" onClick={save}>บันทึก</Button></Stack></Stack>;
}
