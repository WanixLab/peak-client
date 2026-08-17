'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Stack } from '@mui/material';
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
import type { RefDto, StatusDto } from '@/models';
import { ACCENT } from '@/theme/accents';

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'บันทึกผู้ใช้งานไม่สำเร็จ';
}

export default function AddUserPage() {
  const router = useRouter();
  const [form, setForm] = React.useState<UserFormValue>(emptyUserForm);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const back = () => router.push('/permission-management/user');

  React.useEffect(() => {
    let current = true;
    void Promise.all([statusService.list(), userService.types()])
      .then(([statusRows, typeRows]) => {
        if (!current) return;
        const selectableStatuses = allowedUserStatuses(statusRows);
        const selectableTypes = allowedUserTypes(typeRows);
        setStatuses(selectableStatuses);
        setUserTypes(selectableTypes);
        setForm((value) => ({
          ...value,
          status_id:
            selectableStatuses.find((status) => status.code.toUpperCase() === 'ACTIVE')?.id ??
            selectableStatuses[0]?.id ??
            '',
          user_type_id: selectableTypes[0]?.id ?? '',
        }));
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
  }, []);

  const leave = async () => {
    const stay = await alert.confirm(
      'ออกจากหน้านี้?',
      'การเปลี่ยนแปลงที่ยังไม่บันทึกจะหายไป',
      { confirmText: 'อยู่ต่อ', cancelText: 'ออก', dismissible: false },
    );
    if (!stay) back();
  };

  const save = async () => {
    if (!isUserFormValid(form, true)) {
      await alert.error(
        'ข้อมูลไม่ครบถ้วน',
        'กรุณาระบุข้อมูลที่จำเป็นและรหัสผ่านอย่างน้อย 8 ตัวอักษร',
      );
      return;
    }
    const confirmed = await alert.confirm(
      'ยืนยันการบันทึก?',
      `เพิ่มผู้ใช้งาน “${form.name}” ใช่หรือไม่`,
      { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' },
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      await userService.create({
        username: form.username.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        status_id: form.status_id,
        user_type_id: form.user_type_id,
        ...(form.profile_url.trim() ? { profile_url: form.profile_url.trim() } : {}),
        must_change_password: form.must_change_password,
      });
      await alert.success('บันทึกสำเร็จ', `เพิ่มผู้ใช้งาน “${form.name}” แล้ว`);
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
        title="กำลังเตรียมแบบฟอร์มผู้ใช้งาน"
        description="ระบบกำลังโหลดประเภทและสถานะสำหรับผู้ใช้งานใหม่"
      />
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        title="เพิ่มผู้ใช้งาน"
        description="กำหนดข้อมูลบัญชี ประเภทผู้ใช้งาน และสถานะ"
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
      {loadError ? (
        <Alert severity="error">{loadError}</Alert>
      ) : (
        <>
          <UserForm
            value={form}
            statuses={statuses}
            userTypes={userTypes}
            requirePassword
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
              บันทึก
            </Button>
          </Stack>
        </>
      )}
    </Stack>
  );
}
