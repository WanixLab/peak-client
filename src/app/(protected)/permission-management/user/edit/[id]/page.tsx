'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Box, Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import Button from '@/components/common/Button';
import UserForm, {
  allowedUserStatuses,
  allowedUserTypes,
  emptyUserForm,
  isUserFormValid,
  type UserFormValue,
} from '@/components/user/UserForm';
import { alert } from '@/components/alert/AlertProvider';
import { ApiError } from '@/services/apiClient';
import * as statusService from '@/services/statusService';
import * as userService from '@/services/userService';
import type { RefDto, StatusDto, SystemUserDto } from '@/models';
import { ACCENT } from '@/theme/accents';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'โหลดข้อมูลผู้ใช้งานไม่สำเร็จ';
}

export default function EditUserPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [user, setUser] = React.useState<SystemUserDto | null>(null);
  const [form, setForm] = React.useState<UserFormValue>(emptyUserForm);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const back = () => router.push('/permission-management/user');

  React.useEffect(() => {
    let current = true;
    void Promise.all([userService.get(id), statusService.list(), userService.types()])
      .then(([userRow, statusRows, typeRows]) => {
        if (!current) return;
        const selectableStatuses = allowedUserStatuses(statusRows);
        const selectableTypes = allowedUserTypes(typeRows);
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
          status_id: userRow.status.id,
          must_change_password: userRow.must_change_password,
        });
      })
      .catch((error: unknown) => {
        if (current) setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [id]);

  const leave = async () => {
    const stay = await alert.confirm(
      'ออกจากหน้านี้?',
      'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป',
      { confirmText: 'อยู่ต่อ', cancelText: 'ออก', dismissible: false },
    );
    if (!stay) back();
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
      const updated = await userService.update(id, {
        username: form.username.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        profile_url: form.profile_url.trim(),
        status_id: form.status_id,
        user_type_id: form.user_type_id,
        must_change_password: form.must_change_password,
      });
      setUser(updated);
      await alert.success(
        'บันทึกการแก้ไขแล้ว',
        `ปรับปรุงผู้ใช้งาน “${updated.name}” เรียบร้อย`,
      );
      back();
    } catch (error) {
      await alert.error('บันทึกไม่สำเร็จ', errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageLoadingOverlay
        title="กำลังโหลดข้อมูลผู้ใช้งาน"
        description="ระบบกำลังเตรียมข้อมูลบัญชีสำหรับการแก้ไข"
      />
    );
  }

  if (loadError || !user) {
    return (
      <Stack spacing={3}>
        <PageHeader title="แก้ไขผู้ใช้งาน" />
        <Alert severity="error">{loadError ?? 'ไม่พบผู้ใช้งานที่ต้องการแก้ไข'}</Alert>
        <Box>
          <Button
            variant="soft"
            color={ACCENT.violet}
            startIcon={ArrowBackIcon}
            onClick={back}
          >
            กลับไปหน้ารายการ
          </Button>
        </Box>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title="แก้ไขผู้ใช้งาน"
        description={user.name}
        actions={
          <Button
            variant="ghost"
            color={ACCENT.violet}
            startIcon={ArrowBackIcon}
            onClick={() => void leave()}
          >
            กลับ
          </Button>
        }
      />
      <UserForm
        value={form}
        statuses={statuses}
        userTypes={userTypes}
        requirePassword={false}
        disabled={saving}
        onChange={setForm}
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button variant="solid" color={ACCENT.red} disabled={saving} onClick={() => void leave()}>
          ยกเลิก
        </Button>
        <Button
          variant="solid"
          color={ACCENT.green}
          loading={saving}
          onClick={() => void save()}
        >
          บันทึกการแก้ไข
        </Button>
      </Stack>
    </Stack>
  );
}
