'use client';

import * as React from 'react';
import {
  Box,
  Card,
  Divider,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import MailOutlineIcon from '@mui/icons-material/MailOutlined';
import VolumeUpOutlinedIcon from '@mui/icons-material/VolumeUpOutlined';
import BedtimeOutlinedIcon from '@mui/icons-material/BedtimeOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PageHeader from '@/components/common/PageHeader';
import SectionHeader from '@/components/common/SectionHeader';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import { alert } from '@/components/alert/AlertProvider';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import {
  CHANNEL_LABEL,
  NOTIFICATION_EVENTS,
  type NotificationChannel,
  type NotificationEventType,
} from '@/config/notificationEvents';
import FormActionBar from '@/components/common/FormActionBar';
import { uiPx } from '@/lib/fontScale';

type EmailDigest = 'instant' | 'daily' | 'weekly';

interface MyNotificationSettings {
  channels: Record<NotificationChannel, boolean>;
  sound: boolean;
  emailDigest: EmailDigest;
  quietHours: { enabled: boolean; from: string; to: string };
  events: Record<NotificationEventType, Record<NotificationChannel, boolean>>;
}

/** ค่าที่ผู้ดูแลระบบกำหนดในหน้า /settings/notification-settings */
interface SystemRules {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  events: Record<NotificationEventType, { enabled: boolean; mandatory: boolean; channels: Record<NotificationChannel, boolean> }>;
}

// TODO: ย้ายไปเก็บที่ peak-server เมื่อมี API ตั้งค่าการแจ้งเตือนรายบุคคล
const STORAGE_KEY = 'peak.my-notification-settings';
const SYSTEM_STORAGE_KEY = 'peak.system-notification-settings';
const CHANNELS: NotificationChannel[] = ['inApp', 'email'];
const HOURS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`);

const allOn = { inApp: true, email: true };
const DEFAULT_SETTINGS: MyNotificationSettings = {
  channels: { inApp: true, email: true },
  sound: true,
  emailDigest: 'instant',
  quietHours: { enabled: false, from: '22:00', to: '07:00' },
  events: {
    ASSIGNMENT_ASSIGNED: allOn,
    DUE_REMINDER: allOn,
    EXTENSION_GRANTED: allOn,
    RESUBMIT_ALLOWED: allOn,
    RESULTS_RELEASED: allOn,
  },
};

function readJson<T>(key: string): Partial<T> | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Partial<T>) : null;
  } catch {
    return null;
  }
}

const DIGEST_OPTIONS: { value: EmailDigest; label: string }[] = [
  { value: 'instant', label: 'ส่งทันทีทุกครั้ง' },
  { value: 'daily', label: 'สรุปรวมวันละครั้ง' },
  { value: 'weekly', label: 'สรุปรวมสัปดาห์ละครั้ง' },
];

function IconBadge({ icon: Icon, color }: { icon: typeof MailOutlineIcon; color: string }) {
  return (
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
  );
}

function SettingRow({
  icon,
  color,
  title,
  description,
  control,
  testId,
}: {
  icon: typeof MailOutlineIcon;
  color: string;
  title: string;
  description: string;
  control: React.ReactNode;
  /** `data-testid` ของคำอธิบาย: `<testId>-description` */
  testId?: string;
}) {
  return (
    <Stack direction="row" spacing={1.75} sx={{ alignItems: 'center' }}>
      <IconBadge icon={icon} color={color} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary" data-testid={testId ? `${testId}-description` : undefined}>
          {description}
        </Typography>
      </Box>
      {control}
    </Stack>
  );
}

export default function MyNotificationSettingsPage() {
  const [settings, setSettings] = React.useState<MyNotificationSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = React.useState<MyNotificationSettings>(DEFAULT_SETTINGS);
  const [system, setSystem] = React.useState<Partial<SystemRules> | null>(null);

  React.useEffect(() => {
    const stored = readJson<MyNotificationSettings>(STORAGE_KEY);
    const initial = stored
      ? { ...DEFAULT_SETTINGS, ...stored, events: { ...DEFAULT_SETTINGS.events, ...stored.events } }
      : DEFAULT_SETTINGS;
    // Read localStorage after mount to avoid a hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(initial);
    setSaved(initial);
    setSystem(readJson<SystemRules>(SYSTEM_STORAGE_KEY));
  }, []);

  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);

  const systemChannelOn = (channel: NotificationChannel) =>
    channel === 'inApp' ? system?.inAppEnabled !== false : system?.emailEnabled !== false;
  const systemRule = (type: NotificationEventType) => system?.events?.[type];

  const patch = (next: Partial<MyNotificationSettings>) => setSettings((prev) => ({ ...prev, ...next }));
  const setEventChannel = (type: NotificationEventType, channel: NotificationChannel, value: boolean) =>
    setSettings((prev) => ({
      ...prev,
      events: { ...prev.events, [type]: { ...prev.events[type], [channel]: value } },
    }));

  const handleSave = async () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSaved(settings);
      await alert.success('บันทึกแล้ว', 'บันทึกการตั้งค่าการแจ้งเตือนของคุณเรียบร้อยแล้ว');
    } catch {
      await alert.error('บันทึกไม่สำเร็จ', 'ไม่สามารถบันทึกการตั้งค่าได้ กรุณาลองใหม่');
    }
  };

  const emailOn = settings.channels.email && systemChannelOn('email');

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="my-notification-settings-header"
        eyebrow="บัญชีของฉัน"
        icon={NotificationsActiveOutlinedIcon}
        title="ตั้งค่าการแจ้งเตือน"
        description="เลือกเรื่องที่อยากรับการแจ้งเตือน และช่องทางที่สะดวกสำหรับคุณ"
      />

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <Card sx={[softCard, { p: 3 }]}>
          <Stack spacing={2.5}>
            <SectionHeader title="ช่องทางที่รับ" />
            <SettingRow
              icon={NotificationsActiveOutlinedIcon}
              color={ACCENT.blue}
              title="แจ้งเตือนในระบบ"
              description="แสดงที่ไอคอนกระดิ่งมุมขวาบน"
              control={
                <Switch
                  checked={settings.channels.inApp && systemChannelOn('inApp')}
                  disabled={!systemChannelOn('inApp')}
                  onChange={(_, value) => patch({ channels: { ...settings.channels, inApp: value } })}
                  data-testid="my-notification-settings-inapp-switch"
                />
              }
            />
            <Divider />
            <SettingRow
              icon={VolumeUpOutlinedIcon}
              color={ACCENT.teal}
              title="เสียงแจ้งเตือน"
              description="เล่นเสียงเมื่อมีการแจ้งเตือนใหม่ขณะใช้งาน"
              control={
                <Switch
                  checked={settings.sound}
                  disabled={!settings.channels.inApp}
                  onChange={(_, value) => patch({ sound: value })}
                  data-testid="my-notification-settings-sound-switch"
                />
              }
            />
            <Divider />
            <SettingRow
              icon={MailOutlineIcon}
              color={ACCENT.violet}
              title="อีเมล"
              description={systemChannelOn('email') ? 'ส่งไปยังอีเมลในโปรไฟล์ของคุณ' : 'ผู้ดูแลระบบปิดการส่งอีเมลไว้'}
              testId="my-notification-settings-email"
              control={
                <Switch
                  checked={emailOn}
                  disabled={!systemChannelOn('email')}
                  onChange={(_, value) => patch({ channels: { ...settings.channels, email: value } })}
                  data-testid="my-notification-settings-email-switch"
                />
              }
            />
            <TextField
              select
              size="small"
              label="ความถี่ของอีเมล"
              value={settings.emailDigest}
              disabled={!emailOn}
              onChange={(e) => patch({ emailDigest: e.target.value as EmailDigest })}
              slotProps={{ select: { SelectDisplayProps: { 'data-testid': 'my-notification-settings-email-digest-select' } as React.HTMLAttributes<HTMLDivElement> } }}
            >
              {DIGEST_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </Card>

        <Card sx={[softCard, { p: 3 }]}>
          <Stack spacing={2.5}>
            <SettingRow
              icon={BedtimeOutlinedIcon}
              color={ACCENT.indigo}
              title="ช่วงเวลาห้ามรบกวน"
              description="งดส่งอีเมลและเสียงในช่วงเวลานี้ แล้วส่งให้หลังจบช่วงเวลา"
              control={
                <Switch
                  checked={settings.quietHours.enabled}
                  onChange={(_, value) => patch({ quietHours: { ...settings.quietHours, enabled: value } })}
                  data-testid="my-notification-settings-quiet-switch"
                />
              }
            />
            <Stack direction="row" spacing={1.5}>
              {(['from', 'to'] as const).map((key) => (
                <TextField
                  key={key}
                  select
                  fullWidth
                  size="small"
                  label={key === 'from' ? 'ตั้งแต่' : 'ถึง'}
                  value={settings.quietHours[key]}
                  disabled={!settings.quietHours.enabled}
                  onChange={(e) => patch({ quietHours: { ...settings.quietHours, [key]: e.target.value } })}
                  slotProps={{ select: { SelectDisplayProps: { 'data-testid': `my-notification-settings-quiet-${key}-select` } as React.HTMLAttributes<HTMLDivElement> } }}
                >
                  {HOURS.map((hour) => (
                    <MenuItem key={hour} value={hour}>
                      {hour} น.
                    </MenuItem>
                  ))}
                </TextField>
              ))}
            </Stack>
          </Stack>
        </Card>
      </Box>

      <Card sx={[softCard, { p: 3 }]}>
        <Stack spacing={2}>
          <SectionHeader title="เรื่องที่ต้องการรับ" />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 72px 72px',
              columnGap: 1,
              alignItems: 'center',
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
              ประเภท
            </Typography>
            {CHANNELS.map((channel) => (
              <Typography key={channel} variant="caption" color="text.secondary" sx={{ fontWeight: 600, textAlign: 'center' }}>
                {CHANNEL_LABEL[channel]}
              </Typography>
            ))}

            {NOTIFICATION_EVENTS.map((event) => {
              const rule = systemRule(event.type);
              const offBySystem = rule?.enabled === false;
              const mandatory = !offBySystem && rule?.mandatory === true;
              return (
                <React.Fragment key={event.type}>
                  <Divider sx={{ gridColumn: '1 / -1', my: 1.5 }} />
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: 'center', minWidth: 0, opacity: offBySystem ? 0.5 : 1 }}
                    data-testid={`my-notification-settings-event-${event.type}`}
                  >
                    <IconBadge icon={event.icon} color={event.color} />
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                        <Typography sx={{ fontWeight: 600 }}>{event.label}</Typography>
                        {mandatory && (
                          <Chip size="sm" variant="soft" color={ACCENT.amber} label="จำเป็น" icon={LockOutlinedIcon} testId={`my-notification-settings-event-${event.type}-mandatory`} />
                        )}
                        {offBySystem && <Chip size="sm" variant="soft" color={ACCENT.gray} label="ระบบปิดไว้" testId={`my-notification-settings-event-${event.type}-off`} />}
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        {event.description}
                      </Typography>
                    </Box>
                  </Stack>
                  {CHANNELS.map((channel) => {
                    const channelAvailable =
                      !offBySystem && systemChannelOn(channel) && rule?.channels?.[channel] !== false && settings.channels[channel];
                    const checked = channelAvailable && (mandatory || settings.events[event.type][channel]);
                    const switchEl = (
                      <Switch
                        size="small"
                        checked={Boolean(checked)}
                        disabled={!channelAvailable || mandatory}
                        onChange={(_, value) => setEventChannel(event.type, channel, value)}
                        data-testid={`my-notification-settings-event-${event.type}-${channel === 'inApp' ? 'inapp' : 'email'}-switch`}
                        slotProps={{ input: { 'aria-label': `${event.label} ${CHANNEL_LABEL[channel]}` } }}
                      />
                    );
                    return (
                      <Box key={channel} sx={{ display: 'flex', justifyContent: 'center' }}>
                        {mandatory ? (
                          <Tooltip title="ผู้ดูแลระบบกำหนดให้รับการแจ้งเตือนนี้">
                            <span>{switchEl}</span>
                          </Tooltip>
                        ) : (
                          switchEl
                        )}
                      </Box>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </Box>
        </Stack>
      </Card>

      <FormActionBar warning={dirty} message={dirty ? 'มีการแก้ไขที่ยังไม่ได้บันทึก' : 'การตั้งค่าเป็นปัจจุบันแล้ว'} testId="my-notification-settings-action-bar">
          <Button
            variant="solid"
            color={ACCENT.red}
            disabled={!dirty}
            onClick={() => setSettings(saved)}
            data-testid="my-notification-settings-cancel-button"
          >
            ยกเลิกการแก้ไข
          </Button>
          <Button
            variant="solid"
            color={ACCENT.green}
            startIcon={SaveOutlinedIcon}
            disabled={!dirty}
            onClick={() => void handleSave()}
            data-testid="my-notification-settings-save-button"
          >
            บันทึกการตั้งค่า
          </Button>
        </FormActionBar>
    </Stack>
  );
}
