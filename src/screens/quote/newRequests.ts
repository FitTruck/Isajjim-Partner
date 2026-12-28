import type { getQuoteRequests } from '../../api/quoteApi';
import { parseTime } from '../../domain/format';
import { allPages } from '../my/paging';

/** 받은 순서의 역순으로 조회한다. 24시간보다 오래된 요청에는 견적을 보낼 수 없다. */
export async function loadNewRequests(fetchPage: typeof getQuoteRequests, now = Date.now()) {
  const cutoff = now - 24 * 60 * 60_000;
  const requests = await allPages(async page => {
    const result = await fetchPage('RECEIVED', page, 100);
    const oldest = result.content.at(-1);
    if (oldest && parseTime(oldest.createdDate) <= cutoff) return { ...result, last: true };
    return result;
  }, request => request.quoteRequestId);
  return requests.filter(request => request.canSendQuote);
}
