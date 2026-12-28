import type { getQuoteRequests } from '../../api/quoteApi';
import type { QuoteRequest } from '../../types/quote';
import { dayOf, parseDay, parseTime } from '../../domain/format';
import { groupByDay, type DayGroup } from '../../domain/quote';
import { allPages } from '../my/paging';

/** 기간 제한이 있는 일정 API 대신 미완료 예약을 모두 읽어 이사일 순으로 정렬한다. */
export async function loadUpcoming(fetchPage: typeof getQuoteRequests): Promise<DayGroup<QuoteRequest>[]> {
  const items = await allPages(page => fetchPage('SELECTED', page, 100), item => item.quoteRequestId);
  return upcomingDays(items);
}

export function upcomingDays(items: QuoteRequest[], now = Date.now()): DayGroup<QuoteRequest>[] {
  const reserved = items.filter(item => item.status === 'SELECTED')
    .sort((a, b) => parseDay(a.movingDate) - parseDay(b.movingDate));
  return groupByDay(reserved, item => parseDay(item.movingDate), now);
}

const completedDay = ({ completedAt, movingDate }: QuoteRequest) =>
  completedAt ? dayOf(parseTime(completedAt)) : parseDay(movingDate);

/** 서버는 요청을 받은 순서로 준다. 받은 쪽 전체를 완료한 날짜로 다시 묶어 같은 날이 둘로 나뉘지 않게 한다. */
export function completedDays(items: QuoteRequest[], now = Date.now()): DayGroup<QuoteRequest>[] {
  const latest = [...items].sort((a, b) =>
    completedDay(b) - completedDay(a) || (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  return groupByDay(latest, completedDay, now);
}
