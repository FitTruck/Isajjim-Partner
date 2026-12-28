const KST_OFFSET_MS = 9 * 60 * 60_000;
const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 한국 날짜를 1970-01-01부터 센 날 수. 날짜끼리 비교하고 뺄 때 쓴다. */
export type DayNumber = number;

export function parseDay(isoDate: string): DayNumber {
  return Math.floor(Date.parse(isoDate.slice(0, 10) + 'T00:00:00Z') / DAY_MS);
}

export function toIsoDate(day: DayNumber): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

export function dayOf(time: number): DayNumber {
  return Math.floor((time + KST_OFFSET_MS) / DAY_MS);
}

export function today(now = Date.now()): DayNumber {
  return dayOf(now);
}

/** 서버의 LocalDateTime에는 시간대가 없다. 서버는 한국 시간으로 동작한다. */
export function parseTime(localDateTime: string): number {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(localDateTime);
  return Date.parse(hasZone ? localDateTime : localDateTime + '+09:00');
}

function parts(day: DayNumber) {
  const date = new Date(day * DAY_MS);
  return { month: date.getUTCMonth() + 1, date: date.getUTCDate(), weekday: WEEKDAYS[date.getUTCDay()] };
}

export function formatDay(day: DayNumber): string {
  const { month, date } = parts(day);
  return `${month}월 ${date}일`;
}

export function formatDayWithWeekday(day: DayNumber): string {
  return `${formatDay(day)} ${parts(day).weekday}요일`;
}

export function formatClock(time: number): string {
  const { hour, minute } = clock(time);
  return `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}:${String(minute).padStart(2, '0')}`;
}

function clock(time: number) {
  const minutes = Math.floor((time + KST_OFFSET_MS) / 60_000) % 1440;
  return { hour: Math.floor(minutes / 60), minute: minutes % 60 };
}

export interface Deadline {
  day: string;
  time: string;
}

export function deadline(time: number, now = Date.now()): Deadline {
  const { hour, minute } = clock(time);
  const midnight = hour === 0 && minute === 0;
  // 0시 마감은 전날 밤이 끝나는 때다. 날짜를 그대로 쓰면 하루 더 남은 것처럼 읽힌다.
  const day = dayOf(time) - (midnight ? 1 : 0);
  const left = day - today(now);
  return {
    day: left === 0 ? '오늘' : left === 1 ? '내일' : formatDay(day),
    time: midnight ? '밤 12시'
      : `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}시${minute ? ` ${minute}분` : ''}`,
  };
}

export function daysLeft(day: DayNumber, now = Date.now()): string {
  const left = day - today(now);
  if (left === 0) return '오늘';
  return left > 0 ? `${left}일 남음` : `${-left}일 지남`;
}

export function timeAgo(time: number, now = Date.now()): string {
  const minutes = Math.floor((now - time) / 60_000);
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return '방금';
  if (minutes < 60) return `${minutes}분 전`;
  const days = today(now) - dayOf(time);
  if (days === 0) return `${Math.floor(minutes / 60)}시간 전`;
  if (days === 1) return '어제';
  if (days < 30) return `${days}일 전`;
  if (days < 365) return `${Math.floor(days / 30)}개월 전`;
  return `${Math.floor(days / 365)}년 전`;
}

export function groupDigits(value: number | string): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function won(amount: number): string {
  return `${groupDigits(amount)}원`;
}

/** "서울 강남구 테헤란로" → "강남구 테헤란로". 카드 제목에 출발지와 도착지를 한 줄로 넣기 위해 시·도를 뺀다. */
export function shortArea(area: string): string {
  const words = area.trim().split(/\s+/);
  return words.length > 1 ? words.slice(1).join(' ') : area.trim();
}
