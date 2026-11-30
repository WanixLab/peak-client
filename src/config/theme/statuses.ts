import type { SvgIconComponent } from '@mui/icons-material';
import CheckCircleIcon from '@mui/icons-material/CheckCircleOutlined';
import TaskAltIcon from '@mui/icons-material/TaskAltOutlined';
import PublicIcon from '@mui/icons-material/PublicOutlined';
import SendIcon from '@mui/icons-material/SendOutlined';
import EditNoteIcon from '@mui/icons-material/EditNote';
import ScheduleIcon from '@mui/icons-material/ScheduleOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircleOutlineOutlined';
import BlockIcon from '@mui/icons-material/BlockOutlined';
import DraftsIcon from '@mui/icons-material/DraftsOutlined';
import LockIcon from '@mui/icons-material/LockOutlined';
import ArchiveIcon from '@mui/icons-material/Inventory2Outlined';
import ErrorIcon from '@mui/icons-material/ErrorOutlineOutlined';
import WarningIcon from '@mui/icons-material/WarningAmberOutlined';
import AccessTimeIcon from '@mui/icons-material/AccessTimeOutlined';
import HighlightOffIcon from '@mui/icons-material/HighlightOffOutlined';
import PieChartIcon from '@mui/icons-material/PieChartOutlineOutlined';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOffOutlined';
import UpdateIcon from '@mui/icons-material/UpdateOutlined';
import SearchIcon from '@mui/icons-material/SearchOutlined';
import HelpIcon from '@mui/icons-material/HelpOutlineOutlined';
import MarkEmailUnreadIcon from '@mui/icons-material/MarkEmailUnreadOutlined';
import DraftsReadIcon from '@mui/icons-material/MarkEmailReadOutlined';

/**
 * สถานะกลางของระบบ: คำที่แสดง, สี และ icon ของทุกสถานะอยู่ที่ไฟล์นี้ไฟล์เดียว
 * chip, กราฟ, KPI, legend, แถบสถานะ ต้องดึงจากที่นี่ ห้ามเขียน hex, ACCENT.xxx หรือ icon ตรง ๆ ที่หน้าเพจ
 *
 * มีสามชั้น
 * 1. `STATUS_TONES` โทนสีตามความหมาย แต่ละโทนมีความหมายเดียว มีค่าโหมดสว่างและโหมดมืด
 * 2. `STATUS`       สถานะแต่ละตัว { label, tone, color, icon } สถานะที่ความหมายเดียวกันใช้ตัวเดียวกัน
 * 3. `STATUS_META`  จับ code ของแต่ละโดเมนเข้ากับสถานะใน `STATUS`
 *
 * `label` เป็นคำเริ่มต้น หน้าไหนต้องการคำอื่นเขียนทับได้
 *   const meta = { ...STATUS_META.status.IN_PROGRESS, label: 'กำลังประเมิน' };
 *
 * กฎความหมาย (ผู้ใช้จำชุดเดียวแล้วอ่านได้ทุกหน้า)
 *   success    เขียว       เสร็จ, ส่งแล้ว, ผ่าน, ใช้งานอยู่, เผยแพร่แล้ว
 *   active     ฟ้า         กำลังดำเนินการ, กำลังประเมิน, เปิดอยู่
 *   scheduled  ม่วงอ่อน    ตั้งเวลาไว้, ยังไม่เปิด
 *   warning    เหลือง      ใกล้ครบกำหนด, ต้องจับตา, รอข้อมูลเพิ่ม
 *   danger     แดง         เลยกำหนด, ไม่ผ่าน
 *   pending    เทาอ่อน     ยังไม่เริ่ม, รอ, ยังไม่มีข้อมูล
 *   closed     เทาเข้ม     ปิดแล้ว, ปิดใช้งาน, ฉบับร่าง, เก็บถาวร
 */
export const STATUS_TONES = {
  success: { light: '#10B981', dark: '#34D399' },
  active: { light: '#3B82F6', dark: '#60A5FA' },
  scheduled: { light: '#8B5CF6', dark: '#A78BFA' },
  warning: { light: '#F59E0B', dark: '#FBBF24' },
  danger: { light: '#EF4444', dark: '#F87171' },
  pending: { light: '#94A3B8', dark: '#64748B' },
  closed: { light: '#475569', dark: '#94A3B8' },
} as const;

