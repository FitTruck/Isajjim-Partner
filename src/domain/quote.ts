import type { PaymentSummary, QuoteDetail, QuoteRequest } from '../types/quote';
import type { MovingScale } from '../types/partner';
import { daysLeft, deadline, formatDay, formatDayWithWeekday, parseDay, parseTime, today, won, dayOf } from './format';

export type Tone = 'brand' | 'gray' | 'blue' | 'green' | 'orange';
export interface Badge { label: string; tone: Tone }
export interface InfoRow { label: string; value: string }
/** `strong`만 강조해서 그린다. */
export interface Status { before?: string; strong?: string; after?: string }

export const SCALE_LABELS: Record<MovingScale, string> = { SMALL: '소형 이사', FAMILY: '가정 이사' };
export const MAX_PRICE = 100_000_000;
export const MAX_MESSAGE = 2000;
export const MAX_REASON = 500;

const CANCELED_BY = { CUSTOMER: '고객이 취소', PARTNER: '업체가 취소', ADMIN: '관리자가 취소', SYSTEM: '결제 기한이 지나 취소' };

export function quoteBadge({ status, canSendQuote }: Pick<QuoteRequest, 'status' | 'canSendQuote'>): Badge {
  switch (status) {
    case 'RECEIVED': return canSendQuote ? { label: '새 요청', tone: 'brand' } : { label: '견적 마감', tone: 'gray' };
    case 'SENT': return { label: '고객 확인 중', tone: 'gray' };
    case 'DECLINED': return { label: '넘긴 요청', tone: 'gray' };
    case 'SELECTED': return { label: '예약 확정', tone: 'blue' };
    case 'COMPLETED': return { label: '이사 완료', tone: 'green' };
    case 'CLOSED': return { label: '요청 마감', tone: 'gray' };
    case 'CANCELED': return { label: '예약 취소', tone: 'gray' };
  }
}

export function quoteStatus(request: QuoteRequest, now = Date.now()): Status {
  const until = deadline(parseTime(request.expiresAt), now);
  const untilText = `${until.day} ${until.time}까지`;
  if (request.dayBooked) return { after: '그날 예약 있음' };
  if (request.dayClosed) return { after: '쉬는 날' };
  if (request.shortOfTrucks) return { after: '트럭 부족' };
  switch (request.status) {
    case 'RECEIVED':
      return request.canSendQuote
        ? { before: until.day + ' ', strong: until.time, after: '까지' }
        : { after: '지금은 보낼 수 없음' };
    case 'SENT': return { after: request.canSendQuote ? `${untilText} 수정 가능` : '수정 마감' };
    case 'DECLINED': return { after: request.canSendQuote ? `${untilText} 보낼 수 있음` : '견적 마감' };
    case 'SELECTED': return { after: daysLeft(parseDay(request.movingDate), now) };
    case 'COMPLETED':
      return request.completedAt ? { after: `${formatDay(dayOf(parseTime(request.completedAt)))} 완료` } : {};
    case 'CLOSED': return { after: `${formatDay(dayOf(parseTime(request.expiresAt)))} 마감` };
    case 'CANCELED': return { after: request.canceledBy ? CANCELED_BY[request.canceledBy] : '' };
  }
}

export function quoteRows(request: QuoteRequest): InfoRow[] {
  const date = formatDayWithWeekday(parseDay(request.movingDate));
  const scale = { label: '이사 규모', value: SCALE_LABELS[request.movingScale] };
  const price = (label: string) => request.price == null ? scale : { label, value: won(request.price) };
  switch (request.status) {
    case 'SENT':
    case 'CLOSED': return [{ label: '이사 희망일', value: date }, price('보낸 견적')];
    case 'CANCELED':
      return [{ label: '이사 희망일', value: date }, { label: '취소 이유', value: request.cancelReason ?? '-' }];
    case 'SELECTED':
    case 'COMPLETED': return [price('견적 금액'), scale].filter((row, i, rows) => rows.indexOf(row) === i);
    default: return [{ label: '이사 희망일', value: date }, scale];
  }
}

