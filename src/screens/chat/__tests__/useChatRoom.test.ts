import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ChatMessage, ChatMessagePage, ChatRoom } from '../../../types/chat';

let mockLeave: () => void;
let mockChange: (state: string) => void;
let mockReceive: (message: ChatMessage) => void;
let mockReconnect: () => void;

jest.mock('react', () => ({
  useState: (value: unknown) => [value, jest.fn()],
  useRef: (current: unknown) => ({ current }),
  useEffect: (effect: () => () => void) => { mockLeave = effect(); },
}));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: (_: string, change: typeof mockChange) => {
      mockChange = change;
      return { remove: jest.fn() };
    },
  },
}));
jest.mock('../../../api/chatSocket', () => ({
  chatSocket: {
    connected: false,
    subscribe: (_: string, receive: typeof mockReceive, subscribed: typeof mockReconnect) => {
      mockReceive = receive;
      mockReconnect = subscribed;
      return jest.fn();
    },
  },
}));
jest.mock('../../../api/chatApi', () => ({
  getRoom: jest.fn(), getMessages: jest.fn(), markRead: jest.fn(), openRoom: jest.fn(),
}));

const { useChatRoom } = require('../useChatRoom') as typeof import('../useChatRoom');
const { AppState } = require('react-native');
const api = jest.mocked(require('../../../api/chatApi') as typeof import('../../../api/chatApi'));
const room: ChatRoom = { roomId: 7, targetId: 1, creatorId: 2, target: { name: '고객' }, unreadCount: 1 };
const message: ChatMessage = {
  roomId: 7, messageId: 1, senderId: 1, content: '안녕하세요', type: 'TEXT', createdAt: '2026-11-10T14:04:00',
};
const page: ChatMessagePage = { messages: [message], hasNext: false, size: 30, page: 0 };
const settle = () => new Promise<void>(resolve => setImmediate(resolve));
function change(state: string) {
  AppState.currentState = state;
  mockChange(state);
}

describe('채팅방 읽음 처리', () => {
  beforeEach(() => {
    AppState.currentState = 'active';
    jest.resetAllMocks();
    api.getRoom.mockResolvedValue(room);
    api.openRoom.mockResolvedValue(room);
    api.getMessages.mockResolvedValue(page);
    api.markRead.mockResolvedValue(undefined);
  });

  it('메시지 조회가 성공해도 방을 열지 못하면 실시간 메시지까지 읽지 않는다', async () => {
    api.getRoom.mockRejectedValueOnce(new Error('방 조회 실패'));
    useChatRoom({ roomId: 7 });
    await settle();
    mockReceive(message);
    expect(api.markRead).not.toHaveBeenCalled();
  });

  it('고객과 연 방에 실시간 메시지가 먼저 도착하면 목록이 보일 때까지 기다린다', async () => {
    let finish!: (value: ChatMessagePage) => void;
    api.getMessages.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    useChatRoom({ customerId: 1 });
    await settle();
    mockReceive(message);
    expect(api.markRead).not.toHaveBeenCalled();
    finish(page);
    await settle();
    expect(api.markRead).toHaveBeenCalledTimes(1);
    expect(api.markRead).toHaveBeenCalledWith(7);
    mockReceive({ ...message, messageId: 2 });
    expect(api.markRead).toHaveBeenCalledTimes(2);
  });

  it('소켓이 끊긴 채 앱에 돌아와 최신 메시지를 받기 전에 나가면 읽지 않는다', async () => {
    useChatRoom({ roomId: 7 });
    await settle();
    expect(api.markRead).toHaveBeenCalledTimes(1);
    change('background');
    mockReceive(message);
    change('active');
    expect(api.getMessages).toHaveBeenCalledTimes(2);
    mockLeave();
    await settle();
    expect(api.markRead).toHaveBeenCalledTimes(1);
  });

  it('이전 응답이 늦게 와도 앱 복귀 후 방을 다시 불러오지 못하면 읽지 않는다', async () => {
    useChatRoom({ roomId: 7 });
    change('background');
    api.getRoom.mockRejectedValueOnce(new Error('방 조회 실패'));
    change('active');
    await settle();
    mockReceive(message);
    expect(api.markRead).not.toHaveBeenCalled();
    change('background');
    change('active');
    await settle();
    expect(api.markRead).toHaveBeenCalledTimes(1);
  });

  it('앱 복귀 후 메시지 조회가 실패하면 재연결로 목록을 복구해야 읽는다', async () => {
    useChatRoom({ roomId: 7 });
    await settle();
    change('background');
    api.getMessages.mockRejectedValueOnce(new Error('메시지 조회 실패'));
    change('active');
    await settle();
    mockReceive(message);
    expect(api.markRead).toHaveBeenCalledTimes(1);
    mockReconnect();
    await settle();
    expect(api.markRead).toHaveBeenCalledTimes(2);
  });
});
