import { describe, expect, it } from '@jest/globals';
import type { QuoteRequest } from '../../types/quote';
import { groupByDay, moveView, parsePrice, paymentLabel, priceError, quoteBadge, quoteRows, quoteStatus } from '../quote';
import { parseDay, parseTime } from '../format';

const now = parseTime('2026-11-11T10:00:00');
const request = (over: Partial<QuoteRequest> = {}): QuoteRequest => ({
  quoteRequestId: 1, status: 'RECEIVED', movingDate: '2026-11-24', movingScale: 'FAMILY', startArea: '서울 강남구 테헤란로',
  endArea: '서울 송파구 올림픽로', expiresAt: '2026-11-11T18:00:00', canSendQuote: true, createdDate: '2026-11-10T18:00:00', ...over,
});
const text = (over: Partial<QuoteRequest>) => Object.values(quoteStatus(request(over), now)).join('');

describe('요청 상태', () => {
  it('보낼 수 있을 때만 새 요청이다', () => {
    expect(quoteBadge(request()).label).toBe('새 요청');
    expect(quoteBadge(request({ canSendQuote: false })).label).toBe('견적 마감');
  });

  it.each<[Partial<QuoteRequest>, string]>([
    [{}, '오늘 오후 6시까지'],
    [{ canSendQuote: false }, '지금은 보낼 수 없음'],
    [{ status: 'SENT' }, '오늘 오후 6시까지 수정 가능'],
    [{ status: 'SENT', canSendQuote: false }, '수정 마감'],
    [{ status: 'SENT', canSendQuote: false, dayBooked: true }, '그날 예약 있음'],
    [{ canSendQuote: false, dayClosed: true }, '쉬는 날'],
    [{ canSendQuote: false, shortOfTrucks: true }, '트럭 부족'],
    [{ status: 'DECLINED' }, '오늘 오후 6시까지 보낼 수 있음'],
    [{ status: 'SELECTED' }, '13일 남음'],
    [{ status: 'COMPLETED', completedAt: '2026-11-10T20:00:00' }, '11월 10일 완료'],
    [{ status: 'CLOSED' }, '11월 11일 마감'],
    [{ status: 'CANCELED', canceledBy: 'PARTNER' }, '업체가 취소'],
    [{ status: 'CANCELED', canceledBy: 'SYSTEM' }, '결제 기한이 지나 취소'],
  ])('%j', (over, expected) => { expect(text(over)).toBe(expected); });

  it('금액이 없는 마감 요청은 이사 규모를 보여준다', () => {
    expect(quoteRows(request({ status: 'CLOSED' }))[1]).toEqual({ label: '이사 규모', value: '가정 이사' });
    expect(quoteRows(request({ status: 'CLOSED', price: 890000 }))[1]).toEqual({ label: '보낸 견적', value: '890,000원' });
    expect(quoteRows(request({ status: 'SELECTED' }))).toHaveLength(1);
  });
});

describe('예약된 이사', () => {
  const payment = { paidAmount: 1150000, unpaidAmount: 0, refundAmount: 0, confirming: false };
  const view = (over: Partial<QuoteRequest>, requested = false) =>
    moveView({ request: request({ status: 'SELECTED', price: 1150000, ...over }), payment }, requested, now);

  it('이사 전에는 금액을 변경할 수 있고 완료 요청은 아직 불가능하다', () => {
    const before = view({});
    expect(before.status).toBe('결제 완료');
    expect(before.priceChangeLabel).toBe('금액 변경 요청하기');
    expect(before.completionLabel).toBeUndefined();
  });

  it('고객의 답을 기다리는 금액을 알린다', () => {
    const waiting = view({ proposedPrice: 1250000 });
    expect(waiting.notice[0]).toBe('1,250,000원으로 바꿔 달라고 요청했어요');
    expect(waiting.priceChangeLabel).toBe('요청 금액 고치기');
  });

  it('이사 당일부터 완료를 요청하고, 보낸 뒤에는 다시 보낼 수 있다', () => {
    expect(view({ movingDate: '2026-11-11' }).completionLabel).toBe('이사 완료 요청하기');
    expect(view({ movingDate: '2026-11-11' }, true).completionLabel).toBe('한 번 더 요청하기');
    expect(view({ movingDate: '2026-11-09' }).status).toBe('2일 지남');
  });

  it('이사 당일 앱 결제 금액이 있을 때만 입금 기한을 안내한다', () => {
    const today = request({ status: 'SELECTED', movingDate: '2026-11-11', price: 1150000 });
    const unpaid = { ...payment, paidAmount: 0, unpaidAmount: 1150000 };
    expect(moveView({ request: today, payment: unpaid }, false, now).notice)
      .toEqual(['이사가 끝나면 고객에게 완료를 요청해 주세요']);
    expect(view(today).notice).toContain('고객이 확인하면 3영업일 안에 입금돼요');
  });

  it('결제를 마친 이사만 자동 완료를 안내하고, 고객이 문제를 알리면 그 사실을 알린다', () => {
    const today = { movingDate: '2026-11-11' };
    const unpaid = { ...payment, paidAmount: 0, unpaidAmount: 1150000 };
    expect(view(today, true).notice).toContain('3일 동안 답이 없으면 자동으로 완료돼요');
    expect(moveView({ request: request({ status: 'SELECTED', ...today }), payment: unpaid }, true, now).notice)
      .toContain('고객이 이사 완료를 누르면 알림으로 알려드려요');
    expect(view({ ...today, issueReportedAt: '2026-11-11T09:00:00' }, true).notice).toContain('고객이 이사에 문제가 있다고 알렸어요');
  });

  it('금액 변경을 기다릴 때도 앱 결제 금액이 있어야 정산을 안내한다', () => {
    const proposed = request({ status: 'SELECTED', movingDate: '2026-11-11', price: 1150000, proposedPrice: 1250000 });
    expect(moveView({ request: proposed }, false, now).notice).toEqual(['1,250,000원으로 바꿔 달라고 요청했어요']);
    expect(view(proposed).notice).toContain('고객이 동의하기 전에 이사를 완료하면 기존 금액으로 정산돼요');
  });

  it('결제 상태를 구분한다', () => {
    expect(paymentLabel({ ...payment, confirming: true })).toBe('결제 확인 중');
    expect(paymentLabel({ ...payment, unpaidAmount: 100000 })).toBe('추가 결제 전');
    expect(paymentLabel({ ...payment, paidAmount: 0, unpaidAmount: 1150000 })).toBe('결제 전');
  });
});

it('날짜별로 묶고 순서를 지킨다', () => {
  const items = [request({ movingDate: '2026-11-11' }), request(), request()];
  const groups = groupByDay(items, item => parseDay(item.movingDate), now);
  expect(groups.map(group => [group.title, group.items.length])).toEqual([['오늘', 1], ['11월 24일 화요일', 2]]);
});

it('입력한 금액을 읽는다', () => {
  expect(parsePrice('1,150,000원')).toBe(1150000);
  expect(parsePrice('원')).toBeNull();
  expect(parsePrice('000')).toBeNull();
  expect(priceError(null)).not.toBeNull();
  expect(priceError(100_000_000)).toBeNull();
  expect(priceError(100_000_001)).not.toBeNull();
});
