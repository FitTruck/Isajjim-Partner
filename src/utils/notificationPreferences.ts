import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMyUserId } from '../auth/tokenStorage';

export const defaultPreferences = { enabled: true, quote: true, chat: true, settlement: true };
export type NotificationPreferences = typeof defaultPreferences;

const key = (id: number | null) => 'notifications:' + (id ?? 'guest');

export async function getPreferences(id = getMyUserId()): Promise<NotificationPreferences> {
  try {
    const saved = await AsyncStorage.getItem(key(id));
    return saved ? { ...defaultPreferences, ...JSON.parse(saved) } : defaultPreferences;
  } catch {
    return defaultPreferences;
  }
}

export function savePreferences(preferences: NotificationPreferences, id = getMyUserId()) {
  return AsyncStorage.setItem(key(id), JSON.stringify(preferences));
}

/** 앱을 켜 둔 동안 온 알림을 보여줄지 정한다. 두 앱을 함께 쓰는 사람의 고객용 알림은 숨긴다. */
export function shouldNotify(preferences: NotificationPreferences, data: Record<string, unknown> | null) {
  if (!preferences.enabled) return false;
  // iOS는 payload에 body가 없으면 data를 null로 넘긴다.
  if (!data) return true;
  // 파트너 신청 결과는 서버에서 target 없이 보낸다.
  if (data.target === undefined) {
    return data.approvalStatus === 'APPROVED' || data.approvalStatus === 'REJECTED';
  }
  if (data.target !== 'PARTNER') return false;
  if (data.type === 'CHAT_MESSAGE') return preferences.chat;
  if (data.type === 'SETTLEMENT_PAID' || data.type === 'PAYMENT_COMPLETED') return preferences.settlement;
  if (String(data.type).startsWith('PARTNER_')) return true;
  return preferences.quote;
}
