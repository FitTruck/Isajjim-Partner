import { describe, expect, it } from '@jest/globals';
import type { QuoteRequest } from '../../../types/quote';
import type { Settlement } from '../../../types/settlement';
import { allPages, findMoves, findSettlement } from '../paging';

function serve<T>(pages: T[][]) {
  const requested: number[] = [];
  const load = async (page: number) => {
    requested.push(page);
    return { content: pages[page] ?? [], last: page >= pages.length - 1, totalElements: pages.flat().length };
  };
  return { requested, load };
}
const move = (quoteRequestId: number) => ({ quoteRequestId }) as QuoteRequest;

describe('findSettlement', () => {
  const pending: Settlement = {
    settlementId: 7, quoteRequestId: 23, paidAmount: 100000, feeAmount: 5000, payoutAmount: 95000,
    status: 'PENDING', dueDate: '2027-01-05',
  };

  it('다시 조회하면 쪽이 밀려도 같은 정산의 입금 완료 상태를 가져온다', async () => {
    const pages = [[pending]];
    const { requested, load } = serve(pages);
    expect(await findSettlement({ settlementId: 7 }, load)).toEqual(pending);
    const paid = { ...pending, status: 'PAID' as const, paidOutAt: '2027-01-05T10:00:00' };
    pages.splice(0, 1, [{ ...pending, settlementId: 8 }], [paid], [{ ...pending, settlementId: 6 }]);
    expect(await findSettlement({ settlementId: 7 }, load)).toEqual(paid);
    expect(requested).toEqual([0, 0, 1]);
  });

  it('완료한 이사는 정산 번호가 같은 다른 건을 건너뛰고 견적 요청 번호로 찾는다', async () => {
    const other = { ...pending, settlementId: 23, quoteRequestId: 11 };
    const { requested, load } = serve([[other], [pending], []]);
    expect(await findSettlement({ quoteRequestId: 23 }, load)).toEqual(pending);
    expect(requested).toEqual([0, 1]);
  });

  it('정산이 사라지면 다른 정산이나 이전 값을 보여주지 않는다', async () => {
    expect(await findSettlement({ settlementId: 23 }, serve([[pending]]).load)).toBeNull();
    expect(await findSettlement({ quoteRequestId: 7 }, serve([[pending]]).load)).toBeNull();
    expect(await findSettlement({ settlementId: 7 }, serve<Settlement>([[]]).load)).toBeNull();
  });
});

describe('allPages', () => {
  it('마지막 쪽까지 모은다', async () => {
    const { load, requested } = serve([[1, 2], [3]]);
    expect(await allPages(load, id => id)).toEqual([1, 2, 3]);
    expect(requested).toEqual([0, 1]);
  });

  it('두 쪽에 걸쳐 온 항목은 한 번만 센다', async () => {
    expect(await allPages(serve([[3, 2], [2, 1]]).load, id => id)).toEqual([3, 2, 1]);
  });

  it('내용이 없으면 빈 목록이다', async () => {
    expect(await allPages(serve<number>([[]]).load, id => id)).toEqual([]);
  });
});

describe('findMoves', () => {
  it('찾을 때까지만 쪽을 넘긴다', async () => {
    const { load, requested } = serve([[move(9), move(8)], [move(7)], [move(6)]]);
    expect([...(await findMoves([9, 7], load)).keys()]).toEqual([9, 7]);
    expect(requested).toEqual([0, 1]);
  });

  it('찾을 것이 없으면 부르지 않는다', async () => {
    const { load, requested } = serve([[move(1)]]);
    expect((await findMoves([], load)).size).toBe(0);
    expect(requested).toEqual([]);
  });

  it('끝까지 없으면 찾은 것만 돌려준다', async () => {
    expect([...(await findMoves([1, 99], serve([[move(1)]]).load)).keys()]).toEqual([1]);
  });
});
