'use client';

import * as React from 'react';
import { mockNotifications, type NotificationItem } from '@/data/notifications';

interface NotificationContextValue {
  notifications: NotificationItem[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

const NotificationContext = React.createContext<NotificationContextValue | null>(null);

/**
 * Keeps Header and the notification page in sync while the data is mocked.
 * This provider is also the single place that can later be replaced by API calls.
 */
export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = React.useState<NotificationItem[]>(mockNotifications);

  const markRead = React.useCallback((id: string) => {
    setNotifications((current) =>
      current.map((item) => item.id === id ? { ...item, read: true } : item),
    );
  }, []);

  const markAllRead = React.useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
  }, []);

  const value = React.useMemo<NotificationContextValue>(() => ({
    notifications,
    unreadCount: notifications.filter((item) => !item.read).length,
    markRead,
    markAllRead,
  }), [markAllRead, markRead, notifications]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications(): NotificationContextValue {
  const context = React.useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used inside NotificationProvider');
  return context;
}
