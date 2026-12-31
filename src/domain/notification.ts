import type { Destination } from '../auth/navigationRef';

export const positiveId = (value: unknown): number | null => {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

/** 알림을 누르면 열 화면. 승인·반려 알림처럼 따로 열 화면이 없으면 null. */
export function notificationDestination(data: Record<string, unknown>): Destination | null {
  const roomId = positiveId(data.roomId);
  if (roomId) return { name: 'ChatRoom', params: { roomId } };
  if (data.type === 'SETTLEMENT_PAID') return { name: 'Settlements' };
  const quoteRequestId = positiveId(data.quoteRequestId);
  return quoteRequestId ? { name: 'QuoteDetail', params: { quoteRequestId } } : null;
}

/** 푸시 알림. 고객 앱에 온 알림이면 열지 않는다. */
export function pushDestination(data: Record<string, unknown> | null | undefined): Destination | null {
  if (data?.target !== 'PARTNER') return null;
  return notificationDestination(data) ?? { name: 'Notifications' };
}
