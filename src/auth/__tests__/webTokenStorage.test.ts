import { beforeEach, describe, expect, it, jest } from '@jest/globals';

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));
jest.mock('expo-secure-store', () => ({}));

function storage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
    removeItem: (key: string) => { items.delete(key); },
  };
}

function openTab(session = storage()) {
  const focus = () => Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: session });
  focus();
  jest.resetModules();
  const app: typeof import('../tokenStorage') = require('../tokenStorage');
  return { app, focus };
}

describe('tokenStorage on the web', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage() });
  });

  it('keeps a form in the original account when another tab signs in and out', () => {
    const first = openTab();
    first.app.setTokens('access-A', 'refresh-A');
    first.app.setRedirectPath('/first');

    const second = openTab();
    second.app.setTokens('access-B', 'refresh-B');
    second.app.setRedirectPath('/second');

    first.focus();
    expect(first.app.getAccessToken()).toBe('access-A');
    expect(first.app.getRefreshToken()).toBe('refresh-A');
    expect(first.app.getRedirectPath()).toBe('/first');

    second.focus();
    second.app.clearTokens();
    second.app.clearRedirectPath();
    expect(second.app.getAccessToken()).toBeNull();
    expect(second.app.getRefreshToken()).toBeNull();
    expect(second.app.getRedirectPath()).toBeNull();

    first.focus();
    expect(first.app.getAccessToken()).toBe('access-A');
    expect(first.app.getRefreshToken()).toBe('refresh-A');
    expect(first.app.getRedirectPath()).toBe('/first');
  });

  it('restores the session on reload and shares only the last provider with a fresh tab', () => {
    const session = storage();
    const { app } = openTab(session);
    app.setTokens('access-A', 'refresh-A');
    app.setRedirectPath('/first');
    app.setLastProvider('kakao');

    const reloaded = openTab(session).app;
    expect(reloaded.getAccessToken()).toBe('access-A');
    expect(reloaded.getRefreshToken()).toBe('refresh-A');
    expect(reloaded.getRedirectPath()).toBe('/first');

    const fresh = openTab().app;
    expect(fresh.getAccessToken()).toBeNull();
    expect(fresh.getRefreshToken()).toBeNull();
    expect(fresh.getRedirectPath()).toBeNull();
    expect(fresh.getLastProvider()).toBe('kakao');
  });

  it('ignores and preserves unscoped credentials and redirects from other apps', () => {
    const session = storage();
    for (const store of [localStorage, session]) {
      store.setItem('accessToken', 'old-access');
      store.setItem('refreshToken', 'old-refresh');
      store.setItem('redirectPath', '/old');
    }
    localStorage.setItem('lastProvider', 'naver');
    const { app } = openTab(session);
    expect(app.getAccessToken()).toBeNull();
    expect(app.getRefreshToken()).toBeNull();
    expect(app.getRedirectPath()).toBeNull();
    expect(app.getLastProvider()).toBe('naver');

    app.setTokens('new-access', 'new-refresh');
    app.setRedirectPath('/new');
    app.clearTokens();
    app.clearRedirectPath();
    for (const store of [localStorage, session]) {
      expect(store.getItem('accessToken')).toBe('old-access');
      expect(store.getItem('refreshToken')).toBe('old-refresh');
      expect(store.getItem('redirectPath')).toBe('/old');
    }
  });
});
