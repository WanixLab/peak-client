import type { SvgIconComponent } from '@mui/icons-material';
import GroupsIcon from '@mui/icons-material/Groups';
import PeopleIcon from '@mui/icons-material/People';
import RateReviewIcon from '@mui/icons-material/RateReview';
import GradeIcon from '@mui/icons-material/Grade';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import BuildIcon from '@mui/icons-material/Build';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import AccountTreeIcon from '@mui/icons-material/AccountTree';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import HistoryIcon from '@mui/icons-material/History';
import ScoreIcon from '@mui/icons-material/Score';
import AssignmentIndIcon from '@mui/icons-material/AssignmentInd';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import DashboardIcon from '@mui/icons-material/Dashboard';
import SchoolIcon from '@mui/icons-material/School';
import Diversity3Icon from '@mui/icons-material/Diversity3';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { ACCENT } from '@/theme/accents';

/**
 * เนื้อหาหน้าแรกแบบแยกตามบทบาท (role-aware).
 *
 * ข้อความหัวเรื่อง ปุ่มหลัก และทางลัดของหน้าแรก
 * ถูกกำหนดไว้ที่นี่แยกตามบทบาท เพื่อให้การเพิ่มหรือปรับบทบาทไม่ต้องแก้ที่หน้าเพจ
 * เลย โดยมีแหล่งข้อมูลเดียว ตัวแปลงเดียว และมีค่าเริ่มต้นสำรองสำหรับบทบาทที่
 * ไม่มีชุดข้อมูลเฉพาะ
 *
 * ตัวเลขบนหน้าแรกมาจากงานประเมินจริงของผู้ใช้ (`/evaluation/my-tasks`) ไม่ได้กำหนดที่นี่
 */

/** การ์ดทางลัดที่ลิงก์ไปยังหน้าที่บทบาทปัจจุบันเข้าถึงได้ */
export interface HomeAction {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: SvgIconComponent;
  color: string;
}

/** ทุกอย่างที่หน้าแรกต้องใช้สำหรับหนึ่งบทบาท */
export interface HomeContent {
  /** ข้อความบรรยายใต้หัวเรื่องว่าบทบาทนี้ทำอะไรได้บ้าง */
  tagline: string;
  /** ปุ่มการกระทำหลักที่แสดงในส่วนหัว */
  cta: { label: string; href: string };
  actions: HomeAction[];
}

/** ข้อมูลแสดงผลของบทบาท (ป้ายชื่อ + สีเน้น) */
export interface RoleMeta {
  label: string;
  color: string;
}

// --- ชุดข้อมูลแยกตามบทบาท ----------------------------------------------------

// บทบาทหลักสามอย่างของระบบ: นักเรียน, อาจารย์, พี่เลี้ยง

const student: HomeContent = {
  tagline:
    'ดูผลการประเมินที่คุณได้รับ ทำแบบประเมินตนเองที่ค้างอยู่ให้เสร็จ และติดตามพัฒนาการของคุณในเทอมนี้',
  cta: { label: 'ดูคะแนนของฉัน', href: '/score/my-scores' },
  actions: [
    { id: 'tasks', title: 'การประเมินของฉัน', description: 'ทำแบบประเมินตนเอง', href: '/evaluation/my-evaluations', icon: AssignmentTurnedInIcon, color: ACCENT.violet },
    { id: 'scores', title: 'ดูคะแนน', description: 'ดูผลลัพธ์ของคุณ', href: '/score/my-scores', icon: ScoreIcon, color: ACCENT.green },
    { id: 'subjects', title: 'รายวิชา', description: 'ดูวิชาของคุณ', href: '/academic-data/courses', icon: MenuBookIcon, color: ACCENT.cyan },
    { id: 'notify', title: 'การแจ้งเตือน', description: 'จัดการการแจ้งเตือนของคุณ', href: '/settings/notification-settings', icon: NotificationsActiveIcon, color: ACCENT.blue },
  ],
};

const teacher: HomeContent = {
  tagline:
    'ตรวจนักเรียนที่ได้รับมอบหมาย ส่งคะแนนให้ทันกำหนด และดูแลแบบฟอร์มการประเมินให้เป็นปัจจุบัน',
  cta: { label: 'เริ่มประเมิน', href: '/evaluation/my-evaluations' },
  actions: [
    { id: 'tasks', title: 'การประเมินของฉัน', description: 'เปิดงานที่ได้รับมอบหมาย', href: '/evaluation/my-evaluations', icon: AssignmentTurnedInIcon, color: ACCENT.violet },
    { id: 'builder', title: 'สร้างแบบฟอร์ม', description: 'สร้างแบบฟอร์มการประเมิน', href: '/form-management/builder/add', icon: BuildIcon, color: ACCENT.cyan },
    { id: 'assign', title: 'การมอบหมาย', description: 'ดูว่าคุณต้องประเมินใคร', href: '/evaluation/assignment', icon: AssignmentIndIcon, color: ACCENT.blue },
    { id: 'scores', title: 'ดูคะแนน', description: 'ตรวจสอบคะแนนที่ส่งแล้ว', href: '/score/view-scores', icon: ScoreIcon, color: ACCENT.green },
  ],
};

