import { describe, expect, it } from '@jest/globals';
import type { Page, QuoteRequest, QuoteStatus } from '../../../types/quote';
import { closedPages, mergeNewest } from '../closedPages';
import { quoteRequest } from '../testFixture';

const at = (quoteRequestId: number, day: number) =>
  quoteRequest({ quoteRequestId, createdDate: `2026-11-${String(day).padStart(2, '0')}T10:00:00` });
const ids = (items: QuoteRequest[]) => items.map(item => item.quoteRequestId);

type Pages = Partial<Record<QuoteStatus, QuoteRequest[][]>>;
const server = (pages: Pages) => async (status: QuoteStatus, page: number): Promise<Page<QuoteRequest>> => {
  const all = pages[status] ?? [];
  return { content: all[page] ?? [], last: page >= all.length - 1, totalElements: all.flat().length };
};

describe('마감 목록 합치기', () => {
  it('최신순으로, 같은 시각이면 id가 큰 것부터 놓는다', () => {
    const lists = [{ items: [at(1, 9)], last: true, pages: 1 }, { items: [at(3, 9), at(2, 5)], last: true, pages: 1 }];
    expect(ids(mergeNewest(lists))).toEqual([3, 1, 2]);
  });

  it('소수점 아래 시각까지 비교한다', () => {
    const later = quoteRequest({ quoteRequestId: 1, createdDate: '2026-11-09T10:00:00.5' });
    expect(ids(mergeNewest([{ items: [at(2, 9)], last: true, pages: 1 }, { items: [later], last: true, pages: 1 }]))).toEqual([1, 2]);
  });

  it('더 받을 목록이 있으면 그보다 오래된 항목은 미룬다', async () => {
    const load = closedPages(server({ CLOSED: [[at(9, 20), at(8, 18)], [at(5, 10)]], DECLINED: [[at(7, 15), at(2, 2)]] }));
    const first = await load(0);
    expect(ids(first.items)).toEqual([9, 8]);
    expect(first.last).toBe(false);
    const second = await load(1);
    expect(ids(second.items)).toEqual([9, 8, 7, 5, 2]);
    expect(second.last).toBe(true);
  });

  it('비어 있으면 끝난 목록이다', async () => {
    expect(await closedPages(server({}))(0)).toEqual({ items: [], last: true });
  });

  it('한 목록이라도 실패하면 같은 쪽을 처음부터 다시 받는다', async () => {
    const source = server({ CLOSED: [[at(9, 20)], [at(5, 10)]], CANCELED: [[at(8, 19)], [at(4, 9)]] });
    let broken = true;
    const load = closedPages(async (status, page) => {
      if (broken && page === 1 && status === 'CANCELED') throw new Error('offline');
      return source(status, page);
    });
    await load(0);
    await expect(load(1)).rejects.toThrow('offline');
    broken = false;
    expect(ids((await load(1)).items)).toEqual([9, 8, 5, 4]);
  });

  it('새로 고친 뒤 늦게 온 응답은 목록을 바꾸지 않는다', async () => {
    let release = () => {};
    const waiting = new Promise<void>(resolve => { release = resolve; });
    let pages: Pages = { CLOSED: [[at(9, 20)], [at(1, 1)]] };
    const load = closedPages(async (status, page) => {
      const answer = server(pages)(status, page);
      if (page === 1 && ids(pages.CLOSED![0])[0] === 9) await waiting;
      return answer;
    });
    await load(0);
    const late = load(1);
    pages = { CLOSED: [[at(10, 21)], [at(9, 20)]] };
    await load(0);
    release();
    await late;
    expect(ids((await load(1)).items)).toEqual([10, 9]);
  });
});
