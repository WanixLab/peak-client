'use client';

import * as React from 'react';
import {
  Box,
  Card,
  Checkbox,
  Divider,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { SvgIconComponent } from '@mui/icons-material';
import SettingsSuggestOutlinedIcon from '@mui/icons-material/SettingsSuggestOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import SectionHeader from '@/components/common/SectionHeader';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  NOTIFICATION_EVENTS,
  type NotificationChannel,
  type NotificationEventType,
} from '@/config/notificationEvents';
import FormActionBar from '@/components/common/FormActionBar';
import { uiPx } from '@/lib/fontScale';

interface EventRule {
  enabled: boolean;
  channels: Record<NotificationChannel, boolean>;
  /** ผู้ใช้ปิดการแจ้งเตือนนี้เองไม่ได้ */
  mandatory: boolean;
}

interface SystemNotificationSettings {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  senderName: string;
  replyTo: string;
  reminderDays: number[];
  reminderTime: string;
  events: Record<NotificationEventType, EventRule>;
}

const REMINDER_DAY_OPTIONS = [7, 5, 3, 2, 1, 0];
const REMINDER_TIME_OPTIONS = ['07:00', '08:00', '09:00', '12:00', '17:00', '20:00'];
// TODO: ย้ายไปเก็บที่ peak-server เมื่อมี API ตั้งค่าการแจ้งเตือน
const STORAGE_KEY = 'peak.system-notification-settings';

const DEFAULT_SETTINGS: SystemNotificationSettings = {
  inAppEnabled: true,
  emailEnabled: true,
  senderName: 'PEAK Evaluation',
  replyTo: '',
  reminderDays: [3, 1],
  reminderTime: '08:00',
  events: {
    ASSIGNMENT_ASSIGNED: { enabled: true, channels: { inApp: true, email: true }, mandatory: true },
    DUE_REMINDER: { enabled: true, channels: { inApp: true, email: true }, mandatory: false },
    EXTENSION_GRANTED: { enabled: true, channels: { inApp: true, email: true }, mandatory: false },
    RESUBMIT_ALLOWED: { enabled: true, channels: { inApp: true, email: false }, mandatory: false },
    RESULTS_RELEASED: { enabled: true, channels: { inApp: true, email: true }, mandatory: false },
  },
};

function loadSettings(): SystemNotificationSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SystemNotificationSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed, events: { ...DEFAULT_SETTINGS.events, ...parsed.events } };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function dayLabel(day: number) {
  return day === 0 ? 'วันครบกำหนด' : `${day} วันก่อน`;
}

function ChannelRow({
  icon: Icon,
  color,
  title,
  description,
  checked,
  onChange,
  testId,
}: {
  icon: SvgIconComponent;
  color: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  testId: string;
}) {
  return (
    <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center' }}>
      <Box
        sx={{
          display: 'grid',
          placeItems: 'center',
          width: uiPx(40),
          height: uiPx(40),
          borderRadius: 1.5,
          flexShrink: 0,
          bgcolor: alpha(color, 0.1),
          color,
        }}
      >
        <Icon sx={{ fontSize: 21 }} />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
      </Box>
      <Switch checked={checked} onChange={(_, value) => onChange(value)} slotProps={{ input: { 'aria-label': title } }} data-testid={testId} />
    </Stack>
  );
}

