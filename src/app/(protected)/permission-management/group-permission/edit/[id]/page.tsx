'use client';

import LoadErrorState from '@/components/common/LoadErrorState';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, Stack, Typography } from '@mui/material';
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
import { softCard } from '@/theme/surfaces';
import {
  emptyGroupFormValues,
  groupFormHandlers,
  groupFormSchema,
  toFormValues,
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
  clearCurrentGroupPermission,
  fetchGroupPermission,
  selectCurrentGroupPermission,
  selectCurrentGroupPermissionStatus,
  selectGroupPermissionError,
  selectGroupPermissionSaving,
  updateGroupPermission,
} from '@/redux/slices/groupPermissionSlice';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import EmptyState from '@/components/common/EmptyState';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import FormActionBar from '@/components/common/FormActionBar';


export default function EditGroupPermissionPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const dispatch = useAppDispatch();
  const group = useAppSelector(selectCurrentGroupPermission);
  useBreadcrumbLabel(params.id, group?.id === params.id ? group.name : undefined);
  const groupStatus = useAppSelector(selectCurrentGroupPermissionStatus);
  const groupError = useAppSelector(selectGroupPermissionError);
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
  const { register, control, formState, reset } = methods;
  // Read `isDirty` during render so RHF subscribes and keeps it current.
  const { isDirty } = formState;
  const form = useWatch({ control }) as GroupFormValues;
  const { setField, toggleInArray, setPermission, submit } = groupFormHandlers(methods);
  const { canManage } = usePagePermission('/permission-management/group-permission');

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

  const leave = async () => {
    if (await confirmLeave(isDirty)) back();
  };

  /**
   * `PUT /group-permission/:id` — members, menus and scopes are sent in full,
   * so whatever the form holds becomes the group's new set. `statusCode` decides
   * how it lands: ACTIVE = ready to use, DRAFT = saved but not in use yet.
   */
  const save = async (values: GroupFormValues, statusCode: string) => {
    try {
      await pageLoading.run(() => dispatch(
        updateGroupPermission({
          id: params.id,
          input: toGroupPermissionInput(values, {
            menuCatalog: lookups.menuCatalog,
            faculties: lookups.faculties,
            statusCode,
          }),
        }),
      ).unwrap(), PAGE_LOADING.save);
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

  if (groupStatus === 'loading' || (!group && groupStatus !== 'failed' && groupStatus !== 'notFound')) {
    return (
      <PageSkeleton variant="form" />
    );
  }

  if (!group) {
    return (
      <Stack spacing={3}>
        <PageHeader testId="group-permission-form-header" eyebrow="สิทธิ์กลุ่มผู้ใช้" icon={AdminPanelSettingsOutlinedIcon} title="แก้ไขกลุ่มสิทธิ์" description="ไม่พบข้อมูลกลุ่มสิทธิ์รายการนี้" />
        {groupStatus === 'failed' ? (
          <LoadErrorState panel message={groupError ?? undefined} title="โหลดกลุ่มสิทธิ์ไม่สำเร็จ" onRetry={() => void dispatch(fetchGroupPermission(params.id))} testId="group-edit-load-error" />
        ) : (
        <EmptyState
            panel
            icon={SearchOffRoundedIcon}
            title={<span data-testid="group-edit-not-found-message">ไม่พบกลุ่มสิทธิ์ที่ต้องการแก้ไข</span>}
            description="อาจถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึง"
            actions={
            <Button variant="soft" startIcon={ArrowBackIcon} data-testid="group-edit-not-found-back-button" onClick={back}>
              กลับหน้ารายการกลุ่มสิทธิ์
            </Button>
            }
          />
        )}
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="group-permission-form-header"
        eyebrow="สิทธิ์กลุ่มผู้ใช้"
        icon={AdminPanelSettingsOutlinedIcon}
        title="แก้ไขกลุ่มสิทธิ์"
        description={group.name}
        actions={
          <Button variant="soft" color="#ffffff" startIcon={ArrowBackIcon} data-testid="group-edit-back-button" onClick={leave}>
            กลับหน้ารายการกลุ่มสิทธิ์
          </Button>
        }
      />

      {group.can_manage === false && (
        <Card sx={softCard}>
          <CardContent>
            <Typography variant="body2" color="text.secondary">
              {group.is_system
                ? 'กลุ่มนี้เป็นกลุ่มระบบ แก้ได้เฉพาะผู้จัดการระบบ และลบไม่ได้'
                : 'คุณเป็นสมาชิกของกลุ่มนี้ จึงแก้กลุ่มนี้ไม่ได้ (กันการเพิ่มสิทธิ์ให้ตัวเอง)'}
            </Typography>
          </CardContent>
        </Card>
      )}

      {!loaded ? (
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
            <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} data-testid="group-edit-cancel-button" onClick={leave} disabled={saving}>
              ยกเลิก
            </Button>
            <Button variant="solid" color={ACCENT.slate} startIcon={SaveOutlinedIcon} data-testid="group-edit-save-draft-button" onClick={submit(handleSaveDraft)} disabled={saving || group.can_manage === false || !canManage}>
              บันทึกฉบับร่าง
            </Button>
            <Button variant="solid" color={ACCENT.green} startIcon={CheckCircleOutlineIcon} data-testid="group-edit-save-button" onClick={submit(handleSubmit)} disabled={saving || group.can_manage === false || !canManage}>
              บันทึกและใช้งาน
            </Button>
          </FormActionBar>
        </Stack>
      )}
    </Stack>
  );
}
