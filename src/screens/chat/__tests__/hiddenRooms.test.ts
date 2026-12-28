import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ChatRoom } from '../../../types/chat';

const mockSaved = new Map<string, string>();
let mockUserId = 1;
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (key: string) => mockSaved.get(key) ?? null,
    setItem: async (key: string, value: string) => { mockSaved.set(key, value); },
  },
}));
jest.mock('../../../auth/tokenStorage', () => ({ getMyUserId: () => mockUserId }));

import { hideRooms, readHiddenRooms, searchRooms, visibleRooms } from '../hiddenRooms';

const room = (roomId: number, lastMessageAt?: string, extra: Partial<ChatRoom> = {}): ChatRoom => ({
  roomId, creatorId: 1, targetId: 2, target: { name: '이효재' }, unreadCount: 0, lastMessageAt, ...extra,
});
const ids = (rooms: ChatRoom[]) => rooms.map(({ roomId }) => roomId);

describe('숨긴 채팅방', () => {
  beforeEach(() => { mockSaved.clear(); mockUserId = 1; });

  it('숨긴 뒤 새 메시지가 오면 다시 보인다', async () => {
    await hideRooms([room(1, '2026-11-10T14:04:00.123456')]);
    const hidden = await readHiddenRooms();
    expect(ids(visibleRooms([room(1, '2026-11-10T14:04:00.123456'), room(2)], hidden))).toEqual([2]);
    expect(ids(visibleRooms([room(1, '2026-11-10T14:05:00')], hidden))).toEqual([1]);
  });

  it('대화가 없던 방은 첫 메시지가 오면 다시 보인다', async () => {
    await hideRooms([room(1)]);
    const hidden = await readHiddenRooms();
    expect(visibleRooms([room(1)], hidden)).toEqual([]);
    expect(ids(visibleRooms([room(1, '2026-11-10T14:04:00')], hidden))).toEqual([1]);
  });

  it('전에 숨긴 방을 유지하고 사용자마다 따로 저장한다', async () => {
    await hideRooms([room(1)]);
    await hideRooms([room(2)]);
    expect(visibleRooms([room(1), room(2)], await readHiddenRooms())).toEqual([]);
    mockUserId = 2;
    expect(await readHiddenRooms()).toEqual({});
  });

  it('저장된 값이 깨져 있으면 모두 보여준다', async () => {
    mockSaved.set('hiddenRooms:1', '{');
    expect(await readHiddenRooms()).toEqual({});
  });
});

describe('채팅방 검색', () => {
  const rooms = [
    room(1, undefined, { lastMessageContent: '사다리차 비용도 포함인가요?' }),
    room(2, undefined, { target: { name: 'Kim' } }),
  ];
  it('고객 이름과 마지막 대화를 찾는다', () => {
    expect(ids(searchRooms(rooms, '사다리차'))).toEqual([1]);
    expect(ids(searchRooms(rooms, ' kim '))).toEqual([2]);
    expect(ids(searchRooms(rooms, ' '))).toEqual([1, 2]);
    expect(searchRooms(rooms, '없는 말')).toEqual([]);
  });
});
