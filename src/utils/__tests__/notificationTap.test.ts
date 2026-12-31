import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockNative = { token: 'token' as string | null, tap: (_response: any) => {} };
const mockApi = { get: jest.fn<(url: string, config: any) => Promise<any>>(), put: jest.fn<(url: string) => Promise<any>>() };
const mockOpen = jest.fn();

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('expo', () => ({ requireNativeModule: jest.fn() }));
jest.mock('expo-secure-store', () => ({}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: () => {},
  getLastNotificationResponse: () => null,
  clearLastNotificationResponse: () => {},
  addNotificationResponseReceivedListener: (listener: (response: any) => void) => {
    mockNative.tap = listener;
    return { remove: () => {} };
  },
}));
jest.mock('../notificationPreferences', () => ({}));
jest.mock('../alert', () => ({}));
jest.mock('../../api/axiosInstance', () => mockApi);
jest.mock('../../auth/navigationRef', () => ({ openDestination: mockOpen }));
jest.mock('../../auth/tokenStorage', () => ({
  getAccessToken: () => mockNative.token,
  getMyUserId: () => 7,
  subscribeUserChange: () => () => {},
}));

const BODY = '고객님이 견적을 선택했습니다.';
const push = (data: Record<string, unknown> = {}, body: string | null = BODY) => ({
  notification: {
    date: 1,
    request: { identifier: 'a', content: { title: '예약 확정', body, data: { type: 'QUOTE_SELECTED', target: 'PARTNER', quoteRequestId: '12', ...data } } },
  },
});
const stored = (notificationId: number, fields: Record<string, unknown> = {}) => ({
  notificationId, type: 'QUOTE_SELECTED', title: '예약 확정', body: BODY, quoteRequestId: 12, read: false, createdDate: '', ...fields,
});
const list = (...notifications: unknown[]) => { mockApi.get.mockResolvedValue({ data: { data: { notifications, hasNext: false } } }); };
const readIds = () => mockApi.put.mock.calls.map(([url]) => url);
const settle = () => new Promise<void>(resolve => setImmediate(resolve));

describe('누른 푸시 알림을 읽음으로 바꿀 때', () => {
  let warn: ReturnType<typeof jest.spyOn>;
  beforeEach(() => {
    mockNative.token = 'token';
    mockOpen.mockReset();
    mockApi.get.mockReset();
    mockApi.put.mockReset().mockResolvedValue({});
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.resetModules();
    require('../fcm').setupNotificationTapHandler();
  });
  afterEach(() => { warn.mockRestore(); });

  it('종류, 견적 요청, 내용이 같은 안 읽은 알림을 모두 바꾼다', async () => {
    list(
      stored(9), stored(8), stored(7, { read: true }), stored(6, { body: '다른 내용' }),
      stored(5, { type: 'PAYMENT_COMPLETED' }), stored(4, { quoteRequestId: 13 }), stored(3, { quoteRequestId: null }),
    );
    mockNative.tap(push());
    await settle();
    expect(mockApi.get.mock.calls[0][1].params).toMatchObject({ target: 'PARTNER', page: 0 });
    expect(readIds()).toEqual(['/api/v1/notifications/9/read', '/api/v1/notifications/8/read']);
    expect(warn).not.toHaveBeenCalled();
  });

  it('정산 화면을 여는 알림도 바꾼다', async () => {
    list(stored(9, { type: 'SETTLEMENT_PAID' }));
    mockNative.tap(push({ type: 'SETTLEMENT_PAID' }));
    await settle();
    expect(mockOpen).toHaveBeenCalledWith({ name: 'Settlements' });
    expect(readIds()).toEqual(['/api/v1/notifications/9/read']);
  });

  it('내용이 없는 푸시면 가장 최근 알림 하나만 바꾼다', async () => {
    list(stored(9, { body: '다른 내용' }), stored(8));
    mockNative.tap(push({}, null));
    await settle();
    expect(readIds()).toEqual(['/api/v1/notifications/9/read']);
  });

  it('목록을 기다리지 않고 화면을 연다', () => {
    mockApi.get.mockReturnValue(new Promise(() => {}));
    mockNative.tap(push());
    expect(mockOpen).toHaveBeenCalledWith({ name: 'QuoteDetail', params: { quoteRequestId: 12 } });
  });

  it.each(['get', 'put'] as const)('%s 요청이 실패해도 화면은 열고 기록만 남긴다', async method => {
    list(stored(9));
    mockApi[method].mockRejectedValue(new Error('offline'));
    mockNative.tap(push());
    await settle();
    expect(mockOpen).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('같은 응답이 두 번 와도 한 번만 바꾼다', async () => {
    list(stored(9));
    mockNative.tap(push());
    mockNative.tap(push());
    await settle();
    expect(readIds()).toHaveLength(1);
  });

  it.each([
    ['고객 앱에 온 알림', push({ target: 'CUSTOMER' }), 'token'],
    ['채팅 알림', push({ roomId: '7' }), 'token'],
    ['견적 요청이 없는 알림', push({ quoteRequestId: undefined }), 'token'],
    ['로그아웃 상태에서 누른 알림', push(), null],
  ])('%s이면 아무것도 바꾸지 않는다', async (_, tapped, token) => {
    list(stored(9));
    mockNative.token = token;
    mockNative.tap(tapped);
    await settle();
    expect(mockApi.get).not.toHaveBeenCalled();
    expect(readIds()).toEqual([]);
  });
});
