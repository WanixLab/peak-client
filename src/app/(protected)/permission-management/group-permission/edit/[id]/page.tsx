'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  emptyGroupFormValues,
  groupFormHandlers,
  groupFormSchema,
  toFormValues,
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
  clearCurrentGroupPermission,
  fetchGroupPermission,
  selectCurrentGroupPermission,
  selectCurrentGroupPermissionStatus,
  selectGroupPermissionSaving,
  updateGroupPermission,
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

export default function EditGroupPermissionPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const group = useAppSelector(selectCurrentGroupPermission);
  const groupStatus = useAppSelector(selectCurrentGroupPermissionStatus);
  const saving = useAppSelector(selectGroupPermissionSaving);
  const lookups = useGroupPermissionLookups();

  React.useEffect(() => {
    void dispatch(fetchGroupPermission(params.id));
    return () => {
      dispatch(clearCurrentGroupPermission());
    };
  }, [dispatch, params.id]);

  const methods = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: emptyGroupFormValues(),
    mode: 'onTouched',
  });
  const { register, control, formState, getValues, reset } = methods;
  // Read `isDirty` during render so RHF subscribes and keeps it current.
  const { isDirty } = formState;
  const form = useWatch({ control }) as GroupFormValues;
  const { setField, toggleInArray, setPermission, submit } = groupFormHandlers(methods);

  // The group and the lookups load in parallel; the form can only be filled
  // once both are in, because scopes are read back against the faculty tree.
  const loaded = group?.id === params.id && lookups.ready;
  React.useEffect(() => {
    if (!loaded || !group) return;
    reset(toFormValues(group, { menuCatalog: lookups.menuCatalog, faculties: lookups.faculties }));
    // `reset` runs once per loaded group — re-running it on every lookups
    // identity change would wipe edits in progress.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, group?.id]);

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
   * `PUT /group-permission/:id` — members, menus and scopes are sent in full,
   * so whatever the form holds becomes the group's new set. `statusId` decides
   * how it lands: ACTIVE = ready to use, DRAFT = saved but not in use yet.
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
        updateGroupPermission({
          id: params.id,
          input: toGroupPermissionInput(values, {
            menuCatalog: lookups.menuCatalog,
            faculties: lookups.faculties,
            statusId,
          }),
        }),
      ).unwrap();
      await alert.success(
        'บันทึกการแก้ไขแล้ว',
        statusCode === ACTIVE_STATUS_CODE
          ? `ปรับปรุงกลุ่มสิทธิ์ “${values.name.trim()}” และเปิดใช้งานแล้ว`
          : `เก็บ “${values.name.trim()}” เป็นฉบับร่างแล้ว — ยังไม่เปิดใช้งาน`,
      );
      back();
    } catch (err) {
      await alert.error('บันทึกไม่สำเร็จ', String(err));
    }
  };

  /** Green button — saving always leaves the group live, promoting a draft. */
  const handleSubmit = async (values: GroupFormValues) => {
    if (!(await alert.confirm(
      'ยืนยันการบันทึก?',
      `บันทึกการแก้ไขกลุ่มสิทธิ์ “${values.name.trim()}” และเปิดใช้งานทันทีใช่หรือไม่`,
      { confirmText: 'บันทึกและใช้งาน', cancelText: 'ยกเลิก', icon: 'success' },
    ))) {
      return;
    }
    await save(values, lookups.activeStatusId, ACTIVE_STATUS_CODE);
  };

  // Save as draft: persist the current form without enforcing validation, so an
  // in-progress edit can be stored even if a required field is momentarily empty.
  // Storing it as DRAFT also pulls a live group back out of use.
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

  if (groupStatus === 'loading' || (!group && groupStatus !== 'failed')) {
    return (
      <PageLoadingOverlay
        title="กำลังโหลดข้อมูลกลุ่มสิทธิ์"
        description="ระบบกำลังเตรียมรายละเอียดสมาชิก เมนู และขอบเขตข้อมูล"
      />
    );
  }

  if (!group) {
    return (
      <Stack spacing={3}>
        <PageHeader title="แก้ไขกลุ่มสิทธิ์" />
        <Card sx={softCard}>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <InfoOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              ไม่พบกลุ่มสิทธิ์ที่ต้องการแก้ไข
            </Typography>
            <Box sx={{ mt: 2 }}>
              <Button variant="soft" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={back}>
                กลับไปหน้ารายการ
              </Button>
            </Box>
          </CardContent>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title="แก้ไขกลุ่มสิทธิ์"
        description={group.name}
        actions={
          <Button variant="ghost" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={leave}>
            กลับ
          </Button>
        }
      />

      {group.is_system && (
        <Card sx={softCard}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">
              กลุ่มนี้เป็นกลุ่มระบบ — ระบบหลังบ้านจะปฏิเสธการแก้ไขและการลบ
            </Typography>
          </CardContent>
        </Card>
      )}

      {!loaded ? (
        <PageLoadingOverlay
          title="กำลังเตรียมข้อมูลสำหรับแก้ไข"
          description="ระบบกำลังโหลดเมนู สมาชิก และขอบเขตข้อมูลที่เกี่ยวข้อง"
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
