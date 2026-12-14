'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { GridColDef } from '@mui/x-data-grid';
import { Box, Card, Grid, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import MarkEmailUnreadOutlinedIcon from '@mui/icons-material/MarkEmailUnreadOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import Button from '@/components/common/Button';
import Chip from '@/components/common/Chip';
import DataTable, { orderColumn } from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import KpiCard from '@/components/common/KpiCard';
import PageHeader from '@/components/common/PageHeader';
import PageSkeleton from '@/components/common/PageSkeleton';
import {
  notificationCategoryLabels,
  type NotificationCategory,
  type NotificationItem,
} from '@/data/notifications';
import { ACCENT } from '@/theme/accents';
import { CATEGORY_COLORS, CATEGORY_ICONS, STATUS_META } from '@/config';
import { softCard } from '@/theme/surfaces';
import { useNotifications } from './NotificationProvider';
import { uiPx } from '@/lib/fontScale';

const categoryMeta = (category: NotificationCategory) => ({
  color: CATEGORY_COLORS.notificationCategory[category],
  icon: CATEGORY_ICONS.notificationCategory[category],
});

type ReadFilter = 'all' | 'unread' | 'read';

const READ_TABS: { value: ReadFilter; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'unread', label: 'ยังไม่ได้อ่าน' },
  { value: 'read', label: 'อ่านแล้ว' },
];

const readStatus = (read: boolean) => STATUS_META.notification[read ? 'READ' : 'UNREAD'];

const columns: GridColDef<NotificationItem>[] = [
  orderColumn<NotificationItem>(),
  {
    field: 'title',
    headerName: 'การแจ้งเตือน',
    flex: 1,
    minWidth: 320,
    renderCell: ({ row }) => {
      const meta = categoryMeta(row.category);
      const Icon = meta.icon;
      return (
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0, width: '100%' }}>
          <Box sx={{ display: 'grid', width: uiPx(36), height: uiPx(36), placeItems: 'center', borderRadius: 1.5, bgcolor: alpha(meta.color, 0.1), color: meta.color, flexShrink: 0 }}>
            <Icon sx={{ fontSize: 19 }} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {!row.read && <Box aria-label="ยังไม่ได้อ่าน" data-testid="notifications-row-unread" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', flexShrink: 0 }} />}
              <Typography variant="body2" noWrap sx={{ fontWeight: row.read ? 500 : 700 }} data-testid="notifications-row-title">{row.title}</Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" noWrap component="div" data-testid="notifications-row-message">{row.message}</Typography>
          </Box>
        </Stack>
      );
    },
  },
  {
    field: 'category',
    headerName: 'ประเภท',
    width: 170,
    valueGetter: (value: NotificationCategory) => notificationCategoryLabels[value],
    renderCell: ({ row }) => (
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
        <Chip size="sm" variant="plain" color={categoryMeta(row.category).color} icon={categoryMeta(row.category).icon} label={notificationCategoryLabels[row.category]} testId="notifications-row-category" />
        {row.important && <Chip size="sm" variant="plain" color={CATEGORY_COLORS.info.IMPORTANT} icon={CATEGORY_ICONS.info.IMPORTANT} label="สำคัญ" testId="notifications-row-important" />}
      </Stack>
    ),
  },
  {
    field: 'createdAt',
    headerName: 'เวลา',
    width: 170,
    renderCell: ({ row }) => (
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary' }}>
        <AccessTimeOutlinedIcon sx={{ fontSize: 15 }} />
        <Typography variant="caption" data-testid="notifications-row-time">{row.createdAt}</Typography>
      </Stack>
    ),
  },
  {
    field: 'read',
    headerName: 'สถานะ',
    width: 130,
    valueGetter: (value: boolean) => (value ? 'อ่านแล้ว' : 'ยังไม่ได้อ่าน'),
    renderCell: ({ row }) => (
      <Chip size="sm" variant="plain" color={readStatus(row.read).color} icon={readStatus(row.read).icon} label={readStatus(row.read).label} testId="notifications-row-status" />
    ),
  },
];

