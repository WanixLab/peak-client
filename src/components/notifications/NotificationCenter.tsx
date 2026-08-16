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
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import MarkEmailUnreadOutlinedIcon from '@mui/icons-material/MarkEmailUnreadOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';
import TaskAltOutlinedIcon from '@mui/icons-material/TaskAltOutlined';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import FilterBar from '@/components/common/FilterBar';
import KpiCard from '@/components/common/KpiCard';
import PageHeader from '@/components/common/PageHeader';
import PageLoadingOverlay from '@/components/common/PageLoadingOverlay';
import {
  notificationCategoryLabels,
  type NotificationCategory,
  type NotificationItem,
} from '@/data/notifications';
import { ACCENT } from '@/theme/accents';
import { softCard } from '@/theme/surfaces';
import { useNotifications } from './NotificationProvider';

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
    <Box
      component="button"
      type="button"
      onClick={() => onOpen(notification)}
      sx={(theme) => ({
        position: 'relative',
        display: 'block',
        width: '100%',
        p: 0,
        overflow: 'hidden',
        border: 0,
        bgcolor: notification.read
          ? 'transparent'
          : alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.1 : 0.045),
        color: 'text.primary',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
        transition: 'background-color .18s ease',
        '&::before': {
          position: 'absolute',
          top: 14,
          bottom: 14,
          left: 0,
          width: 3,
          borderRadius: '0 99px 99px 0',
          bgcolor: notification.read ? 'transparent' : 'primary.main',
          content: '""',
        },
        '&:hover': {
          bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.14 : 0.075),
        },
        '&:focus-visible': {
          zIndex: 1,
          outline: `2px solid ${theme.palette.primary.main}`,
          outlineOffset: -2,
        },
      })}
    >
      <Stack
        direction="row"
        spacing={{ xs: 1.5, sm: 2 }}
        sx={{ alignItems: 'center', px: { xs: 2, sm: 2.5 }, py: { xs: 2, sm: 2.25 } }}
      >
        <Box
          sx={{
            display: 'grid',
            width: { xs: 44, sm: 48 },
            height: { xs: 44, sm: 48 },
            placeItems: 'center',
            border: '1px solid',
            borderColor: alpha(meta.color, 0.14),
            borderRadius: 2,
            bgcolor: alpha(meta.color, 0.1),
            color: meta.color,
            flexShrink: 0,
          }}
        >
          <Icon sx={{ fontSize: 23 }} />
        </Box>

        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ minWidth: 0, flexGrow: 1, fontWeight: notification.read ? 600 : 700 }}
            >
              {notification.title}
            </Typography>
            {!notification.read && (
              <Box
                aria-label="ยังไม่ได้อ่าน"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                  boxShadow: (theme) => `0 0 0 4px ${alpha(theme.palette.primary.main, 0.1)}`,
                  flexShrink: 0,
                }}
              />
            )}
          </Stack>

          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mt: 0.25,
              display: '-webkit-box',
              overflow: 'hidden',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: { xs: 2, sm: 1 },
            }}
          >
            {notification.message}
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 1, alignItems: 'center', flexWrap: 'wrap', rowGap: 0.75 }}
          >
            <Chip
              size="small"
              label={notificationCategoryLabels[notification.category]}
              sx={{ color: meta.color, bgcolor: alpha(meta.color, 0.1), fontWeight: 600 }}
            />
            {notification.important && (
              <Chip size="small" color="error" variant="outlined" label="สำคัญ" />
            )}
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary' }}>
              <AccessTimeOutlinedIcon sx={{ fontSize: 15 }} />
              <Typography variant="caption">{notification.createdAt}</Typography>
            </Stack>
          </Stack>
        </Box>

        <ChevronRightRoundedIcon
          aria-hidden="true"
          sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.disabled', flexShrink: 0 }}
        />
      </Stack>
    </Box>
  );
}

