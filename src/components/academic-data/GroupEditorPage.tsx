'use client';

import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import EmptyState from '@/components/common/EmptyState';
import PageSkeleton from '@/components/common/PageSkeleton';
import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Autocomplete, FormControl, FormHelperText, FormLabel, Stack, TextField } from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import { HeaderActionGroup, HeaderBackAction } from '@/components/common/PageHeaderActions';
import PageHeader from '@/components/common/PageHeader';
import type { GroupDto, GroupMemberInput, GroupMemberRoleCode, SystemUserDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as groupService from '@/services/groupService';
import * as userService from '@/services/userService';
import GroupForm, { type GroupFormValues } from './GroupForm';
import type { MemberCandidate } from './StudentMembersPicker';
import { FormTestIdProvider, helperSx, labelSx, withInputTestId } from './formKit';
import { alert } from '@/components/alert/AlertProvider';
import { confirmLeave } from '@/utils/confirmLeave';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  ALL_COURSES,
  fetchGroupableCourses,
  selectGroupableCourses,
  selectGroupableCoursesError,
  selectGroupableCoursesStatus,
  selectGroupSubjectId,
  setGroupSubjectId,
} from '@/redux/slices/groupSlice';
import { pageLoading, PAGE_LOADING } from '@/components/common/pageLoading';
import LoadErrorState from '@/components/common/LoadErrorState';

const ROLE_CODES: GroupMemberRoleCode[] = ['ADVISOR', 'LEADER', 'MEMBER'];
const toRoleCode = (code: string): GroupMemberRoleCode =>
  ROLE_CODES.find((role) => role === code) ?? 'MEMBER';

/** ผู้ใช้จาก API → รูปแบบที่ StudentMembersPicker ใช้ */
const toCandidate = (user: SystemUserDto): MemberCandidate => ({
  id: user.id,
  name: user.name,
  code: user.username,
  typeLabel: user.user_type.name,
  typeCode: user.user_type.code ?? undefined,
  typeKind: user.user_type.kind,
});

/** ข้อความซ้ำจาก backend (409) → ภาษาไทย; ข้อความอื่นแสดงตามเดิม */
const toThaiSaveError = (message: string) => {
  if (/Group name already exists/i.test(message)) return 'ชื่อกลุ่มนี้มีอยู่แล้วในรายวิชานี้';
  return message;
};

/**
 * หน้าเพิ่ม/แก้ไขกลุ่ม — edit: /edit/[groupId]?course= (รายวิชาเดิม)
 * add: /add หรือ /add/[subjectId] — เลือก/เปลี่ยนรายวิชาได้ในหน้านี้ (ค้นหาได้)
 */
