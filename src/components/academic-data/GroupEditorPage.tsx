'use client';

import { useParams, useRouter } from 'next/navigation';
import { Alert, Stack } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import GroupsIcon from '@mui/icons-material/Groups';
import Button from '@/components/common/Button';
import PageHeader from '@/components/common/PageHeader';
import GroupForm, { type GroupFormValues } from './GroupForm';
import { useGroups } from './GroupsProvider';
import { useAcademicData } from './AcademicDataProvider';
import { alert } from '@/components/alert/AlertProvider';
import { confirmLeave } from '@/utils/confirmLeave';

export default function GroupEditorPage() {
  const { subjects } = useAcademicData();
  const params = useParams<{ groupId?: string; subjectId?: string }>();
  const router = useRouter();
  const { groups, setGroups, setSubjectId } = useGroups();
  const group = groups.find((item) => item.id === params.groupId);
  const subject = subjects.find((item) => item.id === (group?.subjectId ?? params.subjectId));
  const back = () => {
    if (subject) setSubjectId(subject.id);
    router.push('/academic-data/groups');
  };
  const leave = async () => { if (await confirmLeave()) back(); };
  const save = async (input: GroupFormValues) => {
    if (!subject) return;
    if (!(await alert.confirm('ยืนยันการบันทึก?', 'ต้องการบันทึกกลุ่มใช่หรือไม่', { confirmText: 'บันทึก', cancelText: 'ยกเลิก', icon: 'success' }))) return;
    const values = { name: input.name, memberIds: input.memberships.map((member) => member.studentId), memberDetails: input.memberships };
    const id = `grp-${crypto.randomUUID()}`;
    setGroups((previous) => group
      ? previous.map((item) => item.id === group.id ? { ...item, ...values } : item)
      : [...previous, { ...values, id, subjectId: subject.id }]);
    await alert.success('บันทึกสำเร็จ', 'บันทึกกลุ่มเรียบร้อยแล้ว');
    back();
  };

  return (
    <Stack spacing={2.5}>
      <PageHeader title={params.groupId ? 'แก้ไขกลุ่ม' : 'เพิ่มกลุ่มใหม่'} icon={GroupsIcon}
        eyebrow="ACADEMIC DATA"
        description="ตั้งชื่อกลุ่ม เลือกสมาชิก และกำหนดบทบาทสำหรับการทำงานร่วมกัน"
        actions={
          <Button variant="soft" color="#ffffff" startIcon={ArrowBackIcon} onClick={leave}>กลับหน้ารายการ</Button>
        } />
      {!subject || (params.groupId && !group) ? <Alert severity="warning">ไม่พบกลุ่มหรือรายวิชาที่ต้องการ</Alert> : (
        <GroupForm key={group?.id ?? subject.id} subject={subject} onClose={leave} onSubmit={save}
          initial={group ? { name: group.name, memberships: group.memberDetails ?? group.memberIds.map((studentId, index) => ({ studentId, roleId: index === 0 ? 'LEADER' : 'MEMBER', position: '' })) } : undefined} />
      )}
    </Stack>
  );
}
