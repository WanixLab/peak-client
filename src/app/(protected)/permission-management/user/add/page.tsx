'use client';

import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Stack } from '@mui/material';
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
import type { RefDto, StatusDto } from '@/models';
import { ACCENT } from '@/theme/accents';
import { confirmLeave } from '@/utils/confirmLeave';
import { errorMessage } from '@/utils/errorMessage';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import FormActionBar from '@/components/common/FormActionBar';
import LoadErrorState from '@/components/common/LoadErrorState';


export default function AddUserPage() {
  const router = useRouter();
  const [form, setForm] = React.useState<UserFormValue>(emptyUserForm);
  const [statuses, setStatuses] = React.useState<StatusDto[]>([]);
  const [userTypes, setUserTypes] = React.useState<RefDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const back = () => router.push('/permission-management/user');
  const { canAssignUserType } = usePagePermission('/permission-management/user');

  React.useEffect(() => {
    let current = true;
    void Promise.all([statusService.list(), userService.types()])
      .then(([statusRows, typeRows]) => {
        if (!current) return;
        const selectableStatuses = allowedUserStatuses(statusRows);
        const selectableTypes = allowedUserTypes(typeRows, canAssignUserType);
        setStatuses(selectableStatuses);
        setUserTypes(selectableTypes);
        setForm((value) => ({
          ...value,
          status_code:
            selectableStatuses.find((status) => status.code.toUpperCase() === 'ACTIVE')?.code ??
            selectableStatuses[0]?.code ??
            '',
          user_type_id: selectableTypes[0]?.id ?? '',
        }));
      })
      .catch((error: unknown) => {
        if (current) setLoadError(errorMessage(error, 'บันทึกผู้ใช้งานไม่สำเร็จ'));
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [canAssignUserType]);

  const leave = async () => {
    if (await confirmLeave()) back();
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
      await pageLoading.run(() => userService.create({
        username: form.username.trim(),
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        status_code: form.status_code,
        user_type_id: form.user_type_id,
        ...(form.profile_url.trim() ? { profile_url: form.profile_url.trim() } : {}),
        must_change_password: form.must_change_password,
      }), PAGE_LOADING.create);
      await alert.success('บันทึกสำเร็จ', `เพิ่มผู้ใช้งาน “${form.name}” แล้ว`);
      back();
    } catch (error) {
      await alert.error('บันทึกไม่สำเร็จ', errorMessage(error, 'บันทึกผู้ใช้งานไม่สำเร็จ'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <PageSkeleton variant="form" />
    );
  }

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="user-form-header"
        eyebrow="จัดการผู้ใช้"
        icon={ManageAccountsOutlinedIcon}
        title="เพิ่มผู้ใช้งาน"
        description="กำหนดข้อมูลบัญชี ประเภทผู้ใช้งาน และสถานะ"
        actions={
          <Button
            variant="soft"
            color="#ffffff"
            startIcon={ArrowBackIcon}
            data-testid="user-add-back-button"
            onClick={() => void leave()}
          >
            กลับหน้ารายการผู้ใช้งาน
          </Button>
        }
      />
      {loadError ? (
        <LoadErrorState message={loadError} />
      ) : (
        <>
          <UserForm
            value={form}
            statuses={statuses}
            userTypes={userTypes}
            requirePassword
            disabled={saving}
            onChange={setForm}
            testId="user-add-form"
          />
          <FormActionBar message="บัญชีใหม่จะใช้งานได้ทันทีหลังบันทึก">
            <Button variant="solid" color={ACCENT.red} startIcon={CloseIcon} disabled={saving} data-testid="user-add-cancel-button" onClick={() => void leave()}>
              ยกเลิก
            </Button>
            <Button
              variant="solid"
              color={ACCENT.green}
              startIcon={SaveOutlinedIcon}
              loading={saving}
              data-testid="user-add-save-button"
              onClick={() => void save()}
            >
              บันทึก
            </Button>
          </FormActionBar>
        </>
      )}
    </Stack>
  );
}
