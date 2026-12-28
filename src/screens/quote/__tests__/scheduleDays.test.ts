import { expect, it } from '@jest/globals';
import { parseDay, parseTime } from '../../../domain/format';
import { quoteRequest } from '../testFixture';
import { completedDays, loadUpcoming, upcomingDays } from '../scheduleDays';

const now = parseTime('2026-11-11T00:30:00');

it('모든 쪽에서 기한이 지난 예약과 먼 미래의 예약을 중복 없이 이사일 순으로 보여준다', async () => {
  const selected = (quoteRequestId: number, movingDate: string) =>
    quoteRequest({ quoteRequestId, status: 'SELECTED', movingDate });
  const future = selected(3, '2028-12-31');
  const days = await loadUpcoming(async (status, page) => {
    expect(status).toBe('SELECTED');
    return page === 0
      ? { content: [future, selected(2, '2026-11-11')], last: false, totalElements: 3 }
      : { content: [future, selected(1, '2025-01-01')], last: true, totalElements: 3 };
  });
  expect(days.map(group => group.day)).toEqual(['2025-01-01', '2026-11-11', '2028-12-31'].map(parseDay));
  expect(days.flatMap(group => group.items.map(item => item.quoteRequestId))).toEqual([1, 2, 3]);
});

it('날짜가 지난 예약을 맨 위에 두고 예약이 아닌 것은 뺀다', () => {
  const days = upcomingDays([
    quoteRequest({ quoteRequestId: 1, status: 'SELECTED', movingDate: '2026-11-24' }),
    quoteRequest({ quoteRequestId: 2, status: 'SELECTED', movingDate: '2026-11-11' }),
    quoteRequest({ quoteRequestId: 3, status: 'SELECTED', movingDate: '2026-11-09' }),
    quoteRequest({ quoteRequestId: 4, status: 'COMPLETED', movingDate: '2026-11-10' }),
  ], now);
  expect(days.map(day => day.title)).toEqual(['11월 9일 월요일', '오늘', '11월 24일 화요일']);
});

it('다음 쪽에서 온 같은 날의 이사를 한 묶음에 넣고 최근 날짜부터 보여준다', () => {
  const done = (quoteRequestId: number, completedAt: string) => quoteRequest({ quoteRequestId, status: 'COMPLETED', completedAt });
  const days = completedDays([
    done(9, '2026-11-02T10:00:00'), done(8, '2026-11-10T09:00:00'), done(7, '2026-11-02T18:00:00'), done(6, '2026-11-10T23:59:00'),
  ], now);
  expect(days.map(day => [day.title, day.items.map(item => item.quoteRequestId)]))
    .toEqual([['11월 10일 화요일', [6, 8]], ['11월 2일 월요일', [7, 9]]]);
});
