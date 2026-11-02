'use client';

import * as React from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Autocomplete, Box, CircularProgress, FormControl, FormHelperText, FormLabel, Stack, TextField } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import type { Student } from '@/data/academicData';
import type { GroupDto, GroupMemberInput, GroupMemberRoleCode, StudentDto } from '@/models';
import { ApiError } from '@/services/apiClient';
import * as groupService from '@/services/groupService';
import * as studentService from '@/services/studentService';
import GroupForm, { type GroupFormValues } from './GroupForm';
import { ALL_COURSES, useGroups } from './GroupsProvider';
import { helperSx, labelSx } from './formKit';
import { alert } from '@/components/alert/AlertProvider';
import { confirmLeave } from '@/utils/confirmLeave';
import { useBreadcrumbLabel } from '@/components/layout/breadcrumbLabels';

const ROLE_CODES: GroupMemberRoleCode[] = ['ADVISOR', 'LEADER', 'MEMBER'];
const toRoleCode = (code: string): GroupMemberRoleCode =>
  ROLE_CODES.find((role) => role === code) ?? 'MEMBER';

/** นักศึกษาจาก API → รูปแบบที่ StudentMembersPicker ใช้ */
const toPickerStudent = (student: StudentDto): Student => ({
  id: student.id,
  userId: student.user.id,
  code: student.student_code,
  name: student.name,
  departmentId: student.department.id,
  enrollYear: String(student.admission_year),
});

