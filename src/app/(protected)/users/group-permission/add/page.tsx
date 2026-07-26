'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import {
  groupFormHandlers,
  groupFormSchema,
  type GroupFormValues,
} from '@/components/group-permission/groupPermissionForm';
import GroupInfoSection from '@/components/group-permission/sections/GroupInfoSection';
import MenuAccessSection from '@/components/group-permission/sections/MenuAccessSection';
import MembersSection from '@/components/group-permission/sections/MembersSection';
import ScopeSection from '@/components/group-permission/sections/ScopeSection';
import { addGroupPermission, emptyGroupPermission, type GroupInput } from '@/data/groupPermissions';

// --- Page config -------------------------------------------------------------
// Which section accordions start open on this page. Flip a value to true/false
// to change the default without touching the section components.
const SECTION_OPEN = {
  info: true,
  menu: false,
  members: false,
  scope: false,
};

type SectionId = keyof typeof SECTION_OPEN;

export default function AddGroupPermissionPage() {
  const router = useRouter();

  const methods = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: emptyGroupPermission(),
    mode: 'onTouched',
  });
  const { register, control, formState, getValues } = methods;
  // Read `isDirty` during render so RHF subscribes and keeps it current.
  const { isDirty } = formState;
  const form = useWatch({ control }) as GroupFormValues;
  const { setField, toggleInArray, setPermission, submit } = groupFormHandlers(methods);

  const [open, setOpen] = React.useState(SECTION_OPEN);
  const toggle = (id: SectionId) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const back = () => router.push('/users/group-permission');

  /** Leave the page — always confirm; a stronger warning when there are edits. */
  const leave = async () => {
    // Positive action ("อยู่ต่อ") is the confirm button (right); leaving happens
    // via the cancel button ("ออก"). Non-dismissible so Escape can't leave.
    const stay = await alert.confirm(
      'ออกจากหน้านี้?',
      isDirty ? 'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป' : 'ต้องการออกจากหน้านี้ใช่หรือไม่',
      { confirmText: 'อยู่ต่อ', cancelText: 'ออก', dismissible: false },
    );
    if (!stay) back();
  };

  const handleSubmit = async (input: GroupInput) => {
    if (!(await alert.confirm('ยืนยันการบันทึก?', `บันทึกกลุ่มสิทธิ์ “${input.name}” ใช่หรือไม่`, {
      confirmText: 'บันทึก',
      cancelText: 'ยกเลิก',
      icon: 'success',
    }))) {
      return;
    }
    addGroupPermission(input);
    await alert.success('บันทึกสำเร็จ', `เพิ่มกลุ่มสิทธิ์ “${input.name}” แล้ว`);
    back();
  };

  // Save as draft: persist whatever's filled in without enforcing validation.
  // An unnamed draft gets a placeholder so it's still identifiable in the list.
  const handleSaveDraft = async () => {
    const data = getValues();
    const name = data.name.trim() || 'ฉบับร่างไม่มีชื่อ';
    if (!(await alert.confirm('ยืนยันการบันทึกฉบับร่าง?', `เก็บ “${name}” เป็นฉบับร่างใช่หรือไม่`, {
      confirmText: 'บันทึก',
      cancelText: 'ยกเลิก',
      icon: 'success',
    }))) {
      return;
    }
    addGroupPermission({ ...data, name, description: data.description.trim() });
    await alert.success('บันทึกฉบับร่างแล้ว', `เก็บ “${name}” เป็นฉบับร่างเรียบร้อย`);
    back();
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title="เพิ่มกลุ่มสิทธิ์"
        description="กำหนดชื่อกลุ่ม เมนูที่เข้าถึงได้ สมาชิก และขอบเขตคณะ/สาขา"
        actions={
          <Button variant="ghost" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={leave}>
            กลับ
          </Button>
        }
      />

      <Stack spacing={2.5}>
        <GroupInfoSection
          register={register}
          errors={formState.errors}
          open={open.info}
          onToggle={() => toggle('info')}
        />
        <MenuAccessSection
          permissions={form.permissions}
          onChange={setPermission}
          open={open.menu}
          onToggle={() => toggle('menu')}
        />
        <MembersSection
          userIds={form.userIds}
          types={form.types}
          onToggleUser={(id) => toggleInArray('userIds', id)}
          onToggleType={(id) => toggleInArray('types', id)}
          open={open.members}
          onToggle={() => toggle('members')}
        />
        <ScopeSection
          allScope={form.allScope}
          facultyIds={form.facultyIds}
          departmentIds={form.departmentIds}
          onToggleAll={(v) => setField('allScope', v)}
          onToggleFaculty={(id) => toggleInArray('facultyIds', id)}
          onToggleDepartment={(id) => toggleInArray('departmentIds', id)}
          open={open.scope}
          onToggle={() => toggle('scope')}
        />

        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button variant="solid" color={ACCENT.red} onClick={leave}>
            ยกเลิก
          </Button>
          <Button variant="solid" color={ACCENT.slate} onClick={handleSaveDraft}>
            บันทึกฉบับร่าง
          </Button>
          <Button variant="solid" color={ACCENT.green} onClick={submit(handleSubmit)}>
            บันทึก
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
