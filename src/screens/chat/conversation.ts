import { dayOf, formatClock, formatDayWithWeekday, parseTime } from '../../domain/format';
import type { ChatMessage } from '../../types/chat';

export const MAX_PHOTOS = 4;

export interface ConversationMessage extends ChatMessage {
  /** 서버에 저장된 메시지에는 없다. */
  delivery?: 'sending' | 'failed';
}

export interface MessageGroup {
  message: ConversationMessage;
  photos: string[];
  /** 날짜가 바뀐 첫 묶음에만 있다. */
  day?: string;
  /** 같은 사람이 같은 분에 이어서 보내면 마지막 묶음에만 적는다. */
  time: string;
}

const minuteOf = ({ createdAt }: ChatMessage) => Math.floor(parseTime(createdAt) / 60_000);
const dayNumber = ({ createdAt }: ChatMessage) => dayOf(parseTime(createdAt));

function continues(previous: ConversationMessage, next: ConversationMessage) {
  return previous.senderId === next.senderId && !previous.delivery && !next.delivery
    && minuteOf(previous) === minuteOf(next);
}

function bundlePhotos(messages: ConversationMessage[]): ConversationMessage[][] {
  const bundles: ConversationMessage[][] = [];
  for (const message of messages) {
    const last = bundles.at(-1);
    const joins = last && message.type === 'IMAGE' && last[0].type === 'IMAGE'
      && last.length < MAX_PHOTOS && continues(last[last.length - 1], message);
    if (joins) bundles[bundles.length - 1] = [...last, message];
    else bundles.push([message]);
  }
  return bundles;
}

export function groupMessages(messages: ConversationMessage[]): MessageGroup[] {
  const bundles = bundlePhotos(messages);
  return bundles.map((bundle, index) => {
    const message = bundle[0];
    const last = bundle[bundle.length - 1];
    const previous = bundles[index - 1]?.at(-1);
    const next = bundles[index + 1]?.[0];
    return {
      message,
      photos: message.type === 'IMAGE' ? bundle.map(({ content }) => content) : [],
      day: previous && dayNumber(previous) === dayNumber(message) ? undefined : formatDayWithWeekday(dayNumber(message)),
      time: next && continues(last, next) ? '' : formatClock(parseTime(last.createdAt)),
    };
  });
}
