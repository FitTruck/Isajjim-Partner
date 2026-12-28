import api from './axiosInstance';
import type { ChatMessagePage, ChatRoom, ReportReason } from '../types/chat';

const ROOMS = '/api/v1/chat/rooms';
export const MESSAGE_PAGE_SIZE = 30;

export async function getRooms(): Promise<ChatRoom[]> {
  return (await api.get(ROOMS, { params: { role: 'PARTNER' } })).data.data;
}

export async function getRoom(roomId: number): Promise<ChatRoom> {
  return (await api.get(`${ROOMS}/${roomId}`)).data.data;
}

/** 견적을 보낸 고객과의 방을 연다. 이미 있으면 그 방을 돌려준다. */
export async function openRoom(customerId: number): Promise<ChatRoom> {
  return (await api.post(ROOMS, { targetId: customerId })).data.data;
}

export async function getMessages(roomId: number, page = 0): Promise<ChatMessagePage> {
  return (await api.get(`${ROOMS}/${roomId}/messages`, { params: { page, size: MESSAGE_PAGE_SIZE } })).data.data;
}

export async function markRead(roomId: number): Promise<void> {
  await api.put(`${ROOMS}/${roomId}/read`);
}

export async function setBlocked(roomId: number, blocked: boolean): Promise<void> {
  if (blocked) await api.put(`${ROOMS}/${roomId}/block`);
  else await api.delete(`${ROOMS}/${roomId}/block`);
}

export async function reportRoom(roomId: number, reason: ReportReason, detail: string): Promise<void> {
  await api.post(`${ROOMS}/${roomId}/reports`, { reason, detail: detail.trim() || undefined });
}