export default function NotificationCenter() {
  const router = useRouter();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [search, setSearch] = React.useState('');
  const [readFilter, setReadFilter] = React.useState<ReadFilter>('all');
  const [category, setCategory] = React.useState<'all' | NotificationCategory>('all');
  const [openingNotification, setOpeningNotification] = React.useState<NotificationItem | null>(null);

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
  const filtersActive = Boolean(
    normalizedSearch || readFilter !== 'all' || category !== 'all',
  );

  const resetFilters = () => {
    setSearch('');
    setReadFilter('all');
    setCategory('all');
  };

  const openNotification = (notification: NotificationItem) => {
    setOpeningNotification(notification);
    markRead(notification.id);
    router.push(notification.href);
  };

  return (
    <Stack spacing={{ xs: 3, md: 3.5 }} sx={{ width: '100%', pb: 4 }}>
      <PageLoadingOverlay
        open={Boolean(openingNotification)}
        title="กำลังเปิดการแจ้งเตือน"
        description={
          openingNotification
            ? `ระบบกำลังพาคุณไปยัง “${openingNotification.title}”`
            : 'กรุณารอสักครู่'
        }
      />

      <PageHeader
        title="การแจ้งเตือน"
        description="ติดตามงาน ผลการประเมิน ความคิดเห็น และข่าวสารสำคัญจากระบบ"
      />

      <Card
        sx={(theme) => ({
          ...softCard(theme),
          position: 'relative',
          overflow: 'hidden',
          border: 'none',
          color: '#fff',
          background: `linear-gradient(120deg, ${theme.palette.primary.dark}, ${ACCENT.violet} 55%, ${ACCENT.blue})`,
        })}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            top: -110,
            right: -40,
            width: 260,
            height: 260,
            border: '1px solid rgba(255,255,255,.14)',
            borderRadius: '50%',
          }}
        />
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            right: 70,
            bottom: -150,
            width: 230,
            height: 230,
            borderRadius: '50%',
            bgcolor: 'rgba(255,255,255,.06)',
          }}
        />
        <CardContent
          sx={{
            position: 'relative',
            p: { xs: 2.5, sm: 3, md: 3.5 },
            '&:last-child': { pb: { xs: 2.5, sm: 3, md: 3.5 } },
          }}
        >
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={3}
            sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={{ xs: 1.5, sm: 2 }}
              sx={{ width: '100%', alignItems: { xs: 'flex-start', sm: 'center' } }}
            >
              <Box
                sx={{
                  position: 'relative',
                  display: 'grid',
                  width: { xs: 58, sm: 68 },
                  height: { xs: 58, sm: 68 },
                  placeItems: 'center',
                  border: '1px solid rgba(255,255,255,.2)',
                  borderRadius: 2.5,
                  bgcolor: 'rgba(255,255,255,.13)',
                  backdropFilter: 'blur(8px)',
                  flexShrink: 0,
                }}
              >
                <NotificationsActiveOutlinedIcon sx={{ fontSize: { xs: 30, sm: 36 } }} />
                {unreadCount > 0 && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: -6,
                      right: -6,
                      display: 'grid',
                      minWidth: 25,
                      height: 25,
                      px: 0.6,
                      placeItems: 'center',
                      border: '2px solid rgba(109,40,217,.9)',
                      borderRadius: 99,
                      bgcolor: '#fff',
                      color: 'primary.main',
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    {unreadCount}
                  </Box>
                )}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="overline" sx={{ color: 'rgba(255,255,255,.72)', letterSpacing: 1 }}>
                  ศูนย์การแจ้งเตือน
                </Typography>
                <Typography
                  variant="h4"
                  sx={{ fontSize: { xs: 22, sm: 24 }, fontWeight: 700, lineHeight: 1.3 }}
                >
                  {unreadCount > 0
                    ? `มี ${unreadCount} รายการที่ยังไม่ได้อ่าน`
                    : 'คุณอ่านการแจ้งเตือนครบแล้ว'}
                </Typography>
                <Typography sx={{ mt: 0.75, color: 'rgba(255,255,255,.8)', maxWidth: 640 }}>
                  ตรวจสอบสิ่งที่ต้องดำเนินการและข่าวสารสำคัญล่าสุดได้จากที่นี่
                </Typography>
              </Box>
            </Stack>

            <Button
              variant="contained"
              startIcon={<DoneAllOutlinedIcon />}
              disabled={unreadCount === 0}
              onClick={markAllRead}
              sx={{
                alignSelf: { xs: 'stretch', md: 'center' },
                flexShrink: 0,
                bgcolor: '#fff',
                color: 'primary.main',
                '&:hover': { bgcolor: 'rgba(255,255,255,.9)' },
                '&.Mui-disabled': {
                  bgcolor: 'rgba(255,255,255,.12)',
                  color: 'rgba(255,255,255,.45)',
                },
              }}
            >
              ทำเครื่องหมายว่าอ่านทั้งหมด
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, minmax(0, 1fr))' },
          gap: 2,
        }}
      >
        <KpiCard
          variant="compact"
          label="การแจ้งเตือนทั้งหมด"
          value={notifications.length}
          icon={NotificationsNoneRoundedIcon}
          color={ACCENT.blue}
        />
        <KpiCard
          variant="compact"
          label="ยังไม่ได้อ่าน"
          value={unreadCount}
          icon={MarkEmailUnreadOutlinedIcon}
          color={ACCENT.violet}
        />
        <KpiCard
          variant="compact"
          label="รายการสำคัญ"
          value={importantCount}
          icon={PriorityHighRoundedIcon}
          color={ACCENT.red}
        />
      </Box>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
        <FilterBar
          disableCard
          leading={
            <Box sx={{ minWidth: 150 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                กล่องข้อความ
              </Typography>
              <Typography variant="caption" color="text.secondary">
                พบ {visibleNotifications.length} รายการ
              </Typography>
            </Box>
          }
          search={{
            value: search,
            onChange: setSearch,
            placeholder: 'ค้นหาหัวข้อหรือรายละเอียด…',
            minWidth: 280,
          }}
          filters={[
            {
              key: 'read',
              label: 'สถานะ',
              value: readFilter,
              onChange: (value) => setReadFilter(value as ReadFilter),
              minWidth: 145,
              options: [
                { value: 'all', label: 'ทุกสถานะ' },
                { value: 'unread', label: 'ยังไม่ได้อ่าน' },
                { value: 'read', label: 'อ่านแล้ว' },
              ],
            },
            {
              key: 'category',
              label: 'ประเภท',
              value: category,
              onChange: (value) => setCategory(value as 'all' | NotificationCategory),
              minWidth: 190,
              options: [
                { value: 'all', label: 'ทุกประเภท' },
                ...Object.entries(notificationCategoryLabels).map(([value, label]) => ({
                  value,
                  label,
                })),
              ],
            },
          ]}
          active={filtersActive}
          onReset={resetFilters}
          align="right"
        />
      </Card>

      {visibleNotifications.length > 0 ? (
        <Stack spacing={2}>
          {(['today', 'earlier'] as const).map((group) => {
            const groupItems = visibleNotifications.filter((item) => item.dateGroup === group);
            if (groupItems.length === 0) return null;
            const GroupIcon = group === 'today' ? TodayRoundedIcon : HistoryRoundedIcon;
            return (
              <Card key={group} sx={(theme) => ({ ...softCard(theme), overflow: 'hidden' })}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'center', px: { xs: 2, sm: 2.5 }, py: 1.75 }}
                >
                  <GroupIcon sx={{ color: 'primary.main', fontSize: 20 }} />
                  <Typography variant="subtitle2" sx={{ flexGrow: 1, fontWeight: 700 }}>
                    {group === 'today' ? 'วันนี้' : 'ก่อนหน้านี้'}
                  </Typography>
                  <Chip
                    size="small"
                    label={`${groupItems.length} รายการ`}
                    sx={(theme) => ({
                      bgcolor: alpha(theme.palette.primary.main, 0.08),
                      color: 'primary.main',
                      fontWeight: 600,
                    })}
                  />
                </Stack>
                <Divider />
                <Stack divider={<Divider flexItem />}>
                  {groupItems.map((notification) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      onOpen={openNotification}
                    />
                  ))}
                </Stack>
              </Card>
            );
          })}
        </Stack>
      ) : (
        <Card sx={softCard}>
          <CardContent sx={{ py: { xs: 6, sm: 8 }, textAlign: 'center' }}>
            <Box
              sx={(theme) => ({
                display: 'grid',
                width: 68,
                height: 68,
                mx: 'auto',
                placeItems: 'center',
                borderRadius: 2.5,
                bgcolor: alpha(theme.palette.primary.main, 0.08),
                color: 'primary.main',
              })}
            >
              <NotificationsNoneRoundedIcon sx={{ fontSize: 34 }} />
            </Box>
            <Typography variant="h6" sx={{ mt: 2, fontWeight: 700 }}>
              ไม่พบการแจ้งเตือน
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {filtersActive
                ? 'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองเพื่อดูรายการอื่น'
                : 'เมื่อมีรายการใหม่ การแจ้งเตือนจะแสดงที่หน้านี้'}
            </Typography>
            {filtersActive && (
              <Button variant="outlined" onClick={resetFilters} sx={{ mt: 2 }}>
                ล้างตัวกรอง
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </Stack>
  );
}
