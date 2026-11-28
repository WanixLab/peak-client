import type { SvgIconComponent } from '@mui/icons-material';
import AssignmentIndOutlinedIcon from '@mui/icons-material/AssignmentIndOutlined';
import AlarmOutlinedIcon from '@mui/icons-material/AlarmOutlined';
import MoreTimeOutlinedIcon from '@mui/icons-material/MoreTimeOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import { ACCENT } from '@/theme/accents';

/** ชนิดการแจ้งเตือน ตรงกับ NOTIFICATION_TYPE ใน peak-server (notification.catalog.ts) */
export type NotificationEventType =
  | 'ASSIGNMENT_ASSIGNED'
  | 'DUE_REMINDER'
  | 'EXTENSION_GRANTED'
  | 'RESUBMIT_ALLOWED'
  | 'RESULTS_RELEASED';

export type NotificationChannel = 'inApp' | 'email';

export interface NotificationEventMeta {
  type: NotificationEventType;
  label: string;
  description: string;
  /** ผู้ที่ได้รับการแจ้งเตือนนี้ */
  audience: string;
  icon: SvgIconComponent;
  color: string;
}

export const NOTIFICATION_EVENTS: NotificationEventMeta[] = [
  {
    type: 'ASSIGNMENT_ASSIGNED',
    label: 'มอบหมายงานประเมินใหม่',
    description: 'เมื่อมีการมอบหมายแบบประเมินให้ผู้ประเมิน',
    audience: 'ผู้ประเมิน',
    icon: AssignmentIndOutlinedIcon,
    color: ACCENT.blue,
  },
  {
    type: 'DUE_REMINDER',
    label: 'เตือนก่อนครบกำหนด',
    description: 'เตือนผู้ที่ยังประเมินไม่ครบก่อนถึงวันครบกำหนด',
    audience: 'ผู้ประเมินที่ยังไม่ส่ง',
    icon: AlarmOutlinedIcon,
    color: ACCENT.amber,
  },
  {
    type: 'EXTENSION_GRANTED',
    label: 'ขยายเวลาการประเมิน',
    description: 'เมื่อผู้ดูแลขยายวันครบกำหนดของงานประเมิน',
    audience: 'ผู้ประเมิน',
    icon: MoreTimeOutlinedIcon,
    color: ACCENT.teal,
  },
  {
    type: 'RESUBMIT_ALLOWED',
    label: 'เปิดให้แก้ไขการประเมิน',
    description: 'เมื่อเปิดให้แก้ไขการประเมินที่ส่งแล้วอีกครั้ง',
    audience: 'ผู้ประเมิน',
    icon: EditNoteOutlinedIcon,
    color: ACCENT.violet,
  },
  {
    type: 'RESULTS_RELEASED',
    label: 'ประกาศผลคะแนน',
    description: 'เมื่อประกาศผลการประเมินให้ผู้ถูกประเมินดู',
    audience: 'ผู้ถูกประเมิน',
    icon: CampaignOutlinedIcon,
    color: ACCENT.green,
  },
];

export const CHANNEL_LABEL: Record<NotificationChannel, string> = {
  inApp: 'ในระบบ',
  email: 'อีเมล',
};