export type StatusTone = keyof typeof STATUS_TONES;
export type ColorMode = 'light' | 'dark';

/** โทนทั้งหมดของโหมดนั้น ๆ เช่น `statusTones('dark').success` สำหรับกราฟที่ต้องสลับตามธีม */
export function statusTones(mode: ColorMode = 'light'): Record<StatusTone, string> {
  return Object.fromEntries(
    Object.entries(STATUS_TONES).map(([tone, value]) => [tone, value[mode]]),
  ) as Record<StatusTone, string>;
}

const T = statusTones('light');

export interface StatusMeta {
  /** คำเริ่มต้น หน้าที่ใช้เขียนทับได้ */
  label: string;
  tone: StatusTone;
  /** สีโหมดสว่าง (Chip ปรับความเข้มให้เองในโหมดมืด) */
  color: string;
  icon: SvgIconComponent;
}

const s = (label: string, tone: StatusTone, icon: SvgIconComponent): StatusMeta => ({
  label,
  tone,
  color: T[tone],
  icon,
});

/** สถานะทั้งหมด หนึ่งความหมายหนึ่งตัว */
export const STATUS = {
  ACTIVE: s('ใช้งานอยู่', 'success', CheckCircleIcon),
  PUBLISHED: s('เผยแพร่แล้ว', 'success', PublicIcon),
  SUBMITTED: s('ส่งแล้ว', 'success', SendIcon),
  COMPLETED: s('เสร็จสิ้น', 'success', TaskAltIcon),
  IN_PROGRESS: s('กำลังดำเนินการ', 'active', EditNoteIcon),
  SCHEDULED: s('ตั้งเวลาไว้', 'scheduled', ScheduleIcon),
  PENDING: s('ยังไม่เริ่ม', 'pending', RadioButtonUncheckedIcon),
  NONE: s('ไม่มีข้อมูล', 'pending', RemoveCircleIcon),
  INACTIVE: s('ปิดใช้งาน', 'closed', BlockIcon),
  DRAFT: s('ฉบับร่าง', 'closed', DraftsIcon),
  CLOSED: s('ปิดแล้ว', 'closed', LockIcon),
  ARCHIVED: s('เก็บถาวร', 'closed', ArchiveIcon),
  HIDDEN: s('ซ่อน', 'closed', VisibilityOffIcon),
  OVERDUE: s('เลยกำหนด', 'danger', ErrorIcon),
  DUE_SOON: s('ใกล้ครบกำหนด', 'warning', WarningIcon),
  ON_TRACK: s('ยังมีเวลา', 'active', AccessTimeIcon),
  PASSED: s('ผ่าน', 'success', CheckCircleIcon),
  FAILED: s('ไม่ผ่าน', 'danger', HighlightOffIcon),
  PARTIAL: s('บางส่วน', 'active', PieChartIcon),
  ACCEPTED: s('ยินยอม', 'success', CheckCircleIcon),
  DECLINED: s('ไม่ยินยอม', 'danger', HighlightOffIcon),
  OUTDATED: s('รอยืนยันเวอร์ชันใหม่', 'warning', UpdateIcon),
  REVIEWING: s('กำลังตรวจสอบ', 'active', SearchIcon),
  WAITING_INFO: s('รอข้อมูลเพิ่ม', 'warning', HelpIcon),
  RESOLVED: s('แก้ไขแล้ว', 'success', TaskAltIcon),
  UNREAD: s('ยังไม่ได้อ่าน', 'active', MarkEmailUnreadIcon),
  READ: s('อ่านแล้ว', 'pending', DraftsReadIcon),
} as const satisfies Record<string, StatusMeta>;

