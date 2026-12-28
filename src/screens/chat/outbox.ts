import { chatSocket } from '../../api/chatSocket';
import { getMyUserId, subscribeUserChange } from '../../auth/tokenStorage';
import type { ChatMessage } from '../../types/chat';

// 서버는 차단된 대화의 메시지를 저장하지 않고 아무 응답도 하지 않는다. 이 시간 안에 되돌아오지 않으면 실패로 본다.
// chatSocket이 연결을 기다리는 8초보다 길어야 한다.
export const DELIVERY_TIMEOUT_MS = 10_000;
const MASK = '[가려짐]';

export interface OutgoingMessage extends ChatMessage {
  delivery: 'sending' | 'failed';
  /** 보낼 때 대화의 마지막 메시지 id. 저장된 메시지는 이보다 크다. */
  after: number;
}

const EMPTY: OutgoingMessage[] = [];
const listeners = new Set<() => void>();
let rooms: ReadonlyMap<number, OutgoingMessage[]> = new Map();
let claimed: ReadonlySet<number> = new Set();
let nextId = -1;

function update(roomId: number, messages: OutgoingMessage[]) {
  rooms = new Map(rooms).set(roomId, messages);
  listeners.forEach(listener => listener());
}

/** 서버는 예약 전 메시지의 연락처를 가려서 저장하므로 보낸 글과 저장된 글이 다를 수 있다. */
export function isSameContent(sent: string, saved: string): boolean {
  if (sent === saved) return true;
  const parts = saved.split(MASK);
  if (parts.length === 1 || !sent.startsWith(parts[0])) return false;
  const tail = parts[parts.length - 1];
  let from = parts[0].length;
  for (const part of parts.slice(1, -1)) {
    const at = sent.indexOf(part, from);
    if (at < 0) return false;
    from = at + part.length;
  }
  return sent.endsWith(tail) && sent.length - tail.length >= from;
}

/** 저장된 메시지와 짝이 맞는 것을 뺀다. 저장된 메시지 하나는 한 번만 짝이 된다. */
export function settle(outgoing: OutgoingMessage[], saved: ChatMessage[], used: ReadonlySet<number>) {
  const taken = new Set(used);
  const left = outgoing.filter(message => {
    const match = saved.find(({ messageId, senderId, type, content }) => messageId > message.after
      && !taken.has(messageId) && senderId === message.senderId && type === message.type
      && isSameContent(message.content, content));
    if (match) taken.add(match.messageId);
    return !match;
  });
  return { left, taken };
}

export function subscribeOutbox(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getOutbox(roomId?: number): OutgoingMessage[] {
  return (roomId != null && rooms.get(roomId)) || EMPTY;
}

export function settleOutbox(roomId: number, saved: ChatMessage[]) {
  const outgoing = getOutbox(roomId);
  if (!outgoing.length) return;
  const { left, taken } = settle(outgoing, saved, claimed);
  if (left.length === outgoing.length) return;
  claimed = taken;
  update(roomId, left);
}

export function sendMessage(roomId: number, content: string, type: ChatMessage['type'], after: number) {
  const messageId = nextId--;
  const message: OutgoingMessage = {
    messageId, roomId, content, type, after, delivery: 'sending',
    senderId: getMyUserId() ?? 0, createdAt: new Date().toISOString(),
  };
  update(roomId, [...getOutbox(roomId), message]);

  const fail = () => {
    const outgoing = getOutbox(roomId);
    if (!outgoing.some(item => item.messageId === messageId && item.delivery === 'sending')) return;
    update(roomId, outgoing.map(item => item.messageId === messageId ? { ...item, delivery: 'failed' } : item));
  };
  setTimeout(fail, DELIVERY_TIMEOUT_MS);
  try {
    chatSocket.send(roomId, content, type, fail);
  } catch {
    fail();
  }
}

export function removeOutgoing(roomId: number, messageId: number) {
  update(roomId, getOutbox(roomId).filter(message => message.messageId !== messageId));
}

subscribeUserChange(() => {
  rooms = new Map();
  claimed = new Set();
  listeners.forEach(listener => listener());
});
