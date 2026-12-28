import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockStore = new Map<string, string>();

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('expo-secure-store', () => ({
  getItem: (key: string) => mockStore.get(key) ?? null,
  getItemAsync: async (key: string) => mockStore.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => { mockStore.set(key, value); },
  deleteItemAsync: async (key: string) => { mockStore.delete(key); },
}));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  addNotificationResponseReceivedListener: () => ({ remove: jest.fn() }),
  getLastNotificationResponse: () => null,
  getPermissionsAsync: async () => ({ status: 'granted' }),
  getDevicePushTokenAsync: jest.fn(async () => ({ data: 'aabb' })),
  unregisterForNotificationsAsync: jest.fn(async () => {}),
}));
jest.mock('expo', () => ({ requireNativeModule: () => ({ fromApnsToken: async () => 'device-1' }) }));
jest.mock('../notificationPreferences', () => ({ getPreferences: async () => ({ enabled: true }) }));
jest.mock('../alert', () => ({ showAlert: jest.fn() }));
jest.mock('../Server', () => ({ BACKEND_DOMAIN: 'https://api.test' }));
jest.mock('../../api/axiosInstance', () => ({ post: jest.fn(async () => {}), delete: jest.fn(async () => {}) }));
jest.mock('../../auth/navigationRef', () => ({ resetToLogin: jest.fn() }));

const settle = () => new Promise<void>(resolve => setImmediate(resolve));

function start() {
  jest.resetModules();
  const fcm = require('../fcm') as typeof import('../fcm');
  const api = require('../../api/axiosInstance');
  const tokens = require('../../auth/tokenStorage') as typeof import('../../auth/tokenStorage');
  const login = (sub: number) => {
    const payload = Buffer.from(JSON.stringify({ sub })).toString('base64url');
    tokens.setTokens(`h.${payload}.s`, 'refresh');
  };
  login(7);
  const notifications = require('expo-notifications');
  const { showAlert } = require('../alert');
  const { logOut } = require('../../screens/auth/session');
  const stop = fcm.setupNotificationTapHandler();
  return { ...fcm, api, tokens, login, notifications, showAlert, logOut, stop };
}

describe('기기 알림 등록', () => {
  beforeEach(() => {
    mockStore.clear();
  });
  afterEach(() => { jest.restoreAllMocks(); });

  it('앱을 다시 켜자마자 등록을 중단해도 이전 등록을 해제한다', async () => {
    expect(await start().registerFCMToken()).toBe(true);
    const next = start();
    const register = next.registerFCMToken();
    expect(await next.unregisterFCMToken()).toBe(true);
    expect(await register).toBe(false);
    expect(next.api.delete).toHaveBeenCalledWith('/api/v1/users/device-token', {
      data: { token: 'device-1', deviceType: 'IOS' },
    });
    const after = start();
    expect(await after.unregisterFCMToken()).toBe(true);
    expect(after.api.delete).not.toHaveBeenCalled();
  });

  it('이전 사용자의 등록을 새 사용자의 계정으로 해제하지 않는다', async () => {
    const app = start();
    expect(await app.registerFCMToken()).toBe(true);
    app.login(12);
    await app.unregisterFCMToken();
    expect(app.api.delete).not.toHaveBeenCalled();
    expect(app.notifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('알림 리스너를 정리하면 계정 변경도 더 이상 처리하지 않는다', async () => {
    const app = start();
    await app.registerFCMToken();
    app.stop();
    app.tokens.clearTokens();
    await settle();
    expect(app.notifications.unregisterForNotificationsAsync).not.toHaveBeenCalled();
  });

  it('로그아웃 시 서버 해제가 성공하면 기기 등록은 유지한다', async () => {
    const app = start();
    await app.registerFCMToken();
    await app.logOut();
    await settle();
    expect(app.tokens.getAccessToken()).toBeNull();
    expect(app.api.delete).toHaveBeenCalledTimes(1);
    expect(app.notifications.unregisterForNotificationsAsync).not.toHaveBeenCalled();
  });

  it('로그아웃 시 서버 해제에 실패하면 기기에서 알림을 해제한다', async () => {
    const app = start();
    await app.registerFCMToken();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    app.api.delete.mockRejectedValueOnce(new Error('offline'));
    await app.logOut();
    await settle();
    expect(app.tokens.getAccessToken()).toBeNull();
    expect(app.notifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('토큰 재발급이 401로 거절되면 서버에 다시 요청하지 않고 기기 등록을 해제한다', async () => {
    const app = start();
    await app.registerFCMToken();
    const { renewAccessToken } = require('../../auth/renewAccessToken');
    const axios = require('axios').default;
    const expired = new axios.AxiosError('expired');
    expired.response = { status: 401 };
    jest.spyOn(axios, 'post').mockRejectedValueOnce(expired);
    await expect(renewAccessToken(app.tokens.getAccessToken())).rejects.toBe(expired);
    await settle();
    expect(app.tokens.getAccessToken()).toBeNull();
    expect(app.api.delete).not.toHaveBeenCalled();
    expect(app.notifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
  });

  it('기기 등록 해제도 실패하면 로그아웃을 유지하고 기기 설정을 안내한다', async () => {
    const app = start();
    await app.registerFCMToken();
    app.notifications.unregisterForNotificationsAsync.mockRejectedValueOnce(new Error('offline'));
    app.tokens.clearTokens();
    await settle();
    expect(app.tokens.getAccessToken()).toBeNull();
    expect(app.showAlert).toHaveBeenCalledWith(expect.any(String), expect.stringContaining('기기 설정'));
  });

  it('이전 계정의 알림 해제가 끝난 뒤 새 계정의 기기 토큰을 발급받는다', async () => {
    const app = start();
    await app.registerFCMToken();
    let finish!: () => void;
    app.notifications.unregisterForNotificationsAsync.mockReturnValueOnce(new Promise<void>(resolve => { finish = resolve; }));
    app.tokens.clearTokens();
    app.login(12);
    const next = app.registerFCMToken();
    await settle();
    expect(app.notifications.getDevicePushTokenAsync).toHaveBeenCalledTimes(1);
    finish();
    expect(await next).toBe(true);
    expect(app.notifications.getDevicePushTokenAsync).toHaveBeenCalledTimes(2);
    expect(app.api.delete).not.toHaveBeenCalled();
  });

  it('기기 토큰 발급이 지연돼도 인증 만료 시 이전 등록을 해제한다', async () => {
    const app = start();
    await app.registerFCMToken();
    let finish!: (token: { data: string }) => void;
    app.notifications.getDevicePushTokenAsync.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    const attempt = app.registerFCMToken();
    await settle();
    app.tokens.clearTokens();
    app.login(7);
    await settle();
    expect(app.notifications.unregisterForNotificationsAsync).toHaveBeenCalledTimes(1);
    finish({ data: 'aabb' });
    expect(await attempt).toBe(false);
    expect(app.api.post).toHaveBeenCalledTimes(1);
  });

  it('등록 요청이 이미 전달된 경우 성공한 다음 해제한다', async () => {
    const app = start();
    let cancel!: Promise<boolean>;
    app.api.post.mockImplementationOnce(async () => { cancel = app.unregisterFCMToken(); });
    await app.registerFCMToken();
    expect(await cancel).toBe(true);
    expect(app.api.delete).toHaveBeenCalledTimes(1);
  });
});