export default function NotificationCenter() {
  const router = useRouter();
  const { notifications, unreadCount, loading, error, markRead, markAllRead, refresh } = useNotifications();
  const [search, setSearch] = React.useState('');
  const [readFilter, setReadFilter] = React.useState<ReadFilter>('all');
  const [category, setCategory] = React.useState<'all' | NotificationCategory>('all');

  const importantCount = notifications.filter((item) => item.important && !item.read).length;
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
  const filtersActive = Boolean(normalizedSearch || readFilter !== 'all' || category !== 'all');

  const resetFilters = () => {
    setSearch('');
    setReadFilter('all');
    setCategory('all');
  };

  const openNotification = (notification: NotificationItem) => {
    markRead(notification.id);
    router.push(notification.href);
  };

  if (loading) return <PageSkeleton filter={{ fields: 2 }} variant="list" kpis={3} />;

  const tabCount: Record<ReadFilter, number> = {
    all: notifications.length,
    unread: unreadCount,
    read: notifications.length - unreadCount,
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        testId="notifications-header"
        eyebrow="บัญชีของฉัน"
        icon={NotificationsActiveOutlinedIcon}
        title="การแจ้งเตือน"
        description={
          unreadCount > 0
            ? `มี ${unreadCount} รายการที่ยังไม่ได้อ่าน`
            : 'ติดตามงานประเมิน ผลคะแนน และข่าวสารจากระบบ'
        }
        actions={
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              color="#ffffff"
              startIcon={SettingsOutlinedIcon}
              onClick={() => router.push('/profile/notifications')}
              data-testid="notifications-settings-button"
            >
              ตั้งค่า
            </Button>
            <Button
              variant="solid"
              color="#ffffff"
              startIcon={DoneAllOutlinedIcon}
              disabled={unreadCount === 0}
              onClick={markAllRead}
              data-testid="notifications-mark-all-button"
            >
              อ่านทั้งหมด
            </Button>
          </Stack>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            testId="notifications-total-kpi"
            label="การแจ้งเตือนทั้งหมด"
            value={notifications.length}
            caption={`อ่านแล้ว ${tabCount.read} รายการ`}
            icon={NotificationsNoneRoundedIcon}
            color={ACCENT.blue}
            onClick={() => setReadFilter('all')}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            testId="notifications-unread-kpi"
            label="ยังไม่ได้อ่าน"
            value={unreadCount}
            caption="กดเพื่อดูเฉพาะที่ยังไม่ได้อ่าน"
            icon={MarkEmailUnreadOutlinedIcon}
            color={ACCENT.violet}
            onClick={() => setReadFilter(readFilter === 'unread' ? 'all' : 'unread')}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <KpiCard
            testId="notifications-important-kpi"
            label="สำคัญที่ยังไม่ได้อ่าน"
            value={importantCount}
            caption="ควรเปิดอ่านโดยเร็ว"
            icon={PriorityHighRoundedIcon}
            color={ACCENT.red}
          />
        </Grid>
      </Grid>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 2.5 } })}>
        <FilterBar
          testId="notifications"
          disableCard
          search={{
            value: search,
            onChange: setSearch,
            placeholder: 'ค้นหาหัวข้อหรือรายละเอียด',
            minWidth: 260,
          }}
          filters={[
            {
              key: 'read',
              label: 'สถานะ',
              value: readFilter,
              onChange: (value) => setReadFilter(value as ReadFilter),
              minWidth: 170,
              options: READ_TABS.map((tab) => ({ value: tab.value, label: `${tab.label} (${tabCount[tab.value]})` })),
            },
            {
              key: 'category',
              label: 'ประเภท',
              value: category,
              onChange: (value) => setCategory(value as 'all' | NotificationCategory),
              minWidth: 190,
              options: [
                { value: 'all', label: 'ทุกประเภท' },
                ...Object.entries(notificationCategoryLabels).map(([value, label]) => ({ value, label })),
              ],
            },
          ]}
          active={filtersActive}
          onReset={resetFilters}
        />
      </Card>

      <Card sx={(theme) => ({ ...softCard(theme), p: { xs: 2, sm: 3 } })}>
        <DataTable<NotificationItem>
          testId="notifications-table"
          rows={visibleNotifications}
          columns={columns}
          getRowId={(row) => row.id}
          rowHeight={68}
          loadError={error && !notifications.length ? 'โหลดการแจ้งเตือนไม่สำเร็จ' : undefined}
          onRetry={refresh}
          noRowsLabel={filtersActive ? 'ไม่พบการแจ้งเตือนที่ตรงกับตัวกรอง' : 'ยังไม่มีการแจ้งเตือน'}
          onRowClick={({ row }) => openNotification(row)}
          getRowClassName={({ row }) => (row.read ? '' : 'notification-unread')}
          sx={(theme) => ({
            '& .notification-unread': { bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.1 : 0.04) },
          })}
        />
      </Card>
    </Stack>
  );
}
