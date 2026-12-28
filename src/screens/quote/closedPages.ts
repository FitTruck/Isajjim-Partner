import type { PageResult } from '../../hooks/usePages';
import type { Page, QuoteRequest, QuoteStatus } from '../../types/quote';

const STATUSES = ['CLOSED', 'DECLINED', 'CANCELED'] as const satisfies readonly QuoteStatus[];

export interface Received { items: QuoteRequest[]; last: boolean; pages: number }

// 서버 시각은 마이크로초까지 있고 형식이 같아 글자 그대로 비교한다.
export function newestFirst(a: QuoteRequest, b: QuoteRequest): number {
  if (a.createdDate !== b.createdDate) return a.createdDate > b.createdDate ? -1 : 1;
  return b.quoteRequestId - a.quoteRequestId;
}

/** 목록들을 최신순으로 합친다. 아직 받지 않은 쪽의 항목이 앞에 끼어들 수 있는 자리부터는 잘라 둔다. */
export function mergeNewest(lists: Received[]): QuoteRequest[] {
  const unique = new Map(lists.flatMap(list => list.items).map(item => [item.quoteRequestId, item]));
  const oldest = lists.filter(list => !list.last).flatMap(list => [...list.items].sort(newestFirst).slice(-1));
  return [...unique.values()].sort(newestFirst)
    .filter(item => oldest.every(boundary => newestFirst(item, boundary) <= 0));
}

/**
 * 마감 목록의 usePages용 load. n쪽을 부르면 처음부터 n쪽까지 합친 결과를 돌려준다.
 * 이미 보여준 항목은 usePages가 걸러내므로, 같은 쪽을 다시 불러도 빠지는 항목이 없다.
 */
export function closedPages(fetchPage: (status: QuoteStatus, page: number) => Promise<Page<QuoteRequest>>) {
  let received: Received[] = [];
  let session = 0;
  return async (page: number): Promise<PageResult<QuoteRequest>> => {
    if (page === 0) session++;
    const current = session;
    const before = page === 0 ? STATUSES.map((): Received => ({ items: [], last: false, pages: 0 })) : received;
    const next = await Promise.all(before.map(async (list, i) => {
      if (list.last || list.pages > page) return list;
      const { content, last } = await fetchPage(STATUSES[i], page);
      return { items: [...list.items, ...content], last, pages: page + 1 };
    }));
    // 새로 고친 뒤에 늦게 온 응답이 새 목록을 덮지 않게 한다.
    if (current === session) received = next;
    return { items: mergeNewest(next), last: next.every(list => list.last) };
  };
}
