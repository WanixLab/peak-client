import { apiClient } from './apiClient';
import type { ApiEnvelope } from '@/models';
import type { NotificationPageDto } from '@/models/lifecycle.model';

/** Notification service — `/notifications` (the signed-in user's own). */

export async function list(page = 0, pageSize = 50): Promise<NotificationPageDto> {
  const res = await apiClient.get<ApiEnvelope<NotificationPageDto>>('/notifications', {
    query: { page, page_size: pageSize },
  });
  return res.data;
}

export async function markRead(id: string): Promise<void> {
  await apiClient.patch(`/notifications/${id}/read`);
}

export async function markAllRead(): Promise<void> {
  await apiClient.patch('/notifications/read-all');
}
