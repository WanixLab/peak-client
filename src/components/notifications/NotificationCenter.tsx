'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import SearchIcon from '@mui/icons-material/Search';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import PageHeader from '@/components/common/PageHeader';
import {
  notificationCategoryLabels,
  type NotificationCategory,
  type NotificationItem,
} from '@/data/notifications';
import { useNotifications } from './NotificationProvider';
import { ACCENT } from '@/theme/accents';
import { softCard, softCardHover } from '@/theme/surfaces';

const categoryMeta: Record<
  NotificationCategory,
  { color: string; icon: typeof AssignmentOutlinedIcon }
> = {
  assignment: { color: ACCENT.blue, icon: AssignmentOutlinedIcon },
  evaluation: { color: ACCENT.violet, icon: TaskAltOutlinedIcon },
  result: { color: ACCENT.green, icon: CampaignOutlinedIcon },
  comment: { color: ACCENT.cyan, icon: RateReviewOutlinedIcon },
  system: { color: ACCENT.amber, icon: NotificationsActiveOutlinedIcon },
  security: { color: ACCENT.red, icon: SecurityOutlinedIcon },
};

type ReadFilter = 'all' | 'unread' | 'read';

function NotificationRow({
  notification,
  onOpen,
}: {
  notification: NotificationItem;
  onOpen: (notification: NotificationItem) => void;
}) {
  const meta = categoryMeta[notification.category];
  const Icon = meta.icon;

  return (
    <Card
      component="button"
      type="button"
      onClick={() => onOpen(notification)}
      sx={(theme) => ({
        ...softCardHover(theme),
        width: '100%',
        p: 0,
        color: 'text.primary',
        bgcolor: notification.read
          ? 'background.paper'
          : alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.1 : 0.045),
        textAlign: 'left',
        cursor: 'pointer',
        font: 'inherit',
      })}
    >
      <CardContent sx={{ p: { xs: 2, sm: 2.5 }, '&:last-child': { pb: { xs: 2, sm: 2.5 } } }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 1.5,
              display: 'grid',
              placeItems: 'center',
              color: meta.color,
              bgcolor: alpha(meta.color, 0.1),
              flexShrink: 0,
            }}
          >
            <Icon />
          </Box>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: notification.read ? 600 : 700, flexGrow: 1 }}>
                {notification.title}
              </Typography>
              {!notification.read && (
                <Box
                  aria-label="ยังไม่ได้อ่าน"
                  sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }}
                />
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35 }}>
              {notification.message}
            </Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1.25, alignItems: 'center', flexWrap: 'wrap' }}>
              <Chip
                size="small"
                label={notificationCategoryLabels[notification.category]}
                sx={{ color: meta.color, bgcolor: alpha(meta.color, 0.1), fontWeight: 600 }}
              />
              {notification.important && <Chip size="small" color="error" variant="outlined" label="สำคัญ" />}
              <Typography variant="caption" color="text.secondary">
                {notification.createdAt}
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function NotificationCenter() {
  const router = useRouter();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [search, setSearch] = React.useState('');
  const [readFilter, setReadFilter] = React.useState<ReadFilter>('all');
  const [category, setCategory] = React.useState<'all' | NotificationCategory>('all');

  const importantCount = notifications.filter((item) => item.important).length;
  const normalizedSearch = search.trim().toLocaleLowerCase('th');
  const visibleNotifications = notifications.filter((item) => {
    if (readFilter === 'unread' && item.read) return false;
    if (readFilter === 'read' && !item.read) return false;
    if (category !== 'all' && item.category !== category) return false;
    return [item.title, item.message, notificationCategoryLabels[item.category]]
      .join(' ')
      .toLocaleLowerCase('th')
      .includes(normalizedSearch);
  });

  const openNotification = (notification: NotificationItem) => {
    markRead(notification.id);
    router.push(notification.href);
  };

  return (
    <Stack spacing={{ xs: 3, md: 4 }} sx={{ width: '100%', pb: 4 }}>
      <PageHeader
        title="การแจ้งเตือน"
        description="ติดตามงานที่ได้รับมอบหมาย ผลการประเมิน และข่าวสารสำคัญในระบบ"
        actions={
          <Button
            variant="outlined"
            startIcon={<DoneAllOutlinedIcon />}
            disabled={unreadCount === 0}
            onClick={markAllRead}
          >
            อ่านทั้งหมด
          </Button>
        }
      />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        {[
          { label: 'ทั้งหมด', value: notifications.length, color: ACCENT.blue },
          { label: 'ยังไม่ได้อ่าน', value: unreadCount, color: ACCENT.violet },
          { label: 'รายการสำคัญ', value: importantCount, color: ACCENT.red },
        ].map((stat) => (
          <Card key={stat.label} sx={softCard}>
            <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">{stat.label}</Typography>
                  <Typography variant="h4" sx={{ mt: 0.5, fontWeight: 700 }}>{stat.value}</Typography>
                </Box>
                <Box sx={{ width: 10, height: 44, borderRadius: 99, bgcolor: stat.color }} />
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Card sx={softCard}>
        <CardContent sx={{ p: { xs: 2, md: 2.5 }, '&:last-child': { pb: { xs: 2, md: 2.5 } } }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
            <TextField
              fullWidth
              size="small"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ค้นหาการแจ้งเตือน"
              slotProps={{
                input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> },
              }}
            />
            <TextField
              select
              size="small"
              label="ประเภท"
              value={category}
              onChange={(event) => setCategory(event.target.value as 'all' | NotificationCategory)}
              sx={{ minWidth: { md: 210 } }}
            >
              <MenuItem value="all">ทุกประเภท</MenuItem>
              {Object.entries(notificationCategoryLabels).map(([value, label]) => (
                <MenuItem key={value} value={value}>{label}</MenuItem>
              ))}
            </TextField>
            <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
              {([
                ['all', 'ทั้งหมด'],
                ['unread', 'ยังไม่อ่าน'],
                ['read', 'อ่านแล้ว'],
              ] as const).map(([value, label]) => (
                <Button
                  key={value}
                  size="small"
                  variant={readFilter === value ? 'contained' : 'outlined'}
                  onClick={() => setReadFilter(value)}
                >
                  {label}
                </Button>
              ))}
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {visibleNotifications.length > 0 ? (
        <Stack spacing={3}>
          {(['today', 'earlier'] as const).map((group) => {
            const groupItems = visibleNotifications.filter((item) => item.dateGroup === group);
            if (groupItems.length === 0) return null;
            return (
              <Box key={group}>
                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5, fontWeight: 700 }}>
                  {group === 'today' ? 'วันนี้' : 'ก่อนหน้านี้'}
                </Typography>
                <Stack spacing={1.5}>
                  {groupItems.map((notification) => (
                    <NotificationRow key={notification.id} notification={notification} onOpen={openNotification} />
                  ))}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      ) : (
        <Card sx={softCard}>
          <CardContent sx={{ py: 7, textAlign: 'center' }}>
            <NotificationsActiveOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
            <Typography variant="h6" sx={{ mt: 1.5 }}>ไม่พบการแจ้งเตือน</Typography>
            <Typography variant="body2" color="text.secondary">
              ลองเปลี่ยนคำค้นหาหรือตัวกรองเพื่อดูรายการอื่น
            </Typography>
          </CardContent>
        </Card>
      )}

      <Divider />
      <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
        ข้อมูลตัวอย่างสำหรับออกแบบหน้า · พร้อมเชื่อมต่อ API และฐานข้อมูลในขั้นตอนถัดไป
      </Typography>
    </Stack>
  );
}
