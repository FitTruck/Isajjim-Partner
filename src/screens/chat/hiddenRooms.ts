import AsyncStorage from '@react-native-async-storage/async-storage';
import { getMyUserId } from '../../auth/tokenStorage';
import { parseTime } from '../../domain/format';
import type { ChatRoom } from '../../types/chat';

/** 방 id와 숨긴 때의 lastMessageAt. 대화가 없던 방은 빈 문자열이다. */
export type HiddenRooms = Readonly<Record<number, string>>;

const key = () => 'hiddenRooms:' + (getMyUserId() ?? 'guest');

export async function readHiddenRooms(): Promise<HiddenRooms> {
  try {
    return JSON.parse(await AsyncStorage.getItem(key()) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function withHidden(hidden: HiddenRooms, rooms: ChatRoom[]): HiddenRooms {
  return { ...hidden, ...Object.fromEntries(rooms.map(room => [room.roomId, room.lastMessageAt ?? ''])) };
}

/** 서버에 나가기 API가 없어 이 기기의 목록에서만 숨긴다. */
export async function hideRooms(rooms: ChatRoom[]): Promise<void> {
  const storageKey = key();
  await AsyncStorage.setItem(storageKey, JSON.stringify(withHidden(await readHiddenRooms(), rooms)));
}

function isHidden({ roomId, lastMessageAt }: ChatRoom, hidden: HiddenRooms): boolean {
  const hiddenAt = hidden[roomId];
  if (hiddenAt === undefined) return false;
  if (!lastMessageAt) return true;
  return hiddenAt !== '' && parseTime(lastMessageAt) <= parseTime(hiddenAt);
}

export function visibleRooms(rooms: ChatRoom[], hidden: HiddenRooms): ChatRoom[] {
  return rooms.filter(room => !isHidden(room, hidden));
}

export function searchRooms(rooms: ChatRoom[], search: string): ChatRoom[] {
  const query = search.trim().toLowerCase();
  if (!query) return rooms;
  return rooms.filter(({ target, lastMessageContent = '' }) =>
    [target.name, lastMessageContent].some(value => value.toLowerCase().includes(query)));
}
