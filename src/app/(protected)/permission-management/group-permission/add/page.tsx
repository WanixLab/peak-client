'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import {
  emptyGroupFormValues,
  groupFormHandlers,
  groupFormSchema,
  toGroupPermissionInput,
  type GroupFormValues,
} from '@/components/group-permission/groupPermissionForm';
import GroupInfoSection from '@/components/group-permission/sections/GroupInfoSection';
import MenuAccessSection from '@/components/group-permission/sections/MenuAccessSection';
import MembersSection from '@/components/group-permission/sections/MembersSection';
import ScopeSection from '@/components/group-permission/sections/ScopeSection';
import { useGroupPermissionLookups } from '@/hooks/useGroupPermissionLookups';
import { ACTIVE_STATUS_CODE, DRAFT_STATUS_CODE } from '@/models';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  createGroupPermission,
  selectGroupPermissionSaving,
} from '@/redux/slices/groupPermissionSlice';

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
  const dispatch = useAppDispatch();
  const saving = useAppSelector(selectGroupPermissionSaving);
  const lookups = useGroupPermissionLookups();

  const methods = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: emptyGroupFormValues(),
    mode: 'onTouched',
  });
  const { register, control, formState, getValues } = methods;
  // Read `isDirty` during render so RHF subscribes and keeps it current.
  const { isDirty } = formState;
  const form = useWatch({ control }) as GroupFormValues;
  const { setField, toggleInArray, setPermission, submit } = groupFormHandlers(methods);

  const [open, setOpen] = React.useState(SECTION_OPEN);
  const toggle = (id: SectionId) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const back = () => router.push('/permission-management/group-permission');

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

  /**
   * Send the form to `POST /group-permission`. `statusId` decides how the group
   * lands: ACTIVE = saved and ready to use, DRAFT = saved but not in use yet.
   */
  const save = async (values: GroupFormValues, statusId: string | undefined, statusCode: string) => {
    if (!statusId) {
      await alert.error(
        'บันทึกไม่ได้',
        `ไม่พบสถานะ ${statusCode} ในระบบ (statuses) — โปรดตรวจสอบข้อมูลตั้งต้นของฐานข้อมูล`,
      );
      return;
    }
    try {
      await dispatch(
        createGroupPermission(
          toGroupPermissionInput(values, {
            menuCatalog: lookups.menuCatalog,
            faculties: lookups.faculties,
            statusId,
          }),
        ),
      ).unwrap();
      await alert.success(
        'บันทึกสำเร็จ',
        statusCode === ACTIVE_STATUS_CODE
          ? `เพิ่มกลุ่มสิทธิ์ “${values.name.trim()}” และเปิดใช้งานแล้ว`
          : `เก็บ “${values.name.trim()}” เป็นฉบับร่างแล้ว — ยังไม่เปิดใช้งาน`,
      );
      back();
    } catch (err) {
      await alert.error('บันทึกไม่สำเร็จ', String(err));
    }
  };

  /** Green button — the group goes live for its members right away. */
  const handleSubmit = async (values: GroupFormValues) => {
    if (!(await alert.confirm(
      'ยืนยันการบันทึก?',
      `บันทึกกลุ่มสิทธิ์ “${values.name.trim()}” และเปิดใช้งานทันทีใช่หรือไม่`,
      { confirmText: 'บันทึกและใช้งาน', cancelText: 'ยกเลิก', icon: 'success' },
    ))) {
      return;
    }
    await save(values, lookups.activeStatusId, ACTIVE_STATUS_CODE);
  };

  // Save as draft: persist whatever's filled in without enforcing validation,
  // as a DRAFT group — stored, but not granting anyone anything yet.
  // An unnamed draft gets a placeholder so it's still identifiable in the list.
  const handleSaveDraft = async () => {
    const data = getValues();
    const name = data.name.trim() || 'ฉบับร่างไม่มีชื่อ';
    if (!(await alert.confirm(
      'ยืนยันการบันทึกฉบับร่าง?',
      `เก็บ “${name}” เป็นฉบับร่างใช่หรือไม่ — ยังไม่มีผลกับสมาชิกจนกว่าจะเปิดใช้งาน`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    ))) {
      return;
    }
    await save({ ...data, name }, lookups.draftStatusId, DRAFT_STATUS_CODE);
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

      {!lookups.ready ? (
        <PageLoadingOverlay
          title="กำลังเตรียมแบบฟอร์มกลุ่มสิทธิ์"
          description="ระบบกำลังโหลดเมนู สมาชิก และขอบเขตข้อมูลที่เลือกได้"
        />
      ) : (
        <Stack spacing={2.5}>
          <GroupInfoSection
            register={register}
            errors={formState.errors}
            open={open.info}
            onToggle={() => toggle('info')}
          />
          <MenuAccessSection
            catalog={lookups.menuCatalog}
            permissions={form.permissions}
            onChange={setPermission}
            open={open.menu}
            onToggle={() => toggle('menu')}
          />
          <MembersSection
            users={lookups.users}
            userIds={form.userIds}
            types={form.types}
            onToggleUser={(id) => toggleInArray('userIds', id)}
            onToggleType={(id) => toggleInArray('types', id)}
            open={open.members}
            onToggle={() => toggle('members')}
          />
          <ScopeSection
            faculties={lookups.faculties}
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
            <Button variant="solid" color={ACCENT.red} onClick={leave} disabled={saving}>
              ยกเลิก
            </Button>
            <Button variant="solid" color={ACCENT.slate} onClick={handleSaveDraft} disabled={saving}>
              บันทึกฉบับร่าง
            </Button>
            <Button variant="solid" color={ACCENT.green} onClick={submit(handleSubmit)} disabled={saving}>
              บันทึกและใช้งาน
            </Button>
          </Stack>
        </Stack>
      )}
    </Stack>
  );
}
