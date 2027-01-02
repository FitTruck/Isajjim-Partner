import { describe, expect, it } from '@jest/globals';
import { parseTime } from '../../../domain/format';
import type { QuoteDetail, QuoteRequest } from '../../../types/quote';
import { closedReason, detailView, sheetText } from '../detailView';
import { quoteRequest } from '../testFixture';

const now = parseTime('2026-11-11T10:00:00');
const estimate = { estimateId: 1, items: [{ category: 'TRUCK' as const, itemType: 'TRUCK_5_TON' as const, quantity: 1 }] };
const detail = (over: Partial<QuoteRequest>, rest: Partial<QuoteDetail> = { estimate }): QuoteDetail => ({ request: quoteRequest(over), ...rest });
const view = (over: Partial<QuoteRequest>, requested = false) => detailView(detail(over), requested, now);
const actions = (over: Partial<QuoteRequest>, requested = false) => view(over, requested).buttons.map(button => button.action);

describe('상태마다 할 수 있는 일', () => {
  it.each<[Partial<QuoteRequest>, string, string[]]>([
    [{}, '견적 요청 상세', ['write', 'decline']],
    [{ canSendQuote: false }, '견적 요청 상세', ['decline']],
    [{ status: 'DECLINED' }, '견적 요청 상세', ['write']],
    [{ status: 'DECLINED', canSendQuote: false }, '견적 요청 상세', []],
    [{ status: 'SENT' }, '보낸 견적', ['write', 'withdraw']],
    [{ status: 'SENT', canSendQuote: false }, '보낸 견적', ['withdraw']],
    [{ status: 'SELECTED', canSendQuote: false }, '이사 상세', ['price-change', 'cancel']],
    [{ status: 'SELECTED', canSendQuote: false, movingDate: '2026-11-11' }, '이사 상세', ['request-completion']],
    [{ status: 'COMPLETED', canSendQuote: false }, '이사 상세', []],
    [{ status: 'CLOSED', canSendQuote: false }, '견적 요청 상세', []],
    [{ status: 'CANCELED', canSendQuote: false }, '이사 상세', []],
  ])('%j', (over, title, expected) => {
    expect(view(over).title).toBe(title);
    expect(actions(over)).toEqual(expected);
  });

  it.each(['RECEIVED', 'DECLINED', 'SENT'] as const)('같은 날 예약된 이사가 있으면 그 까닭을 알린다 (%s)', status => {
    expect(view({ status, canSendQuote: false, dayBooked: true }).notice).toContain('그날 이미 예약된 이사가 있어요');
  });

  it('쉬는 날이면 그 까닭과 다시 보내는 방법을 알린다', () => {
    const closed = { canSendQuote: false, dayClosed: true };
    expect(view(closed).notice).toEqual(['쉬는 날로 정한 날이에요', '쉬는 날을 바꾸면 견적을 보낼 수 있어요']);
    expect(view({ ...closed, status: 'SENT' }).notice).toContain('고객도 지금은 이 견적을 고를 수 없어요');
    expect(sheetText('withdraw', quoteRequest(closed), now).lines.at(-1)).toMatch(/^쉬는 날을 바꾸고/);
  });

  it('트럭이 부족하면 그 까닭과 다시 보내는 방법을 알린다', () => {
    const short = { canSendQuote: false, shortOfTrucks: true };
    expect(view(short).notice).toEqual(['이 이사에 필요한 트럭이 부족해요', '보유 트럭을 고치면 견적을 보낼 수 있어요']);
    expect(view({ ...short, status: 'SENT' }).notice).toContain('고객도 지금은 이 견적을 고를 수 없어요');
    expect(sheetText('withdraw', quoteRequest(short), now).lines.at(-1)).toMatch(/^보유 트럭을 고치고/);
  });

  it.each(['dayClosed', 'shortOfTrucks'])('기한이 지난 요청에는 다시 보낼 수 있다고 적지 않는다 (%s)', reason => {
    expect(view({ canSendQuote: false, [reason]: true, expiresAt: '2026-11-11T09:00:00' }).notice)
      .toEqual(['견적을 보낼 수 있는 기한이 지났어요']);
  });

  it('보낼 수 있을 때는 안내 없이 기한만 적는다', () => {
    expect(view({}).notice).toEqual([]);
    expect(view({}).status).toBe('오늘 오후 6시까지');
  });

  it('예약된 이사는 운반 차량을, 그 밖에는 이사 규모를 보여준다', () => {
    expect(view({ status: 'SELECTED' }).rows).toEqual([
      { label: '이사 예정일', value: '11월 24일 화요일' }, { label: '운반 차량', value: '5톤 트럭 1대' }]);
    expect(view({ status: 'SENT', price: 1150000 }).rows[1]).toEqual({ label: '이사 규모', value: '가정 이사' });
  });

  it('완료를 요청한 뒤에는 회색 버튼으로 다시 요청한다', () => {
    expect(view({ status: 'SELECTED', movingDate: '2026-11-11' }, true).buttons)
      .toEqual([{ label: '한 번 더 요청하기', action: 'request-completion', kind: 'gray' }]);
  });

  it('완료된 이사는 앱 결제 금액이 있을 때만 정산 내역을 안내한다', () => {
    const completed = detail({ status: 'COMPLETED', price: 1150000 });
    const payment = { paidAmount: 0, unpaidAmount: 1150000, refundAmount: 0, confirming: false };
    expect(detailView({ ...completed, payment }, false, now).notice).toEqual(['고객이 이사 완료를 확인했어요']);
    const paid = { ...payment, paidAmount: 1150000, unpaidAmount: 0 };
    expect(detailView({ ...completed, payment: paid }, false, now).notice).toContain('입금 날짜는 정산 내역에서 볼 수 있어요');
  });

  it.each(['2026-11-11', '2026-11-09'])('이사 당일과 이후에도 금액 변경과 취소가 가능하다 (%s)', movingDate => {
    const current = view({ status: 'SELECTED', movingDate, canSendQuote: false });
    expect(current.buttons.map(button => button.action)).toEqual(['request-completion']);
    expect(current.inlineButtons?.map(button => button.action)).toEqual(['price-change', 'cancel']);
  });

  it('이사 당일에도 고객이 아직 승인하지 않은 변경 금액을 표시하고 고칠 수 있다', () => {
    const current = view({ status: 'SELECTED', movingDate: '2026-11-11', proposedPrice: 1250000 }, true);
    expect(current.notice.join(' ')).toContain('1,250,000원');
    expect(current.inlineButtons?.[0].label).toBe('요청 금액 고치기');
  });
});

