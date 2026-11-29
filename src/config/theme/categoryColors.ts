import { ACCENT } from '@/theme/accents';
import evaluationTypesConfig from '../domain/evaluationTypes.config.json';
import type { SvgIconComponent } from '@mui/icons-material';
import PersonIcon from '@mui/icons-material/PersonOutlined';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import Diversity3Icon from '@mui/icons-material/Diversity3Outlined';
import GroupOffIcon from '@mui/icons-material/GroupOffOutlined';
import HelpIcon from '@mui/icons-material/HelpOutlineOutlined';
import SupervisorIcon from '@mui/icons-material/SupervisorAccountOutlined';
import StarIcon from '@mui/icons-material/StarOutlineRounded';
import AssignmentIcon from '@mui/icons-material/AssignmentOutlined';
import TaskAltIcon from '@mui/icons-material/TaskAltOutlined';
import CampaignIcon from '@mui/icons-material/CampaignOutlined';
import RateReviewIcon from '@mui/icons-material/RateReviewOutlined';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActiveOutlined';
import SecurityIcon from '@mui/icons-material/SecurityOutlined';
import PriorityHighIcon from '@mui/icons-material/PriorityHighRounded';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import GavelIcon from '@mui/icons-material/GavelOutlined';

/**
 * สีของ "หมวดหมู่" ที่ไม่ใช่สถานะ (ประเภทผู้ใช้, รูปแบบการประเมิน, ข้อมูลทั่วไป)
 * ห้ามใช้โทนสถานะกับหมวดหมู่เหล่านี้ เพื่อไม่ให้ผู้ใช้อ่านเป็นสถานะ
 */
export const CATEGORY_COLORS = {
  /** ประเภทผู้ใช้ (user_type.code) */
  userType: {
    STUDENT: ACCENT.blue,
    TEACHER: ACCENT.violet,
    STAFF: ACCENT.cyan,
    ADMIN: ACCENT.pink,
    ADVISOR: ACCENT.amber,
    SYSTEM_MANAGER: ACCENT.teal,
    SYSTEM: ACCENT.slate,
  },

  /** ประเภทการประเมิน, ค่าจริงอยู่ใน evaluationTypes.config.json */
  evaluationType: {
    SELF: evaluationTypesConfig.SELF.color,
    PEER: evaluationTypesConfig.PEER.color,
    ADVISOR: evaluationTypesConfig.ADVISOR.color,
    COMMITTEE: evaluationTypesConfig.COMMITTEE.color,
  },

  /** รูปแบบการประเมินของวิชา */
  evaluationMode: {
    individual: ACCENT.blue,
    group: ACCENT.violet,
    both: ACCENT.cyan,
  },

  /** การแชร์แบบฟอร์ม */
  visibility: {
    PRIVATE: ACCENT.slate,
    SHARED: ACCENT.teal,
  },

  /** ความจำเป็นของหัวข้อความยินยอม */
  consentRequirement: {
    REQUIRED: ACCENT.violet, // จำเป็นต่อการใช้งาน
    OPTIONAL: ACCENT.cyan, // เลือกได้
  },

  /** ประเภทการแจ้งเตือน */
  notificationCategory: {
    assignment: ACCENT.blue,
    evaluation: ACCENT.violet,
    result: ACCENT.teal,
    comment: ACCENT.cyan,
    system: ACCENT.indigo,
    security: ACCENT.pink,
  },

  /** Chip ข้อมูลทั่วไปที่ไม่ใช่สถานะ */
  info: {
    CODE: ACCENT.blue, // รหัสวิชา
    TAG: ACCENT.blue, // แท็ก
    MORE: ACCENT.slate, // +N ที่เหลือ
    TEMPLATE: ACCENT.indigo, // แม่แบบ
    VERSION: ACCENT.violet, // เลขเวอร์ชัน
    COUNT: ACCENT.violet, // จำนวน (กลุ่ม, หัวข้อ ฯลฯ)
    SCORE_METHOD: ACCENT.cyan, // วิธีคำนวณคะแนน
    COURSE_COUNT: ACCENT.cyan, // จำนวนวิชา
    EMPTY: ACCENT.gray, // ยังไม่มี...
    HIGHLIGHT: ACCENT.violet, // ตัวเลือก/ข้อมูลหลักของหน้า
    NEW: ACCENT.amber, // รายการใหม่ (เช่น ทีมที่จะสร้างใหม่ตอน import)
    IMPORTANT: ACCENT.red, // รายการสำคัญ (เช่น การแจ้งเตือนสำคัญ)
  },
} as const;

/** icon ของหมวดหมู่ ใช้คู่กับ CATEGORY_COLORS */
export const CATEGORY_ICONS = {
  /** ประเภทการประเมิน (สีอยู่ใน CATEGORY_COLORS.evaluationType) */
  evaluationType: {
    SELF: PersonIcon,
    PEER: Diversity3Icon,
    ADVISOR: SchoolIcon,
    COMMITTEE: GavelIcon,
  },
  /** บทบาทในกลุ่ม (สี/ชื่ออยู่ใน groupRoles.config.json) */
  groupRole: {
    ADVISOR: SupervisorIcon,
    LEADER: StarIcon,
    MEMBER: PersonIcon,
  },
  /** รูปแบบการประเมินของวิชา */
  evaluationMode: {
    individual: PersonIcon,
    group: GroupsIcon,
    both: Diversity3Icon,
    UNKNOWN: HelpIcon,
  },
  /** ประเภทการแจ้งเตือน */
  notificationCategory: {
    assignment: AssignmentIcon,
    evaluation: TaskAltIcon,
    result: CampaignIcon,
    comment: RateReviewIcon,
    system: NotificationsActiveIcon,
    security: SecurityIcon,
  },
  /** ป้ายข้อมูลทั่วไป */
  info: {
    IMPORTANT: PriorityHighIcon,
  },
  /** สังกัดกลุ่มของนักศึกษา */
  groupMembership: {
    HAS_GROUP: GroupsIcon,
    NO_GROUP: GroupOffIcon,
  },
} as const satisfies Record<string, Record<string, SvgIconComponent>>;

/** icon ของบทบาทในกลุ่ม — code ที่ไม่รู้จักใช้ icon ของสมาชิก */
export const groupRoleIcon = (code: string | null | undefined): SvgIconComponent =>
  CATEGORY_ICONS.groupRole[(code ?? '').toUpperCase() as keyof typeof CATEGORY_ICONS.groupRole] ?? CATEGORY_ICONS.groupRole.MEMBER;

/** icon ของประเภทการประเมิน (self/peer/advisor/committee ไม่สนตัวพิมพ์) */
export const evaluationTypeIcon = (code: string | null | undefined): SvgIconComponent | undefined =>
  CATEGORY_ICONS.evaluationType[(code ?? '').toUpperCase() as keyof typeof CATEGORY_ICONS.evaluationType];
