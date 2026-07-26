'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  groupFormHandlers,
  groupFormSchema,
  type GroupFormValues,
} from '@/components/group-permission/groupPermissionForm';
import GroupInfoSection from '@/components/group-permission/sections/GroupInfoSection';
import MenuAccessSection from '@/components/group-permission/sections/MenuAccessSection';
import MembersSection from '@/components/group-permission/sections/MembersSection';
import ScopeSection from '@/components/group-permission/sections/ScopeSection';
import {
  emptyGroupPermission,
  getGroupPermission,
  updateGroupPermission,
  type GroupInput,
} from '@/data/groupPermissions';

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
  const group = getGroupPermission(params.id);

  const methods = useForm<GroupFormValues>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: group ?? emptyGroupPermission(),
    mode: 'onTouched',
  });
  const { register, control, formState } = methods;
  const form = useWatch({ control }) as GroupFormValues;
  const { setField, toggleInArray, setPermission, submit } = groupFormHandlers(methods);

  const [open, setOpen] = React.useState(SECTION_OPEN);
  const toggle = (id: SectionId) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  const back = () => router.push('/users/group-permission');
  const handleSubmit = (input: GroupInput) => {
    updateGroupPermission(params.id, input);
    back();
  };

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
          <Button variant="ghost" color={ACCENT.violet} startIcon={ArrowBackIcon} onClick={back}>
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
          <Button variant="ghost" color={ACCENT.violet} onClick={back}>
            ยกเลิก
          </Button>
          <Button variant="solid" onClick={submit(handleSubmit)}>
            บันทึกการแก้ไข
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}
