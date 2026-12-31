import { Platform } from 'react-native';
import { requireNativeModule } from 'expo';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { showAlert } from './alert';
import { getPreferences, shouldNotify } from './notificationPreferences';
import { getAccessToken, getMyUserId, subscribeUserChange } from '../auth/tokenStorage';
import api from '../api/axiosInstance';
import { getNotifications, markNotificationRead } from '../api/notificationApi';
import { openDestination } from '../auth/navigationRef';
import { positiveId, pushDestination } from '../domain/notification';

if (Platform.OS === 'android') {
  Notifications.setNotificationChannelAsync('default', {
    name: '기본 알림',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF480E',
    showBadge: true,
  });
}

Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const prefs = await getPreferences();
    const show = !!getAccessToken() && shouldNotify(prefs, notification.request.content.data);
    return {
      shouldShowAlert: show,
      shouldPlaySound: show,
      shouldSetBadge: show,
      shouldShowBanner: show,
      shouldShowList: show,
    };
  },
});

const deviceType = Platform.OS === 'ios' ? 'IOS' : 'ANDROID';
const deviceTokenKey = (userId: number) => `partner-push.${userId}`;
const deviceTokenUrl = '/api/v1/users/device-token';

let pending = Promise.resolve(true);
let generation = 0;

function enqueue(operation: () => Promise<boolean>) {
  const result = pending.then(operation);
  pending = result.catch(() => false);
  return result;
}

async function stopPreviousUserNotifications(userId: number) {
  try {
    // 서버 해제에 성공하면 키가 이미 없다. 남은 키는 같은 계정으로 다시 로그인할 때 쓴다.
    if (await SecureStore.getItemAsync(deviceTokenKey(userId))) {
      await Notifications.unregisterForNotificationsAsync();
    }
    return true;
  } catch {
    showAlert('알림을 끄지 못했어요', '이전 계정의 알림이 올 수 있어요. 기기 설정에서 이사찜 파트너스 알림을 꺼 주세요');
    return false;
  }
}

export function unregisterFCMToken(): Promise<boolean> {
  generation += 1;
  const userId = getMyUserId();
  if (Platform.OS === 'web' || userId == null) return Promise.resolve(true);
  return enqueue(async () => {
    try {
      const key = deviceTokenKey(userId);
      const token = await SecureStore.getItemAsync(key);
      if (!token) return true;
      if (userId !== getMyUserId()) return false;
      await api.delete(deviceTokenUrl, { data: { token, deviceType } });
      await SecureStore.deleteItemAsync(key);
      return true;
    } catch {
      console.error('[FCM] 토큰 해제 실패');
      return false;
    }
  });
}

export async function registerFCMToken(): Promise<boolean> {
  const attempt = ++generation;
  const userId = getMyUserId();
  const stale = () => attempt !== generation || userId !== getMyUserId();
  try {
    if (userId == null || !(await getPreferences()).enabled || stale()) return false;
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;

    if (stale()) return false;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[FCM] 알림 권한 거부됨');
      return false;
    }

    // 이전 계정의 해제가 끝나야 한다. 발급이 지연돼도 로그아웃할 수 있도록 발급은 큐 밖에서 한다.
    await pending;
    if (stale()) return false;
    const { data: deviceToken } = await Notifications.getDevicePushTokenAsync();
    if (stale()) return false;
    // iOS 기기 토큰은 APNs용이라, 서버가 쓰는 FCM 토큰으로 바꾼다.
    const token: string = Platform.OS === 'ios'
      ? await requireNativeModule('FcmToken').fromApnsToken(deviceToken)
      : deviceToken;
    if (!token || stale()) return false;

    return await enqueue(async () => {
      if (stale()) return false;
      const key = deviceTokenKey(userId);
      const previous = await SecureStore.getItemAsync(key);
      if (stale()) return false;
      if (previous && previous !== token) {
        await api.delete(deviceTokenUrl, { data: { token: previous, deviceType } });
        if (stale()) return false;
      }
      // 등록 직후 앱이 종료되거나 응답이 유실돼도 다음 실행 때 해제할 수 있어야 한다.
      if (previous !== token) await SecureStore.setItemAsync(key, token);
      if (stale()) return false;
      await api.post(deviceTokenUrl, { token, deviceType });
      return !stale();
    });
  } catch {
    console.error('[FCM] 토큰 등록 실패');
    return false;
  }
}

// 푸시에는 알림 id가 없어 목록에서 같은 알림을 찾는다. 채팅 알림은 목록에 없다.
async function markTappedRead({ data, body }: Notifications.NotificationContent) {
  const quoteRequestId = positiveId(data.quoteRequestId);
  if (!quoteRequestId || positiveId(data.roomId)) return;
  try {
    const { notifications } = await getNotifications(0);
    const same = notifications.filter(item => !item.read && item.type === data.type
      && item.quoteRequestId === quoteRequestId && (!body || item.body === body));
    // 내용을 모르면 같은 요청에 온 다른 알림과 구별할 수 없어 최근 것만 바꾼다.
    const targets = body ? same : same.slice(0, 1);
    await Promise.all(targets.map(item => markNotificationRead(item.notificationId)));
  } catch {
    console.warn('[FCM] 누른 알림을 읽음으로 바꾸지 못함');
  }
}

let handledResponse: string | null = null;

function openTapped({ notification }: Notifications.NotificationResponse) {
  Notifications.clearLastNotificationResponse();
  const { identifier, content } = notification.request;
  const key = `${identifier}:${notification.date}`;
  if (key === handledResponse) return;
  handledResponse = key;
  if (!getAccessToken()) return;
  const destination = pushDestination(content.data);
  if (!destination) return;
  openDestination(destination);
  void markTappedRead(content);
}

export function setupNotificationTapHandler(): () => void {
  let owner = getMyUserId();
  const unsubscribe = subscribeUserChange(() => {
    const previous = owner;
    owner = getMyUserId();
    if (previous == null) return;
    generation += 1;
    void enqueue(() => stopPreviousUserNotifications(previous));
  });
  const sub = Notifications.addNotificationResponseReceivedListener(openTapped);
  // 앱을 켠 알림은 리스너를 등록하기 전에 도착해 이벤트로 오지 않는다.
  const launchResponse = Notifications.getLastNotificationResponse();
  if (launchResponse) openTapped(launchResponse);
  return () => {
    unsubscribe();
    sub.remove();
  };
}