/** code ของแต่ละโดเมน → สถานะใน `STATUS` */
export const STATUS_META = {
  /** วงจรชีวิตของข้อมูล (ใช้ร่วมกันทุกโมดูล) */
  status: {
    ACTIVE: STATUS.ACTIVE,
    PUBLISHED: STATUS.PUBLISHED,
    SUBMITTED: STATUS.SUBMITTED,
    COMPLETED: STATUS.COMPLETED,
    IN_PROGRESS: STATUS.IN_PROGRESS,
    SCHEDULED: STATUS.SCHEDULED,
    PENDING: STATUS.PENDING,
    NONE: STATUS.NONE,
    INACTIVE: STATUS.INACTIVE,
    DRAFT: STATUS.DRAFT,
    CLOSED: STATUS.CLOSED,
    ARCHIVED: STATUS.ARCHIVED,
  },
  /** กำหนดส่ง */
  deadline: {
    OVERDUE: STATUS.OVERDUE,
    DUE_SOON: STATUS.DUE_SOON, // ครบกำหนดใน 7 วัน
    ON_TRACK: STATUS.ON_TRACK,
  },
  /** ผลการประเมิน */
  result: {
    PASSED: STATUS.PASSED,
    FAILED: STATUS.FAILED,
    COMPLETED: STATUS.COMPLETED,
    PARTIAL: STATUS.PARTIAL,
    PENDING: STATUS.PENDING,
  },
  /** ผลคะแนนและการติดตามในหน้ารายละเอียดการมอบหมาย */
  assignmentResult: {
    pending: { ...STATUS.PENDING, label: 'รอผล' },
    calculating: { ...STATUS.IN_PROGRESS, label: 'กำลังคิดผล' },
    scored: { ...STATUS.COMPLETED, label: 'มีผลแล้ว' },
    passed: STATUS.PASSED,
    failed: STATUS.FAILED,
  },
  assignmentTask: {
    pending: STATUS.PENDING,
    draft: { ...STATUS.IN_PROGRESS, label: 'มีร่าง' },
    submitted: STATUS.SUBMITTED,
    resubmitting: { ...STATUS.IN_PROGRESS, label: 'กำลังแก้ไข' },
  },
  assignmentStage: {
    open: { ...STATUS.IN_PROGRESS, label: 'เปิดรับการประเมิน' },
    closed: { ...STATUS.CLOSED, label: 'ปิดรับการประเมินแล้ว รอประกาศผล' },
    released: { ...STATUS.PUBLISHED, label: 'ประกาศผลแล้ว' },
  },
  /** ความยินยอม (PDPA) */
  consent: {
    PUBLISHED: STATUS.PUBLISHED, // ผู้ใช้ถูกถามหัวข้อนี้
    HIDDEN: STATUS.HIDDEN, // ยังไม่ถามผู้ใช้
    ACCEPTED: STATUS.ACCEPTED,
    DECLINED: STATUS.DECLINED,
    OUTDATED: STATUS.OUTDATED, // ตอบเวอร์ชันเก่า
  },
  /** คำร้องในศูนย์ช่วยเหลือ */
  ticket: {
    REVIEWING: STATUS.REVIEWING,
    WAITING_INFO: STATUS.WAITING_INFO,
    RESOLVED: STATUS.RESOLVED,
  },
  /** การแจ้งเตือน */
  notification: {
    UNREAD: STATUS.UNREAD,
    READ: STATUS.READ,
  },
  /** การประเมินของฉัน (my-evaluations) */
  evaluation: {
    pending: STATUS.PENDING,
    draft: { ...STATUS.IN_PROGRESS, label: 'กำลังประเมิน' },
    submitted: STATUS.SUBMITTED,
  },
} as const satisfies Record<string, Record<string, StatusMeta>>;

type Meta = typeof STATUS_META;

/** สีอย่างเดียว ดึงมาจาก `STATUS_META` เช่น `STATUS_COLORS.status.SUBMITTED` */
export const STATUS_COLORS = Object.fromEntries(
  Object.entries(STATUS_META).map(([domain, codes]) => [
    domain,
    Object.fromEntries(Object.entries(codes).map(([code, meta]) => [code, meta.color])),
  ]),
) as { [D in keyof Meta]: { [C in keyof Meta[D]]: string } };

export type StatusCode = keyof Meta['status'];

/** สถานะจาก code (ไม่สนตัวพิมพ์), code ที่ไม่รู้จักได้ PENDING */
export function statusMeta(code?: string | null): StatusMeta {
  const key = (code ?? '').trim().toUpperCase() as StatusCode;
  return STATUS_META.status[key] ?? STATUS.PENDING;
}

/** สีสถานะจาก code (ไม่สนตัวพิมพ์), code ที่ไม่รู้จักได้สีของ pending */
export function statusColor(code?: string | null): string {
  return statusMeta(code).color;
}

/** เปิด/ปิด แบบ boolean */
export function activeColor(active: boolean): string {
  return active ? STATUS.ACTIVE.color : STATUS.INACTIVE.color;
}