export default function NotificationSettingsPage() {
  const [settings, setSettings] = React.useState<SystemNotificationSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = React.useState<SystemNotificationSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const initial = loadSettings();
    // Read localStorage after mount to avoid a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(initial);
    setSaved(initial);
  }, []);

  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);

  const patch = (next: Partial<SystemNotificationSettings>) => setSettings((prev) => ({ ...prev, ...next }));
  const patchEvent = (type: NotificationEventType, next: Partial<EventRule>) =>
    setSettings((prev) => ({ ...prev, events: { ...prev.events, [type]: { ...prev.events[type], ...next } } }));

  const toggleReminderDay = (day: number) =>
    patch({
      reminderDays: settings.reminderDays.includes(day)
        ? settings.reminderDays.filter((d) => d !== day)
        : [...settings.reminderDays, day].sort((a, b) => b - a),
    });

  const handleSave = async () => {
    setSaving(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSaved(settings);
      await alert.success('บันทึกแล้ว', 'บันทึกการตั้งค่าการแจ้งเตือนของระบบเรียบร้อยแล้ว');
    } catch {
      await alert.error('บันทึกไม่สำเร็จ', 'ไม่สามารถบันทึกการตั้งค่าได้ กรุณาลองใหม่');
    } finally {
      setSaving(false);
    }
  };

  const enabledCount = NOTIFICATION_EVENTS.filter((e) => settings.events[e.type].enabled).length;
  const reminderOn = settings.events.DUE_REMINDER.enabled;

  return (
    <Stack spacing={3}>
      <PageLoadingOverlay
        open={saving}
        testId="notification-settings-loading-overlay"
        title="กำลังบันทึกการตั้งค่า"
        description="กรุณารอสักครู่"
      />
      <PageHeader
        testId="notification-settings-header"
        eyebrow="ตั้งค่าระบบ"
        icon={SettingsSuggestOutlinedIcon}
        title="ตั้งค่าการแจ้งเตือนของระบบ"
        description="กำหนดช่องทาง ประเภท และรอบการเตือนที่ระบบส่งให้ผู้ใช้ทุกคน"
      />

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <Card sx={[softCard, { p: 3 }]}>
          <Stack spacing={2.5}>
            <SectionHeader title="ช่องทางการส่ง" meta="ปิดช่องทางใดแล้วจะไม่ส่งทางนั้นเลย" />
            <ChannelRow
              icon={NotificationsActiveOutlinedIcon}
              color={ACCENT.blue}
              title="แจ้งเตือนในระบบ"
              description="แสดงที่ไอคอนกระดิ่งและหน้าการแจ้งเตือน"
              checked={settings.inAppEnabled}
              onChange={(value) => patch({ inAppEnabled: value })}
              testId="notification-settings-inapp-switch"
            />
            <Divider />
            <ChannelRow
              icon={MailOutlineIcon}
              color={ACCENT.violet}
              title="อีเมล"
              description="ส่งไปยังอีเมลที่ผูกกับบัญชีผู้ใช้"
              checked={settings.emailEnabled}
              onChange={(value) => patch({ emailEnabled: value })}
              testId="notification-settings-email-switch"
            />
            <Stack spacing={2} sx={{ opacity: settings.emailEnabled ? 1 : 0.5 }}>
              <TextField
                label="ชื่อผู้ส่ง"
                size="small"
                value={settings.senderName}
                disabled={!settings.emailEnabled}
                onChange={(e) => patch({ senderName: e.target.value })}
                slotProps={{ htmlInput: { 'data-testid': 'notification-settings-sender-name-input' } }}
              />
              <TextField
                label="อีเมลสำหรับตอบกลับ"
                size="small"
                type="email"
                placeholder="ไม่ระบุ"
                value={settings.replyTo}
                disabled={!settings.emailEnabled}
                onChange={(e) => patch({ replyTo: e.target.value })}
                slotProps={{ htmlInput: { 'data-testid': 'notification-settings-reply-to-input' } }}
              />
            </Stack>
          </Stack>
        </Card>

        <Card sx={[softCard, { p: 3, opacity: reminderOn ? 1 : 0.6 }]}>
          <Stack spacing={2.5}>
            <SectionHeader title="รอบการเตือนก่อนครบกำหนด" meta={reminderOn ? undefined : 'ปิดอยู่'} />
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                ส่งเตือนเมื่อเหลือเวลา (เลือกได้หลายรอบ)
              </Typography>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                {REMINDER_DAY_OPTIONS.map((day) => {
                  const active = settings.reminderDays.includes(day);
                  return (
                    <Button
                      key={day}
                      size="sm"
                      variant={active ? 'solid' : 'outlined'}
                      color={ACCENT.amber}
                      disabled={!reminderOn}
                      onClick={() => toggleReminderDay(day)}
                      aria-pressed={active}
                      data-testid={`notification-settings-reminder-${day}`}
                    >
                      {dayLabel(day)}
                    </Button>
                  );
                })}
              </Stack>
            </Box>
            <TextField
              select
              size="small"
              label="เวลาที่ส่ง"
              value={settings.reminderTime}
              disabled={!reminderOn}
              onChange={(e) => patch({ reminderTime: e.target.value })}
              slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'notification-settings-reminder-time-select' } as React.HTMLAttributes<HTMLDivElement> } }}
            >
              {REMINDER_TIME_OPTIONS.map((time) => (
                <MenuItem key={time} value={time}>
                  {time} น.
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </Card>
      </Box>

      <Card sx={[softCard, { p: 3 }]}>
        <Stack spacing={2}>
          <SectionHeader
            title="ประเภทการแจ้งเตือน"
            meta={`เปิดใช้ ${enabledCount} จาก ${NOTIFICATION_EVENTS.length} ประเภท`}
          />
          <Typography variant="body2" color="text.secondary">
            ประเภทที่ตั้งเป็น &quot;บังคับ&quot; ผู้ใช้จะปิดเองในหน้าตั้งค่าส่วนตัวไม่ได้
          </Typography>
          <Stack divider={<Divider />}>
            {NOTIFICATION_EVENTS.map((event) => {
              const rule = settings.events[event.type];
              const Icon = event.icon;
              return (
                <Stack
                  key={event.type}
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={2}
                  sx={{ py: 2, alignItems: { md: 'center' }, opacity: rule.enabled ? 1 : 0.55 }}
                  data-testid={`notification-settings-event-${event.type}`}
                >
                  <Stack direction="row" spacing={1.75} sx={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
                    <Box
                      sx={{
                        display: 'grid',
                        placeItems: 'center',
                        width: uiPx(40),
                        height: uiPx(40),
                        borderRadius: 1.5,
                        flexShrink: 0,
                        bgcolor: alpha(event.color, 0.1),
                        color: event.color,
                      }}
                    >
                      <Icon sx={{ fontSize: 21 }} />
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 600 }}>{event.label}</Typography>
                        <Chip size="sm" variant="soft" color={ACCENT.slate} label={event.audience} />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {event.description}
                      </Typography>
                    </Box>
                  </Stack>

                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap', pl: { xs: 7, md: 0 } }}>
                    <FormControlLabel
                      label="ในระบบ"
                      disabled={!rule.enabled || !settings.inAppEnabled}
                      control={
                        <Checkbox
                          size="small"
                          checked={rule.channels.inApp && settings.inAppEnabled}
                          onChange={(_, value) => patchEvent(event.type, { channels: { ...rule.channels, inApp: value } })}
                          data-testid={`notification-settings-event-${event.type}-inapp-checkbox`}
                        />
                      }
                    />
                    <FormControlLabel
                      label="อีเมล"
                      disabled={!rule.enabled || !settings.emailEnabled}
                      control={
                        <Checkbox
                          size="small"
                          checked={rule.channels.email && settings.emailEnabled}
                          onChange={(_, value) => patchEvent(event.type, { channels: { ...rule.channels, email: value } })}
                          data-testid={`notification-settings-event-${event.type}-email-checkbox`}
                        />
                      }
                    />
                    <Tooltip title="ผู้ใช้ปิดการแจ้งเตือนนี้เองไม่ได้">
                      <FormControlLabel
                        label={
                          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                            <LockOutlinedIcon sx={{ fontSize: 16 }} />
                            <span>บังคับ</span>
                          </Stack>
                        }
                        disabled={!rule.enabled}
                        control={
                          <Checkbox
                            size="small"
                            checked={rule.mandatory}
                            onChange={(_, value) => patchEvent(event.type, { mandatory: value })}
                            data-testid={`notification-settings-event-${event.type}-mandatory-checkbox`}
                          />
                        }
                      />
                    </Tooltip>
                    <Switch
                      checked={rule.enabled}
                      onChange={(_, value) => patchEvent(event.type, { enabled: value })}
                      slotProps={{ input: { 'aria-label': `เปิดใช้ ${event.label}` } }}
                      data-testid={`notification-settings-event-${event.type}-enabled-switch`}
                    />
                  </Stack>
                </Stack>
              );
            })}
          </Stack>
        </Stack>
      </Card>

      <FormActionBar warning={dirty} message={dirty ? 'มีการแก้ไขที่ยังไม่ได้บันทึก' : 'การตั้งค่าเป็นปัจจุบันแล้ว'} testId="notification-settings-action-bar">
          <Button
            variant="solid"
            color={ACCENT.red}
            disabled={!dirty}
            onClick={() => setSettings(saved)}
            data-testid="notification-settings-reset-button"
          >
            ยกเลิกการแก้ไข
          </Button>
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={SaveOutlinedIcon}
            loading={saving}
            disabled={!dirty}
            onClick={() => void handleSave()}
            data-testid="notification-settings-save-button"
          >
            บันทึกการตั้งค่า
          </Button>
        </FormActionBar>
    </Stack>
  );
}
