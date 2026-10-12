import type { Group, OrgUnit, Student, Subject } from '@/data/academicData';

export interface StudentAccount {
  id: string;
  username: string;
  email: string;
  name: string;
  profileUrl: string;
  permissionGroupIds: string[];
  status: 'ACTIVE' | 'INACTIVE';
  mustChangePassword: boolean;
}
export interface StudentPermissionGroup { id: string; name: string }
export interface StudentImportCatalog {
  students: Student[];
  accounts: StudentAccount[];
  permissionGroups: StudentPermissionGroup[];
  organization: OrgUnit[];
  groups: Group[];
  subjects: Subject[];
}
export interface StudentImportRow {
  rowNumber: number;
  code: string;
  name: string;
  email: string;
  username: string;
  departmentId: string;
  enrollYear: string;
  permissionNames: string;
  /** ชื่อทีมตามชีต “รหัสอ้างอิง” หลายทีมคั่นด้วย | */
  teamNames: string;
  role: string;
  position: string;
}
export interface StudentImportPlan extends StudentImportRow {
  errors: string[];
  studentId?: string;
  accountId?: string;
  permissionGroupIds: string[];
  groupIds: string[];
  action: 'create' | 'update';
}
