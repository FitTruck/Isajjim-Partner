import api from './axiosInstance';
import type { PartnerNotification } from '../types/notification';

const NOTIFICATIONS = '/api/v1/notifications';
const target = 'PARTNER';

export async function getNotifications(page: number): Promise<{ notifications: PartnerNotification[]; hasNext: boolean }> {
  return (await api.get(NOTIFICATIONS, { params: { target, page, size: 30 } })).data.data;
}

export async function getUnreadCount(): Promise<number> {
  return (await api.get(`${NOTIFICATIONS}/unread-count`, { params: { target } })).data.data.unreadCount;
}

export async function markNotificationRead(id: number): Promise<void> {
  await api.put(`${NOTIFICATIONS}/${id}/read`);
}