export function paymentLabel(payment?: PaymentSummary): string {
  if (!payment) return '';
  if (payment.confirming) return '결제 확인 중';
  if (payment.unpaidAmount === 0) return '결제 완료';
  return payment.paidAmount > 0 ? '추가 결제 전' : '결제 전';
}

export function withSettlementNotice(payment: PaymentSummary | undefined, message: string, settlement: string): string[] {
  return payment && payment.paidAmount > 0 ? [message, settlement] : [message];
}

/** 고객에게 완료를 요청했거나 고객이 문제를 알린 이사의 안내. 둘 다 아니면 null. */
function progressNotice({ request, payment }: QuoteDetail, completionRequested: boolean): string[] | null {
  if (request.issueReportedAt) return ['고객이 이사에 문제가 있다고 알렸어요', '관리자가 확인하는 동안 자동으로 완료되지 않아요'];
  if (!completionRequested) return null;
  const paid = !!payment && payment.paidAmount > 0 && payment.unpaidAmount === 0;
  return ['고객에게 완료를 요청했어요', paid ? '3일 동안 답이 없으면 자동으로 완료돼요' : '고객이 이사 완료를 누르면 알림으로 알려드려요'];
}

export interface MoveView {
  status: string;
  notice: string[];
  priceChangeLabel: string;
  completionLabel?: string;
}

export function moveView(detail: QuoteDetail, completionRequested: boolean, now = Date.now()): MoveView {
  const { request, payment } = detail;
  const day = parseDay(request.movingDate);
  const proposal = request.proposedPrice == null ? null : `${won(request.proposedPrice)}으로 바꿔 달라고 요청했어요`;
  const priceChangeLabel = proposal ? '요청 금액 고치기' : '금액 변경 요청하기';
  if (day <= today(now)) {
    return {
      status: daysLeft(day, now),
      notice: proposal && !request.issueReportedAt
        ? withSettlementNotice(payment, proposal, request.proposedPrice! < (request.price ?? 0)
          ? '고객이 답하지 않아 자동으로 완료되면 내린 금액으로 정산돼요' : '고객이 동의하기 전에 이사를 완료하면 기존 금액으로 정산돼요')
        : progressNotice(detail, completionRequested) ?? withSettlementNotice(payment, '이사가 끝나면 고객에게 완료를 요청해 주세요', '고객이 확인하면 3영업일 안에 입금돼요'),
      priceChangeLabel,
      completionLabel: completionRequested ? '한 번 더 요청하기' : '이사 완료 요청하기',
    };
  }
  return {
    status: paymentLabel(payment),
    notice: proposal
      ? [proposal, '고객이 답하면 알림으로 알려드려요']
      : ['금액을 바꾸려면 고객이 동의해야 해요', '완료 요청은 이사 당일부터 보낼 수 있어요'],
    priceChangeLabel,
  };
}

export interface DayGroup<T> { day: number; title: string; items: T[] }

export function groupByDay<T>(items: T[], dayFor: (item: T) => number, now = Date.now()): DayGroup<T>[] {
  const groups = new Map<number, T[]>();
  for (const item of items) groups.set(dayFor(item), [...(groups.get(dayFor(item)) ?? []), item]);
  return [...groups].map(([day, grouped]) => ({
    day, items: grouped, title: day === today(now) ? '오늘' : formatDayWithWeekday(day),
  }));
}

/** 입력창의 글자를 금액으로 바꾼다. 숫자가 없으면 null. */
export function parsePrice(text: string): number | null {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
  return digits ? Number(digits) : null;
}

export function priceError(price: number | null): string | null {
  if (price == null) return '금액을 입력해 주세요';
  return price > MAX_PRICE ? '1억 원까지 입력할 수 있어요' : null;
}
