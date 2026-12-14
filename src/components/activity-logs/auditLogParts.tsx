'use client';

import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ErrorOutlineIcon from '@mui/icons-material/CancelOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import RestoreOutlinedIcon from '@mui/icons-material/RestoreOutlined';
import SmartToyOutlinedIcon from '@mui/icons-material/SmartToyOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import Chip from '@/components/common/Chip';
import UserAvatar from '@/components/common/UserAvatar';
import type { AuditLogDto, AuditResult } from '@/models';
import { ACCENT } from '@/theme/accents';
import { userTypeColor } from '@/theme/userTypeColors';

type ActionMeta = { label: string; color: string; icon: SvgIconComponent };

export const ACTION_META: Record<string, ActionMeta> = {
  CREATE: { label: 'สร้าง', color: ACCENT.green, icon: AddCircleOutlineIcon },
  UPDATE: { label: 'แก้ไข', color: ACCENT.blue, icon: EditOutlinedIcon },
  DELETE: { label: 'ลบ', color: ACCENT.red, icon: DeleteOutlineIcon },
  RESTORE: { label: 'กู้คืน', color: ACCENT.amber, icon: RestoreOutlinedIcon },
  READ: { label: 'ดูข้อมูล', color: ACCENT.cyan, icon: VisibilityOutlinedIcon },
  EXPORT: { label: 'ส่งออก', color: ACCENT.indigo, icon: FileDownloadOutlinedIcon },
  LOGIN: { label: 'เข้าสู่ระบบ', color: ACCENT.teal, icon: LoginOutlinedIcon },
  LOGOUT: { label: 'ออกจากระบบ', color: ACCENT.slate, icon: LogoutOutlinedIcon },
};

export const actionMeta = (action: string): ActionMeta =>
  ACTION_META[action] ?? { label: action, color: ACCENT.slate, icon: HistoryOutlinedIcon };

/**
 * ผลลัพธ์ 3 ระดับ
 * - เตือน = ระบบปฏิเสธเพราะข้อมูลหรือสิทธิ์ของผู้ใช้ (เช่น กรอกไม่ครบ ข้อมูลซ้ำ รหัสผ่านผิด)
 * - ล้มเหลว = ระบบขัดข้องเอง
 */
export const RESULT_META: Record<AuditResult, { label: string; hint: string; color: string; icon: SvgIconComponent }> = {
  SUCCESS: { label: 'สำเร็จ', hint: 'ดำเนินการเรียบร้อย', color: ACCENT.green, icon: CheckCircleOutlineIcon },
  WARNING: {
    label: 'เตือน',
    hint: 'ถูกปฏิเสธจากข้อมูลหรือสิทธิ์ของผู้ใช้',
    color: ACCENT.amber,
    icon: ReportProblemOutlinedIcon,
  },
  FAILED: { label: 'ล้มเหลว', hint: 'ระบบขัดข้อง ควรตรวจสอบ', color: ACCENT.red, icon: ErrorOutlineIcon },
};

export const resultOf = (log: AuditLogDto): AuditResult => log.result ?? (log.status ? 'SUCCESS' : 'FAILED');

export const SOURCE_LABELS: Record<string, string> = {
  WEB: 'เว็บไซต์',
  API: 'API',
  SYSTEM: 'ระบบภายใน',
};

export function formatDateTime(value: string): string {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}:\d{2})/);
  if (match) return `${match[1]} ${match[2]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('th-TH-u-ca-gregory', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).format(date);
}

export function relativeTime(value: string): string {
  // เวลาจาก API เป็นเวลาไทยที่ลงท้าย Z จึงตัด Z ก่อนเทียบกับเวลาปัจจุบัน
  const date = new Date(value.replace(/Z$/, ''));
  if (Number.isNaN(date.getTime())) return '';
  const diff = Math.round((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return 'เมื่อสักครู่';
  if (diff < 3600) return `${Math.floor(diff / 60)} นาทีที่แล้ว`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ชั่วโมงที่แล้ว`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)} วันที่แล้ว`;
  return '';
}

export function ResultChip({ log, testId }: { log: AuditLogDto; testId?: string }) {
  const meta = RESULT_META[resultOf(log)];
  return <Chip size="sm" variant="plain" color={meta.color} icon={meta.icon} label={meta.label} testId={testId} />;
}

export function ActionIcon({ action, size = 36 }: { action: string; size?: number }) {
  const meta = actionMeta(action);
  const Icon = meta.icon;
  return (
    <Box
      sx={{
        width: size, height: size, flexShrink: 0, borderRadius: 1.25,
        display: 'grid', placeItems: 'center',
        color: meta.color, bgcolor: alpha(meta.color, 0.1),
      }}
    >
      <Icon sx={{ fontSize: size * 0.55 }} />
    </Box>
  );
}

/** ผู้ดำเนินการ: รูป/ตัวอักษรย่อ สีตามประเภทผู้ใช้ (เหมือนหน้าจัดการผู้ใช้) */
export function ActorAvatar({ log, size = 36 }: { log: AuditLogDto; size?: number }) {
  if (log.actor_type === 'SYSTEM' || !log.actor_name) {
    return (
      <UserAvatar size={size} color={ACCENT.slate}><SmartToyOutlinedIcon sx={{ fontSize: size * 0.55 }} /></UserAvatar>
    );
  }
  return (
    <UserAvatar name={log.actor_name} src={log.actor_user?.profile_url} color={userTypeColor(log.actor_user?.user_type_code)} size={size} />
  );
}

export function actorTypeLabel(log: AuditLogDto): string {
  if (log.actor_type === 'SYSTEM') return 'ระบบอัตโนมัติ';
  return log.actor_user?.user_type_name ?? 'ผู้ใช้งาน';
}