export default function GroupEditorPage() {
  const params = useParams<{ groupId?: string; subjectId?: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const courses = useAppSelector(selectGroupableCourses);
  const coursesStatus = useAppSelector(selectGroupableCoursesStatus);
  const coursesError = useAppSelector(selectGroupableCoursesError);
  const subjectId = useAppSelector(selectGroupSubjectId);
  const coursesLoaded = coursesStatus === 'succeeded' || coursesStatus === 'failed';
  React.useEffect(() => {
    void dispatch(fetchGroupableCourses());
  }, [dispatch]);
  const initialCourseId = decodeURIComponent(params.subjectId ?? searchParams.get('course') ?? (subjectId === ALL_COURSES ? '' : subjectId));
  const groupId = params.groupId ? decodeURIComponent(params.groupId) : undefined;
  const [pickedCourseId, setPickedCourseId] = React.useState<string>();
  const courseId = groupId ? initialCourseId : pickedCourseId ?? initialCourseId;
  const subject = courses.find((item) => item.id === courseId);
  const [users, setUsers] = React.useState<SystemUserDto[]>([]);
  const [group, setGroup] = React.useState<GroupDto>();
  useBreadcrumbLabel(params.groupId, group?.name);
  useBreadcrumbLabel(params.subjectId, subject ? `${subject.course_code} ${subject.name}` : undefined);
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);

  // ผู้ใช้ทุกประเภทโหลดครั้งเดียว — แก้ไขกลุ่มโหลดกลุ่มเดิมด้วย
  React.useEffect(() => {
    if (groupId && !initialCourseId) return;
    void Promise.all([
      userService.listAll(),
      groupId ? groupService.listByCourse(initialCourseId) : Promise.resolve([]),
    ])
      .then(([userRows, groupRows]) => {
        setUsers(userRows.filter((user) => user.is_active));
        setGroup(groupRows.find((row) => row.id === groupId));
      })
      .catch((err: unknown) => setLoadError(err instanceof ApiError || err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ'))
      .finally(() => setLoaded(true));
  }, [initialCourseId, groupId]);

  const back = () => {
    if (subject) dispatch(setGroupSubjectId(subject.id));
    router.push('/academic-data/groups');
  };
  const leave = async () => { if (await confirmLeave()) back(); };

  // เลือกได้ทุกผู้ใช้ — สมาชิกเดิมที่ไม่อยู่ในรายชื่อแล้ว (เช่น ถูกปิดบัญชี) ยังแสดงไว้ให้นำออกได้
  const activeIds = new Set(users.map((user) => user.id));
  const candidates: MemberCandidate[] = [
    ...(group?.members ?? [])
      .filter((member) => !activeIds.has(member.user.id))
      .map((member) => ({
        id: member.user.id,
        name: member.student?.name ?? member.user.name,
        code: member.student?.student_code ?? member.user.username,
      })),
    ...users.map(toCandidate),
  ];

  const save = async (input: GroupFormValues) => {
    if (!subject) {
      await alert.error('ยังไม่ได้เลือกรายวิชา', 'กรุณาเลือกรายวิชาของกลุ่มก่อนบันทึก');
      return;
    }
    if (!(await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกกลุ่มใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    const members: GroupMemberInput[] = input.memberships.map((member) => ({
      user_id: member.userId,
      role_code: member.roleId,
      position: member.position.trim(),
    }));
    try {
      if (group) await pageLoading.run(() => groupService.update(group.id, { course_id: subject.id, name: input.name, members }), PAGE_LOADING.save);
      else await pageLoading.run(() => groupService.create({ course_id: subject.id, name: input.name, members }), PAGE_LOADING.create);
    } catch (err) {
      await alert.error('บันทึกไม่สำเร็จ', toThaiSaveError(err instanceof Error ? err.message : String(err)));
      return;
    }
    await alert.success('บันทึกสำเร็จ', 'บันทึกกลุ่มเรียบร้อยแล้ว');
    back();
  };

  if (!coursesLoaded || (!loaded && !coursesError)) {
    return <PageSkeleton variant="form" />;
  }

  const error = coursesError ?? loadError;
  const missing = groupId ? !subject || !group : false;
  // same look as the other fields of the form: label above, helper text below
  const coursePicker = groupId ? undefined : (
    <FormControl fullWidth required sx={{ mb: 2 }}>
      <FormLabel sx={labelSx}>รายวิชา</FormLabel>
      <Autocomplete
        options={[...courses].sort((a, b) => a.course_code.localeCompare(b.course_code))}
        value={subject ?? null}
        onChange={(_, next) => setPickedCourseId(next?.id ?? '')}
        getOptionLabel={(option) => `${option.course_code} — ${option.name}`}
        isOptionEqualToValue={(a, b) => a.id === b.id}
        noOptionsText="ไม่พบรายวิชา"
        clearText="ล้างรายวิชา"
        openText="เลือกรายวิชา"
        closeText="ปิด"
        renderInput={(inputParams) => <TextField {...withInputTestId(inputParams, 'group-form-course-input')} placeholder="ค้นหาด้วยรหัสวิชาหรือชื่อรายวิชา" />}
      />
      <FormHelperText sx={helperSx}>รายวิชาที่กลุ่มนี้สังกัด ค้นหาด้วยรหัสหรือชื่อวิชา</FormHelperText>
    </FormControl>
  );
  return (
    <FormTestIdProvider value="group-form">
    <Stack spacing={3} data-testid="group-form">
      <PageHeader testId="group-form" title={groupId ? 'แก้ไขกลุ่ม' : 'เพิ่มกลุ่มใหม่'} icon={GroupsIcon}
        eyebrow="ข้อมูลวิชาการ"
        description="ตั้งชื่อกลุ่ม เลือกสมาชิก และกำหนดบทบาทสำหรับการทำงานร่วมกัน"
        actions={
          <HeaderActionGroup><HeaderBackAction label="กลับหน้ารายการ" onClick={leave} testId="group-form-back-button" /></HeaderActionGroup>
        } />
      {error ? <LoadErrorState panel message={error} testId="group-form-load-error" /> : missing ? <EmptyState panel icon={SearchOffRoundedIcon} title={<span data-testid="group-form-not-found-message">ไม่พบกลุ่มหรือรายวิชาที่ต้องการ</span>} description="อาจถูกลบไปแล้ว ลองกลับไปเลือกจากรายการอีกครั้ง" /> : (
        <GroupForm key={group?.id ?? subject?.id ?? 'new'}
          subject={subject ? { code: subject.course_code, name: subject.name } : null}
          courseField={coursePicker}
          users={users}
          students={candidates}
          onClose={leave} onSubmit={save}
          initial={group ? {
            name: group.name,
            memberships: group.members.map((member) => ({
              userId: member.user.id,
              roleId: toRoleCode(member.role.code),
              position: member.position ?? '',
            })),
          } : undefined} />
      )}
    </Stack>
    </FormTestIdProvider>
  );
}
