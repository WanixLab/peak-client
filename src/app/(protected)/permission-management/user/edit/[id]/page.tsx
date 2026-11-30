'use client';

import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Box, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBackRounded';
import CloseIcon from '@mui/icons-material/CloseRounded';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import Button from '@/components/common/Button';
import { usePagePermission } from '@/components/layout/PagePermission';
import UserForm, {
  allowedUserStatuses,
  allowedUserTypes,
  emptyUserForm,
  isUserFormValid,
  type UserFormValue,
} from '@/components/user/UserForm';
import { alert } from '@/components/alert/AlertProvider';
import * as statusService from '@/services/statusService';
import * as userService from '@/services/userService';
import type { RefDto, StatusDto, SystemUserDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { confirmLeave } from '@/utils/confirmLeave';
import { errorMessage } from '@/utils/errorMessage';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import FormActionBar from '@/components/common/FormActionBar';
import LoadErrorState from '@/components/common/LoadErrorState';


export default function EditUserPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = React.useState<SystemUserDto | null>(null);
  useBreadcrumbLabel(id, user?.name);
  const [form, setForm] = React.useState<UserFormValue>(emptyUserForm);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const back = () => router.push('/permission-management/user');
  const { canAssignUserType, canManage } = usePagePermission('/permission-management/user');
  const canManageUser = canManage && user?.can_manage !== false;

  React.useEffect(() => {
    let current = true;
    void Promise.all([userService.get(id), statusService.list(), userService.types()])
      .then(([userRow, statusRows, typeRows]) => {
        if (!current) return;
        const selectableStatuses = allowedUserStatuses(statusRows);
        // /user/types คืนเฉพาะ kind USER — ถ้าบัญชีนี้เป็นชนิดอื่น (เช่น SYSTEM) ให้ยังเห็นชนิดเดิมของตัวเอง
        const withCurrent = typeRows.some((type) => type.id === userRow.user_type.id) ? typeRows : [...typeRows, userRow.user_type];
        const selectableTypes = allowedUserTypes(withCurrent, canAssignUserType, userRow.user_type.id);
        setUser(userRow);
        setStatuses(selectableStatuses);
        setUserTypes(selectableTypes);
        setForm({
          name: userRow.name,
          email: userRow.email,
          username: userRow.username,
          password: '',
          profile_url: userRow.profile_url ?? '',
          user_type_id: userRow.user_type.id,
          status_code: userRow.status.code ?? '',
          must_change_password: userRow.must_change_password,
        });
      })
      .catch((error: unknown) => {
        if (current) setLoadError(errorMessage(error, 'โหลดข้อมูลผู้ใช้งานไม่สำเร็จ'));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [canAssignUserType, id]);

  const leave = async () => {
    if (await confirmLeave()) back();
  };

  const save = async () => {
    if (!isUserFormValid(form, false)) {
      await alert.error('ข้อมูลไม่ครบถ้วน', 'กรุณาระบุข้อมูลที่จำเป็นให้ครบถ้วน');
      return;
    }
    const confirmed = await alert.confirm(
      'ยืนยันการบันทึก?',
      `บันทึกการแก้ไขผู้ใช้งาน “${form.name}” ใช่หรือไม่`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      const updated = await pageLoading.run(() => userService.update(id, {
        username: form.username.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        profile_url: form.profile_url.trim(),
        status_code: form.status_code,
        user_type_id: form.user_type_id,
        must_change_password: form.must_change_password,
      }), PAGE_LOADING.save);
      setUser(updated);
      await alert.success(
        'บันทึกการแก้ไขแล้ว',
        `ปรับปรุงผู้ใช้งาน “${updated.name}” เรียบร้อย`,
      );
      back();
    } catch (error) {
      await alert.error('บันทึกไม่สำเร็จ', errorMessage(error, 'โหลดข้อมูลผู้ใช้งานไม่สำเร็จ'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageSkeleton variant="form" />
    );
  }

  if (loadError || !user) {
    return (
      <Stack spacing={3}>
        <PageHeader testId="user-form-header" eyebrow="จัดการผู้ใช้" icon={ManageAccountsOutlinedIcon} title="แก้ไขผู้ใช้งาน" description="ไม่พบข้อมูลผู้ใช้งานรายการนี้" />
        <LoadErrorState panel message={loadError ?? 'ไม่พบผู้ใช้งานที่ต้องการแก้ไข'} />
        <Box>
          <Button
            variant="soft"
            startIcon={ArrowBackIcon}
            data-testid="user-edit-not-found-back-button"
            onClick={back}
          >
            กลับหน้ารายการผู้ใช้งาน
          </Button>
        </Box>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="user-form-header"
        eyebrow="จัดการผู้ใช้"
        icon={ManageAccountsOutlinedIcon}
        title="แก้ไขผู้ใช้งาน"
        description={user.name}
        actions={
          <Button
            variant="soft"
            color="#ffffff"
            startIcon={ArrowBackIcon}
            data-testid="user-edit-back-button"
            onClick={() => void leave()}
          >
            กลับหน้ารายการผู้ใช้งาน
          </Button>
        }
      />
      <UserForm
        value={form}
        statuses={statuses}
        userTypes={userTypes}
        requirePassword={false}
        disabled={saving || !canManageUser}
        onChange={setForm}
        testId="user-edit-form"
      />
      {!canManageUser && (
        <Typography variant="body2" color="text.secondary">
          บัญชีนี้มีชนิดผู้ใช้เท่ากับหรือสูงกว่าคุณ จึงแก้ไขไม่ได้ (ลำดับอำนาจ ผู้จัดการระบบ, ผู้ดูแลระบบ, อื่นๆ)
        </Typography>
      )}
      <FormActionBar>
        <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={saving} data-testid="user-edit-cancel-button" onClick={() => void leave()}>
          ยกเลิก
        </Button>
        <Button
          variant="solid"
          color={ACCENT.green}
          startIcon={SaveOutlinedIcon}
          loading={saving}
          data-testid="user-edit-save-button"
          disabled={!canManageUser}
          onClick={() => void save()}
        >
          บันทึกการแก้ไข
        </Button>
      </FormActionBar>
    </Stack>
  );
}
