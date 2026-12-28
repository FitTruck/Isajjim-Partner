import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ChatMessage } from '../../../types/chat';

jest.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
jest.mock('expo-secure-store', () => ({ getItem: () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {} }));
jest.mock('../../../api/chatSocket', () => ({ chatSocket: { send: jest.fn() } }));

const jwt = (userId: number, issue: number) =>
  ['h', Buffer.from(JSON.stringify({ sub: userId, issue })).toString('base64url'), 's'].join('.');
const saved = (messageId: number, content: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  messageId, roomId: 7, senderId: 1, content, type: 'TEXT', createdAt: '2026-11-10T14:04:00', ...extra,
});

describe('보내는 메시지', () => {
  let outbox: typeof import('../outbox');
  let tokens: typeof import('../../../auth/tokenStorage');
  let send: jest.Mock;
  const contents = () => outbox.getOutbox(7).map(({ content, delivery }) => [content, delivery]);

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    tokens = require('../../../auth/tokenStorage');
    tokens.setTokens(jwt(1, 1), 'r1');
    send = require('../../../api/chatSocket').chatSocket.send;
    outbox = require('../outbox');
  });
  afterEach(() => { jest.useRealTimers(); });

  it('서버에서 되돌아오면 사라진다', () => {
    outbox.sendMessage(7, '안녕하세요', 'TEXT', 10);
    expect(send).toHaveBeenCalledWith(7, '안녕하세요', 'TEXT', expect.any(Function));
    expect(contents()).toEqual([['안녕하세요', 'sending']]);
    outbox.settleOutbox(7, [saved(11, '안녕하세요')]);
    jest.advanceTimersByTime(outbox.DELIVERY_TIMEOUT_MS);
    expect(contents()).toEqual([]);
  });

  it('차단된 대화처럼 응답이 없으면 실패로 바뀐다', () => {
    outbox.sendMessage(7, '안녕하세요', 'TEXT', 10);
    jest.advanceTimersByTime(outbox.DELIVERY_TIMEOUT_MS);
    expect(contents()).toEqual([['안녕하세요', 'failed']]);
  });

  it('소켓이 보내지 못하면 바로 실패로 바뀐다', () => {
    send.mockImplementationOnce(() => { throw new Error('closed'); });
    outbox.sendMessage(7, 'a', 'TEXT', 10);
    expect(contents()).toEqual([['a', 'failed']]);
  });

  it('실패로 보였어도 저장된 것이 확인되면 사라진다', () => {
    outbox.sendMessage(7, 'a', 'TEXT', 10);
    jest.advanceTimersByTime(outbox.DELIVERY_TIMEOUT_MS);
    outbox.settleOutbox(7, [saved(11, 'a')]);
    expect(contents()).toEqual([]);
  });

  it('보내기 전 메시지, 상대가 보낸 메시지와는 짝을 맞추지 않는다', () => {
    outbox.sendMessage(7, '네', 'TEXT', 10);
    outbox.settleOutbox(7, [saved(10, '네'), saved(11, '네', { senderId: 2 }), saved(12, '네', { type: 'IMAGE' })]);
    expect(contents()).toHaveLength(1);
  });

  it('같은 글을 두 번 보내면 저장된 수만큼만 사라진다', () => {
    outbox.sendMessage(7, '네', 'TEXT', 10);
    outbox.sendMessage(7, '네', 'TEXT', 10);
    outbox.settleOutbox(7, [saved(11, '네')]);
    outbox.settleOutbox(7, [saved(11, '네')]);
    expect(contents()).toHaveLength(1);
    outbox.settleOutbox(7, [saved(11, '네'), saved(12, '네')]);
    expect(contents()).toHaveLength(0);
  });

  it('연락처가 가려져 저장된 글도 알아본다', () => {
    expect(outbox.isSameContent('연락은 010-1234-5678로 주세요', '연락은 [가려짐]로 주세요')).toBe(true);
    expect(outbox.isSameContent('010-1234-5678 또는 a@b.co', '[가려짐] 또는 [가려짐]')).toBe(true);
    expect(outbox.isSameContent('다른 글이에요', '연락은 [가려짐]로 주세요')).toBe(false);
    expect(outbox.isSameContent('가나', '가나[가려짐]가나')).toBe(false);
  });

  it('방마다 따로 두고, 바뀔 때만 새 값을 준다', () => {
    const listener = jest.fn();
    const stop = outbox.subscribeOutbox(listener);
    expect(outbox.getOutbox(7)).toBe(outbox.getOutbox(undefined));
    outbox.sendMessage(7, 'a', 'TEXT', 0);
    outbox.sendMessage(8, 'b', 'IMAGE', 0);
    expect(outbox.getOutbox(7)).toBe(outbox.getOutbox(7));
    outbox.removeOutgoing(7, outbox.getOutbox(7)[0].messageId);
    expect([outbox.getOutbox(7).length, outbox.getOutbox(8).length]).toEqual([0, 1]);
    expect(listener).toHaveBeenCalledTimes(3);
    stop();
  });

  it('로그아웃하면 비우고, 토큰만 새로 받으면 유지한다', () => {
    outbox.sendMessage(7, 'a', 'TEXT', 0);
    tokens.setTokens(jwt(1, 2), 'r2');
    expect(contents()).toHaveLength(1);
    tokens.clearTokens();
    expect(contents()).toHaveLength(0);
  });
});