describe('견적을 보낼 수 없는 까닭', () => {
  const first = (over: Partial<QuoteRequest>, rest?: Partial<QuoteDetail>) => closedReason(detail(over, rest), now)[0];

  it('기한이 지난 것과 견적이 다 찬 것을 구분한다', () => {
    expect(first({ expiresAt: '2026-11-11T10:00:00' })).toBe('견적을 보낼 수 있는 기한이 지났어요');
    expect(first({})).toBe('받을 수 있는 견적이 모두 찼어요');
  });

  it('넘긴 요청이 그사이 마감되면 마감으로 알린다', () => {
    expect(first({ status: 'DECLINED' }, {})).toBe('요청이 마감됐어요');
  });
});

describe('확인 시트', () => {
  const lastLine = (action: 'decline' | 'withdraw', over: Partial<QuoteRequest>) =>
    sheetText(action, quoteRequest(over), now).lines.at(-1);
  const booked = { canSendQuote: false, dayBooked: true };
  const expired = { canSendQuote: false, expiresAt: '2026-11-11T09:00:00' };

  it.each(['decline', 'withdraw'] as const)('%s: 다시 보낼 수 있는 조건을 사실대로 적는다', action => {
    expect(lastLine(action, {})).toMatch(/^기한 안에는 다시/);
    expect(lastLine(action, booked)).toBe('그날 예약이 취소되고 견적 자리가 남아 있으면 기한 안에 다시 보낼 수 있어요');
    expect(lastLine(action, { ...expired, dayBooked: true })).toBe(lastLine(action, expired));
  });

  it('기한이 지났으면 다시 보낼 수 있다고 적지 않는다', () => {
    expect(lastLine('decline', expired)).toBe('고객에게는 알리지 않아요');
    expect(lastLine('withdraw', expired)).toBe('기한이 지나서 거두면 다시 보낼 수 없어요');
  });
});