/** ข้อความซ้ำจาก backend (409) → ภาษาไทย; ข้อความอื่นแสดงตามเดิม */
const toThaiSaveError = (message: string) => {
  if (/Group name already exists/i.test(message)) return 'ชื่อกลุ่มนี้มีอยู่แล้วในรายวิชานี้';
  const outsideDepartment = /Students not in the course department:\s*(.*)/i.exec(message);
  if (outsideDepartment) return `นักศึกษาต่อไปนี้ไม่ได้อยู่ในสาขาของรายวิชา: ${outsideDepartment[1]}`;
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
  const { courses, coursesLoaded, coursesError, subjectId, setSubjectId } = useGroups();
  const initialCourseId = decodeURIComponent(params.subjectId ?? searchParams.get('course') ?? (subjectId === ALL_COURSES ? '' : subjectId));
  const groupId = params.groupId ? decodeURIComponent(params.groupId) : undefined;
  const [pickedCourseId, setPickedCourseId] = React.useState<string>();
  const courseId = groupId ? initialCourseId : pickedCourseId ?? initialCourseId;
  const subject = courses.find((item) => item.id === courseId);
  const [students, setStudents] = React.useState<StudentDto[]>([]);
  const [group, setGroup] = React.useState<GroupDto>();
  useBreadcrumbLabel(params.groupId, group?.name);
  useBreadcrumbLabel(params.subjectId, subject ? `${subject.course_code} ${subject.name}` : undefined);
  const [loadError, setLoadError] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);

  // นักศึกษาโหลดครั้งเดียว (กรองตามสาขาของรายวิชาที่เลือก) — แก้ไขกลุ่มโหลดกลุ่มเดิมด้วย
  React.useEffect(() => {
    if (groupId && !initialCourseId) return;
    void Promise.all([
      studentService.list(),
      groupId ? groupService.listByCourse(initialCourseId) : Promise.resolve([]),
    ])
      .then(([studentRows, groupRows]) => {
        setStudents(studentRows);
        setGroup(groupRows.find((row) => row.id === groupId));
      })
      .catch((err: unknown) => setLoadError(err instanceof ApiError || err instanceof Error ? err.message : 'โหลดข้อมูลไม่สำเร็จ'))
      .finally(() => setLoaded(true));
  }, [initialCourseId, groupId]);

  const back = () => {
    if (subject) setSubjectId(subject.id);
    router.push('/academic-data/groups');
  };
  const leave = async () => { if (await confirmLeave()) back(); };

  // สมาชิกที่ไม่ใช่นักศึกษา (เช่น อาจารย์ที่ปรึกษาที่ใส่ไว้ใน DB) เลือกในฟอร์มไม่ได้ — เก็บไว้ตามเดิมตอนบันทึก
  const otherMembers: GroupMemberInput[] = (group?.members ?? [])
    .filter((member) => !member.student)
    .map((member) => ({ user_id: member.user.id, role_code: toRoleCode(member.role.code), position: member.position ?? '' }));

  // เลือกได้เฉพาะนักศึกษาในสาขาของรายวิชา (backend ตรวจซ้ำ) — สมาชิกเดิมที่ย้ายสาขาไปแล้วยังแสดงไว้ให้นำออก
  const memberStudentIds = new Set((group?.members ?? []).flatMap((member) => (member.student ? [member.student.id] : [])));
  const inDepartment = (student: StudentDto) => student.department.id === subject?.department.id;
  const pickerStudents = students.filter((student) => inDepartment(student) || memberStudentIds.has(student.id));
  const ineligibleIds = new Set(pickerStudents.filter((student) => !inDepartment(student)).map((student) => student.id));

  const save = async (input: GroupFormValues) => {
    if (!subject) {
      await alert.error('ยังไม่ได้เลือกรายวิชา', 'กรุณาเลือกรายวิชาของกลุ่มก่อนบันทึก');
      return;
    }
    if (!(await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกกลุ่มใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    const userIdOf = new Map(students.map((student) => [student.id, student.user.id]));
    const members: GroupMemberInput[] = [
      ...input.memberships.flatMap((member) => {
        const userId = userIdOf.get(member.studentId);
        return userId ? [{ user_id: userId, role_code: member.roleId, position: member.position.trim() }] : [];
      }),
      ...otherMembers,
    ];
    try {
      if (group) await groupService.update(group.id, { course_id: subject.id, name: input.name, members });
      else await groupService.create({ course_id: subject.id, name: input.name, members });
    } catch (err) {
      await alert.error('บันทึกไม่สำเร็จ', toThaiSaveError(err instanceof Error ? err.message : String(err)));
      return;
    }
    await alert.success('บันทึกสำเร็จ', 'บันทึกกลุ่มเรียบร้อยแล้ว');
    back();
  };

  if (!coursesLoaded || (!loaded && !coursesError)) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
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
        renderInput={(inputParams) => <TextField {...inputParams} placeholder="ค้นหาด้วยรหัสวิชาหรือชื่อรายวิชา" />}
      />
      <FormHelperText sx={helperSx}>{subject ? `เลือกสมาชิกได้จากนักศึกษาสาขา ${subject.department.name}` : 'เลือกรายวิชาก่อน แล้วจึงเลือกสมาชิกได้'}</FormHelperText>
    </FormControl>
  );
  return (
    <Stack spacing={2.5}>
      <PageHeader title={groupId ? 'แก้ไขกลุ่ม' : 'เพิ่มกลุ่มใหม่'} icon={GroupsIcon}
        eyebrow="ข้อมูลวิชาการ"
        description="ตั้งชื่อกลุ่ม เลือกสมาชิก และกำหนดบทบาทสำหรับการทำงานร่วมกัน"
        actions={
          <Button variant="soft" color="#ffffff" startIcon={ArrowBackIcon} onClick={leave}>กลับหน้ารายการ</Button>
        } />
      {error ? <Alert severity="error">{error}</Alert> : missing ? <Alert severity="warning">ไม่พบกลุ่มหรือรายวิชาที่ต้องการ</Alert> : (
        <GroupForm key={group?.id ?? subject?.id ?? 'new'}
          subject={subject ? { code: subject.course_code, name: subject.name } : null}
          courseField={coursePicker}
          students={pickerStudents.map(toPickerStudent)}
          ineligibleIds={ineligibleIds}
          emptyStudentsText={subject ? `ยังไม่มีนักศึกษาในสาขา ${subject.department.name}` : 'เลือกรายวิชาก่อน'}
          onClose={leave} onSubmit={save}
          initial={group ? {
            name: group.name,
            memberships: group.members.flatMap((member) => member.student
              ? [{ studentId: member.student.id, roleId: toRoleCode(member.role.code), position: member.position ?? '' }]
              : []),
          } : undefined} />
      )}
    </Stack>
  );
}
