'use client';

import * as React from 'react';
import type { NotificationCategory, NotificationItem } from '@/data/notifications';
import type { NotificationDto } from '@/models/lifecycle.model';
import * as notificationService from '@/services/notificationService';

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  /** True until the first fetch has finished. */
  loading: boolean;
  markRead: (id: string) => void;
  markAllRead: () => void;
  refresh: () => void;
  error: boolean;
}

const NotificationContext = React.createContext<NotificationContextValue | null>(null);

/** How often the bell re-checks for new notifications. */
const POLL_MS = 60_000;

/** Server notification type → category used by the header and the notification page. */
const CATEGORY_OF: Record<string, NotificationCategory> = {
  ASSIGNMENT_ASSIGNED: 'assignment',
  DUE_REMINDER: 'evaluation',
  EXTENSION_GRANTED: 'evaluation',
  RESUBMIT_ALLOWED: 'evaluation',
  RESULTS_RELEASED: 'result',
};
const IMPORTANT = new Set(['DUE_REMINDER', 'RESUBMIT_ALLOWED']);

/** API times are Thai wall-clock sent as ISO — read the digits as they are. */
function wallClockOf(iso: string) {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], hh: m[4], mm: m[5] };
}

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

function toItem(dto: NotificationDto): NotificationItem {
  const t = wallClockOf(dto.created_at);
  const isToday = !!t && `${t.y}-${t.mo}-${t.d}` === todayKey();
  const createdAt = !t
    ? ''
    : isToday
      ? `วันนี้ ${t.hh}:${t.mm} น.`
      : `${t.d}/${t.mo}/${t.y + 543} ${t.hh}:${t.mm} น.`;
  return {
    id: dto.id,
    title: dto.title,
    message: dto.message,
    category: CATEGORY_OF[dto.type] ?? 'system',
    createdAt,
    dateGroup: isToday ? 'today' : 'earlier',
    href: dto.link ?? '/notifications',
    read: dto.read_at != null,
    important: IMPORTANT.has(dto.type),
  };
}

/** Keeps the header bell and the notification page in sync with `/notifications`. */
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(false);

  const refresh = React.useCallback(() => {
    notificationService
      .list(0, 50)
      .then((page) => {
        setNotifications(page.items.map(toItem));
        setUnreadCount(page.unread_count);
        setError(false);
      })
      .catch(() => setError(true)) // the bell stays as it was if the request fails
      .finally(() => setLoading(false));
  }, []);

  React.useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, POLL_MS);
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const markRead = React.useCallback((id: string) => {
    setNotifications((current) => {
      const target = current.find((item) => item.id === id);
      if (target && !target.read) setUnreadCount((n) => Math.max(0, n - 1));
      return current.map((item) => (item.id === id ? { ...item, read: true } : item));
    });
    notificationService.markRead(id).catch(() => undefined);
  }, []);

  const markAllRead = React.useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    setUnreadCount(0);
    notificationService.markAllRead().catch(() => undefined);
  }, []);

  const value = React.useMemo<NotificationContextValue>(
    () => ({ notifications, unreadCount, loading, error, markRead, markAllRead, refresh }),
    [error, loading, markAllRead, markRead, notifications, refresh, unreadCount],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const context = React.useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used inside NotificationProvider');
  return context;
}
