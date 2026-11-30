'use client';

import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBackRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { confirmLeave } from '@/utils/confirmLeave';
import {
  emptyGroupFormValues,
  groupFormHandlers,
  groupFormSchema,
  toGroupPermissionInput,
  type GroupFormValues,
} from '@/components/group-permission/groupPermissionForm';
import { SECTION_OPEN, type SectionId } from '@/components/group-permission/groupPermissionSections';
import { usePagePermission } from '@/components/layout/PagePermission';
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
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import FormActionBar from '@/components/common/FormActionBar';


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
  const { register, control, formState } = methods;
  // Read `isDirty` during render so RHF subscribes and keeps it current.
  const { isDirty } = formState;
  const form = useWatch({ control }) as GroupFormValues;
  const { setField, toggleInArray, setPermission, submit } = groupFormHandlers(methods);

  const [open, setOpen] = React.useState(SECTION_OPEN);
  const toggle = (id: SectionId) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const back = () => router.push('/permission-management/group-permission');

  const leave = async () => {
    if (await confirmLeave(isDirty)) back();
  };

  /**
   * Send the form to `POST /group-permission`. `statusCode` decides how the group
   * lands: ACTIVE = saved and ready to use, DRAFT = saved but not in use yet.
   */
  const save = async (values: GroupFormValues, statusCode: string) => {
    try {
      await pageLoading.run(() => dispatch(
        createGroupPermission(
          toGroupPermissionInput(values, {
            menuCatalog: lookups.menuCatalog,
            faculties: lookups.faculties,
            statusCode,
          }),
        ),
      ).unwrap(), PAGE_LOADING.save);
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
    await save(values, ACTIVE_STATUS_CODE);
  };

  // Drafts use the same validation as saving an active group.
  const handleSaveDraft = async (data: GroupFormValues) => {
    const name = data.name.trim();
    if (!(await alert.confirm(
      'ยืนยันการบันทึกฉบับร่าง?',
      `เก็บ “${name}” เป็นฉบับร่างใช่หรือไม่ — ยังไม่มีผลกับสมาชิกจนกว่าจะเปิดใช้งาน`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    ))) {
      return;
    }
    await save({ ...data, name }, DRAFT_STATUS_CODE);
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="group-permission-form-header"
        eyebrow="สิทธิ์กลุ่มผู้ใช้"
        icon={AdminPanelSettingsOutlinedIcon}
        title="เพิ่มกลุ่มสิทธิ์"
        description="กำหนดชื่อกลุ่ม เมนูที่เข้าถึงได้ สมาชิก และขอบเขตคณะ/สาขา"
        actions={
          <Button variant="soft" color="#ffffff" startIcon={ArrowBackIcon} data-testid="group-add-back-button" onClick={leave}>
            กลับหน้ารายการกลุ่มสิทธิ์
          </Button>
        }
      />

      {!lookups.ready ? (
        <PageSkeleton variant="form" header={false} />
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

          <FormActionBar message="“บันทึกฉบับร่าง” เก็บไว้ก่อนโดยยังไม่มีผลกับสมาชิก ส่วน “บันทึกและใช้งาน” มีผลทันที">
            <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} data-testid="group-add-cancel-button" onClick={leave} disabled={saving}>
              ยกเลิก
            </Button>
            <Button variant="solid" color={ACCENT.slate} startIcon={SaveOutlinedIcon} data-testid="group-add-save-draft-button" onClick={submit(handleSaveDraft)} disabled={saving}>
              บันทึกฉบับร่าง
            </Button>
            <Button variant="solid" color={ACCENT.green} startIcon={CheckCircleOutlineIcon} data-testid="group-add-save-button" onClick={submit(handleSubmit)} disabled={saving}>
              บันทึกและใช้งาน
            </Button>
          </FormActionBar>
        </Stack>
      )}
    </Stack>
  );
}