const mentor: HomeContent = {
  tagline:
    'ดูแลน้องในความรับผิดชอบ ติดตามความคืบหน้าการประเมิน และให้คำแนะนำในจุดที่สำคัญที่สุด',
  cta: { label: 'ดูคะแนนของน้อง', href: '/score/view-scores' },
  actions: [
    { id: 'scores', title: 'ดูคะแนน', description: 'ผลของน้องและกลุ่ม', href: '/score/view-scores', icon: ScoreIcon, color: ACCENT.green },
    { id: 'assign', title: 'การมอบหมาย', description: 'ดูกลุ่มน้องของคุณ', href: '/evaluation/assignment', icon: AssignmentIndIcon, color: ACCENT.cyan },
    { id: 'history', title: 'ประวัติการประเมิน', description: 'ย้อนดูการประเมินที่ผ่านมา', href: '/evaluation/history', icon: HistoryIcon, color: ACCENT.blue },
    { id: 'export', title: 'ส่งออกรายงาน', description: 'ดาวน์โหลดสรุปผล', href: '/score/view-scores', icon: FileDownloadIcon, color: ACCENT.amber },
  ],
};

const admin: HomeContent = {
  tagline:
    'คุณมีสิทธิ์เต็มในการจัดการการประเมิน แบบฟอร์ม สมาชิก และการตั้งค่าระบบทั้งหมดขององค์กร',
  cta: { label: 'จัดการผู้ใช้งาน', href: '/permission-management/user' },
  actions: [
    { id: 'users', title: 'ผู้ใช้งาน', description: 'เพิ่ม แก้ไข และปิดการใช้งานผู้ใช้', href: '/permission-management/user', icon: PeopleIcon, color: ACCENT.violet },
    { id: 'permissions', title: 'สิทธิ์ตามกลุ่ม', description: 'กำหนดสิทธิ์การเข้าถึงของบทบาท', href: '/permission-management/group-permission', icon: AdminPanelSettingsIcon, color: ACCENT.blue },
    { id: 'builder', title: 'สร้างแบบฟอร์ม', description: 'สร้างแบบฟอร์มการประเมิน', href: '/form-management/builder/add', icon: BuildIcon, color: ACCENT.cyan },
    { id: 'audit', title: 'บันทึกการใช้งาน', description: 'ตรวจสอบกิจกรรมของระบบ', href: '/activity-logs/audit-log', icon: FactCheckIcon, color: ACCENT.green },
    { id: 'org', title: 'โครงสร้างองค์กร', description: 'จัดการโครงสร้าง', href: '/academic-data/organization', icon: AccountTreeIcon, color: ACCENT.amber },
    { id: 'export', title: 'ส่งออกรายงาน', description: 'ดาวน์โหลดรายงานคะแนน', href: '/score/view-scores', icon: FileDownloadIcon, color: ACCENT.pink },
  ],
};

const evaluator: HomeContent = {
  tagline: 'ตรวจการประเมินที่ได้รับมอบหมาย และส่งคะแนนให้ทันกำหนดของแต่ละงาน',
  cta: { label: 'เริ่มประเมิน', href: '/evaluation/my-evaluations' },
  actions: [
    { id: 'tasks', title: 'การประเมินของฉัน', description: 'เปิดงานที่ได้รับมอบหมาย', href: '/evaluation/my-evaluations', icon: AssignmentTurnedInIcon, color: ACCENT.violet },
    { id: 'history', title: 'ประวัติการประเมิน', description: 'ย้อนดูการประเมินที่ผ่านมา', href: '/evaluation/history', icon: HistoryIcon, color: ACCENT.blue },
    { id: 'assign', title: 'การมอบหมาย', description: 'ดูว่าคุณต้องประเมินใคร', href: '/evaluation/assignment', icon: AssignmentIndIcon, color: ACCENT.cyan },
    { id: 'scores', title: 'ดูคะแนน', description: 'ตรวจสอบคะแนนที่ส่งแล้ว', href: '/score/view-scores', icon: ScoreIcon, color: ACCENT.green },
  ],
};

const evaluatee: HomeContent = {
  tagline: 'ติดตามผลการประเมินที่คุณได้รับ และทำแบบประเมินตนเองที่ค้างอยู่ให้เสร็จ',
  cta: { label: 'ดูคะแนนของฉัน', href: '/score/my-scores' },
  actions: [
    { id: 'scores', title: 'ดูคะแนน', description: 'ดูผลลัพธ์ของคุณ', href: '/score/my-scores', icon: ScoreIcon, color: ACCENT.green },
    { id: 'tasks', title: 'การประเมินของฉัน', description: 'ทำแบบประเมินตนเอง', href: '/evaluation/my-evaluations', icon: AssignmentTurnedInIcon, color: ACCENT.violet },
    { id: 'subjects', title: 'รายวิชา', description: 'ดูวิชาของคุณ', href: '/academic-data/courses', icon: MenuBookIcon, color: ACCENT.cyan },
    { id: 'notify', title: 'การแจ้งเตือน', description: 'จัดการการแจ้งเตือนของคุณ', href: '/settings/notification-settings', icon: NotificationsActiveIcon, color: ACCENT.blue },
  ],
};

