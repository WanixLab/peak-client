import { ACCENT } from '@/theme/accents';

export type MemberRole = 'student' | 'teacher' | 'staff' | 'admin';
export type MemberStatus = 'active' | 'inactive' | 'suspended';

export interface Member {
  id: string;
  name: string;
  email: string;
  username: string;
  role: MemberRole;
  department: string;
  groups: string[];
  status: MemberStatus;
}

export type MemberInput = Omit<Member, 'id'>;

export const DEPARTMENTS = ['Computer Engineering', 'Marketing', 'Accounting', 'Physics', 'Mathematics', 'Administration'];
export const GROUPS = ['Administrators', 'Evaluators', 'Instructors', 'Students', 'Staff'];

export const ROLE_META: Record<MemberRole, { label: string; color: string }> = {
  student: { label: 'นักศึกษา', color: ACCENT.blue },
  teacher: { label: 'อาจารย์', color: ACCENT.violet },
  staff: { label: 'เจ้าหน้าที่', color: ACCENT.cyan },
  admin: { label: 'ผู้ดูแลระบบ', color: ACCENT.pink },
};

export const STATUS_META: Record<MemberStatus, { label: string; color: string }> = {
  active: { label: 'ใช้งาน', color: ACCENT.green },
  inactive: { label: 'ไม่ใช้งาน', color: ACCENT.gray },
  suspended: { label: 'ระงับการใช้งาน', color: ACCENT.red },
};

export const MEMBERS: Member[] = [
  { id: 'm1', name: 'Anong Wattana', email: 'anong.w@peak.ac.th', username: 'anong.w', role: 'teacher', department: 'Computer Engineering', groups: ['Instructors', 'Evaluators'], status: 'active' },
  { id: 'm2', name: 'Rungroj Prasert', email: 'rungroj.p@peak.ac.th', username: 'rungroj.p', role: 'teacher', department: 'Computer Engineering', groups: ['Instructors'], status: 'active' },
  { id: 'm3', name: 'Suda Meesuk', email: 'suda.m@peak.ac.th', username: 'suda.m', role: 'staff', department: 'Accounting', groups: ['Staff'], status: 'active' },
  { id: 'm4', name: 'Kittset Laohong', email: 'kittset.l@peak.ac.th', username: 'kittset.l', role: 'teacher', department: 'Physics', groups: ['Evaluators'], status: 'inactive' },
  { id: 'm5', name: 'Prasit Thongdee', email: 'prasit.t@peak.ac.th', username: 'prasit.t', role: 'teacher', department: 'Marketing', groups: ['Instructors'], status: 'active' },
  { id: 'm6', name: 'Napat Srisai', email: 'napat.s@peak.ac.th', username: 'napat.s', role: 'student', department: 'Computer Engineering', groups: ['Students'], status: 'active' },
  { id: 'm7', name: 'Ploy Chaiyaphruek', email: 'ploy.c@peak.ac.th', username: 'ploy.c', role: 'student', department: 'Marketing', groups: ['Students'], status: 'suspended' },
  { id: 'm8', name: 'Somchai Boonmee', email: 'somchai.b@peak.ac.th', username: 'somchai.b', role: 'admin', department: 'Administration', groups: ['Administrators', 'Staff'], status: 'active' },
  { id: 'm9', name: 'Wanida Kaewkla', email: 'wanida.k@peak.ac.th', username: 'wanida.k', role: 'staff', department: 'Administration', groups: ['Staff'], status: 'active' },
  { id: 'm10', name: 'Thanakorn Jaidee', email: 'thanakorn.j@peak.ac.th', username: 'thanakorn.j', role: 'student', department: 'Physics', groups: ['Students'], status: 'inactive' },
];

export const emptyMember = (): MemberInput => ({ name: '', email: '', username: '', role: 'student', department: DEPARTMENTS[0], groups: [GROUPS[3]], status: 'active' });
export const getMember = (id: string) => MEMBERS.find((member) => member.id === id);
export const addMember = (input: MemberInput) => MEMBERS.push({ ...input, id: `m${Date.now()}` });
export const updateMember = (id: string, input: MemberInput) => {
  const index = MEMBERS.findIndex((member) => member.id === id);
  if (index !== -1) MEMBERS[index] = { ...input, id };
};
export const removeMember = (id: string) => {
  const index = MEMBERS.findIndex((member) => member.id === id);
  if (index !== -1) MEMBERS.splice(index, 1);
};
