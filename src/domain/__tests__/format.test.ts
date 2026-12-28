import { describe, expect, it } from '@jest/globals';
import {
  daysLeft, deadline, formatClock, formatDayWithWeekday, parseDay, parseTime, shortArea, timeAgo, toIsoDate, today, won,
} from '../format';

const at = (text: string) => parseTime(text);

describe('한국 시간', () => {
  it('시간대가 없는 서버 시각을 한국 시간으로 읽는다', () => {
    expect(parseTime('2026-11-11T09:00:00')).toBe(Date.parse('2026-11-11T00:00:00Z'));
    expect(parseTime('2026-11-11T09:00:00Z')).toBe(Date.parse('2026-11-11T09:00:00Z'));
  });

  it('한국 자정에 날짜가 바뀐다', () => {
    expect(toIsoDate(today(at('2026-11-11T00:00:00')))).toBe('2026-11-11');
    expect(toIsoDate(today(at('2026-11-10T23:59:59')))).toBe('2026-11-10');
  });

  it('요일과 시각을 적는다', () => {
    expect(formatDayWithWeekday(parseDay('2026-11-24'))).toBe('11월 24일 화요일');
    expect(formatClock(at('2026-11-11T00:05:00'))).toBe('오전 12:05');
    expect(formatClock(at('2026-11-11T14:04:00'))).toBe('오후 2:04');
  });
});

describe('마감 시각', () => {
  const now = at('2026-11-11T10:00:00');
  it.each([
    ['2026-11-11T18:00:00', '오늘', '오후 6시'],
    ['2026-11-12T11:30:00', '내일', '오전 11시 30분'],
    ['2026-11-20T12:00:00', '11월 20일', '오후 12시'],
    ['2026-11-12T00:00:00', '오늘', '밤 12시'],
  ])('%s', (time, day, clock) => {
    expect(deadline(at(time), now)).toEqual({ day, time: clock });
  });
});

it('남은 날과 지난 시간을 적는다', () => {
  const now = at('2026-11-11T10:00:00');
  expect(daysLeft(parseDay('2026-11-24'), now)).toBe('13일 남음');
  expect(daysLeft(parseDay('2026-11-11'), now)).toBe('오늘');
  expect(daysLeft(parseDay('2026-11-09'), now)).toBe('2일 지남');
  expect(timeAgo(at('2026-11-11T09:59:30'), now)).toBe('방금');
  expect(timeAgo(at('2026-11-11T09:40:00'), now)).toBe('20분 전');
  expect(timeAgo(at('2026-11-10T23:00:00'), now)).toBe('어제');
  expect(timeAgo(at('2026-11-08T09:00:00'), now)).toBe('3일 전');
  expect(timeAgo(NaN, now)).toBe('');
});

it('금액과 지역을 줄여 적는다', () => {
  expect(won(1150000)).toBe('1,150,000원');
  expect(shortArea('서울 강남구 테헤란로')).toBe('강남구 테헤란로');
  expect(shortArea('세종')).toBe('세종');
});
