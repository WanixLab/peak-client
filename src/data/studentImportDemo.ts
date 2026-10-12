import type { StudentAccount, StudentPermissionGroup } from '@/models/studentImport.model';

export const STUDENT_PERMISSION_GROUPS: StudentPermissionGroup[] = [
  { id: 'demo-student', name: 'นักศึกษา' },
  { id: 'demo-leader', name: 'หัวหน้าทีม' },
];
// A standalone account makes the link-existing-account scenario testable.
export const STUDENT_ACCOUNTS: StudentAccount[] = [{
  id: 'demo-existing-account', username: 'student.demo', email: 'student.demo@example.com',
  name: 'นักศึกษา บัญชีเดิม', profileUrl: '', permissionGroupIds: ['demo-student'],
  status: 'ACTIVE', mustChangePassword: false,
}];