const manager: HomeContent = {
  tagline: 'ติดตามความคืบหน้าการประเมินของทีม และดูผลลัพธ์ระดับหน่วยงาน',
  cta: { label: 'ดูคะแนนของทีม', href: '/score/view-scores' },
  actions: [
    { id: 'scores', title: 'ดูคะแนน', description: 'ผลของทีมและรายบุคคล', href: '/score/view-scores', icon: ScoreIcon, color: ACCENT.green },
    { id: 'export', title: 'ส่งออกรายงาน', description: 'ดาวน์โหลดสรุปผล', href: '/score/view-scores', icon: FileDownloadIcon, color: ACCENT.amber },
    { id: 'assign', title: 'การมอบหมาย', description: 'มอบหมายผู้ประเมิน', href: '/evaluation/assignment', icon: AssignmentIndIcon, color: ACCENT.cyan },
    { id: 'org', title: 'โครงสร้างองค์กร', description: 'ดูโครงสร้างทีม', href: '/academic-data/organization', icon: AccountTreeIcon, color: ACCENT.violet },
  ],
};

/** เนื้อหาทั่วไปสำหรับบทบาทที่ไม่มีชุดข้อมูลเฉพาะ */
const fallback: HomeContent = {
  tagline: 'ยินดีต้อนรับสู่ PEAK นี่คือภาพรวมสั้น ๆ เพื่อช่วยให้คุณเริ่มต้นใช้งาน',
  cta: { label: 'เปิดแดชบอร์ด', href: '/dashboard' },
  actions: [
    { id: 'dashboard', title: 'แดชบอร์ด', description: 'ดูภาพรวมของคุณ', href: '/dashboard', icon: DashboardIcon, color: ACCENT.violet },
    { id: 'tasks', title: 'การประเมินของฉัน', description: 'เปิดงานของคุณ', href: '/evaluation/my-evaluations', icon: AssignmentTurnedInIcon, color: ACCENT.blue },
    { id: 'scores', title: 'ดูคะแนน', description: 'ตรวจสอบผลลัพธ์', href: '/score/view-scores', icon: ScoreIcon, color: ACCENT.green },
    { id: 'notify', title: 'การแจ้งเตือน', description: 'จัดการการแจ้งเตือนของคุณ', href: '/settings/notification-settings', icon: NotificationsActiveIcon, color: ACCENT.amber },
  ],
};

// --- ตัวแปลง (Resolvers) -----------------------------------------------------

const contentByRole: Record<string, HomeContent> = {
  student,
  teacher,
  mentor,
  admin,
  evaluator,
  evaluatee,
  manager,
};

const roleMeta: Record<string, RoleMeta> = {
  student: { label: 'นักเรียน', color: ACCENT.violet },
  teacher: { label: 'อาจารย์', color: ACCENT.blue },
  mentor: { label: 'พี่เลี้ยง', color: ACCENT.cyan },
  admin: { label: 'ผู้ดูแลระบบ', color: ACCENT.pink },
  evaluator: { label: 'ผู้ประเมิน', color: ACCENT.blue },
  evaluatee: { label: 'ผู้ถูกประเมิน', color: ACCENT.green },
  manager: { label: 'ผู้จัดการ', color: ACCENT.amber },
};

/** ไอคอนที่แสดงบนชิป/อวาตาร์ของบทบาทในส่วนหัว */
const roleIcon: Record<string, SvgIconComponent> = {
  student: SchoolIcon,
  teacher: MenuBookIcon,
  mentor: Diversity3Icon,
  admin: AdminPanelSettingsIcon,
  evaluator: RateReviewIcon,
  evaluatee: GradeIcon,
  manager: GroupsIcon,
};

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** คืนค่าเนื้อหาหน้าแรกของบทบาท โดยใช้ค่าสำรองแบบทั่วไปเมื่อไม่พบ */
export function getHomeContent(role?: string): HomeContent {
  return (role && contentByRole[role]) || fallback;
}

/** คืนค่าป้ายชื่อและสีเน้นของบทบาท (สร้างป้ายชื่อให้เองหากไม่รู้จัก) */
export function getRoleMeta(role?: string): RoleMeta {
  if (role && roleMeta[role]) return roleMeta[role];
  return { label: role ? capitalize(role) : 'สมาชิก', color: ACCENT.violet };
}

/** คืนค่าไอคอนของบทบาท พร้อมค่าเริ่มต้นที่เหมาะสมสำหรับบทบาทที่ไม่รู้จัก */
export function getRoleIcon(role?: string): SvgIconComponent {
  return (role && roleIcon[role]) || VerifiedUserIcon;
}
