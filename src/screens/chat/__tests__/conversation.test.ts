import { describe, expect, it } from '@jest/globals';
import { groupMessages, type ConversationMessage } from '../conversation';

let id = 0;
const message = (createdAt: string, extra: Partial<ConversationMessage> = {}): ConversationMessage => ({
  messageId: ++id, roomId: 1, senderId: 1, content: String(id), type: 'TEXT', createdAt, ...extra,
});
const photo = (createdAt: string, extra: Partial<ConversationMessage> = {}) => message(createdAt, { type: 'IMAGE', ...extra });

describe('대화 묶기', () => {
  it('한국 날짜가 바뀔 때만 날짜를 적는다', () => {
    const groups = groupMessages([
      message('2026-11-10T14:04:00'), message('2026-11-10T23:59:59'), message('2026-11-11T00:00:00'),
    ]);
    expect(groups.map(group => group.day)).toEqual(['11월 10일 화요일', undefined, '11월 11일 수요일']);
  });

  it('앱이 만든 UTC 시각도 한국 시간으로 적는다', () => {
    const [saved, unsent] = groupMessages([
      message('2026-11-10T14:04:00'), message('2026-11-10T05:06:00.000Z', { delivery: 'failed' }),
    ]);
    expect([saved.time, unsent.time, unsent.day]).toEqual(['오후 2:04', '오후 2:06', undefined]);
  });

  it('같은 사람이 같은 분에 이어 보내면 시각은 마지막에만 적는다', () => {
    const groups = groupMessages([
      message('2026-11-10T14:04:01'), message('2026-11-10T14:04:50'), message('2026-11-10T14:04:55', { senderId: 2 }),
    ]);
    expect(groups.map(group => group.time)).toEqual(['', '오후 2:04', '오후 2:04']);
  });

  it('이어 보낸 사진은 4장까지 한 묶음으로 보여준다', () => {
    const at = '2026-11-10T14:04:00';
    const groups = groupMessages([photo(at), photo(at), photo(at), photo(at), photo(at), message(at)]);
    expect(groups.map(group => group.photos.length)).toEqual([4, 1, 0]);
  });

  it('보내지 못한 사진은 따로 두어 하나씩 다시 보낼 수 있다', () => {
    const at = '2026-11-10T14:04:00';
    const groups = groupMessages([photo(at), photo(at, { delivery: 'failed' }), photo(at, { delivery: 'failed' })]);
    expect(groups.map(group => group.photos.length)).toEqual([1, 1, 1]);
  });

  it('받은 메시지를 바꾸지 않는다', () => {
    const messages = [photo('2026-11-10T14:04:00'), photo('2026-11-10T14:04:01')].map(item => Object.freeze(item));
    expect(() => groupMessages(Object.freeze(messages) as ConversationMessage[])).not.toThrow();
  });
});
